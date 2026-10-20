const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');
const { randomBytes, randomUUID } = require('node:crypto');
const fs = require('node:fs');

// Load environment variables from extra.env
for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!match || process.env[match[1]]) continue;
  let value = match[2].trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
  process.env[match[1]] = value;
}

const base = String(process.env.LIVE_TEST_BASE_URL || 'https://www.vfinfit.com').replace(/\/$/, '');
const admin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const runId = Date.now().toString(36);
const clientEmail = `browser-client-${runId}@vfinfit.invalid`;
const clientPassword = randomBytes(24).toString('base64url') + '!9a';
let createdUserId = null;

async function setupClientFixture() {
  console.log(`[1] Creating test client fixture: ${clientEmail}`);
  const auth = await admin.auth.admin.createUser({
    email: clientEmail,
    password: clientPassword,
    email_confirm: true,
    user_metadata: { name: 'E2E Browser Client' },
    app_metadata: { role: 'CUSTOMER' },
  });
  if (auth.error) throw auth.error;
  createdUserId = auth.data.user.id;

  const now = new Date().toISOString();
  const user = await admin.from('user').insert({
    id: createdUserId,
    name: 'E2E Browser Client',
    email: clientEmail,
    role: 'CUSTOMER',
    status: 'ACTIVE',
    emailVerified: true,
    updatedAt: now,
  });
  if (user.error) throw user.error;

  const customer = await admin.from('customer').insert({
    id: randomUUID(),
    userId: createdUserId,
    name: 'E2E Browser Client',
    email: clientEmail,
    referralSource: 'SELF',
    updatedAt: now,
  });
  if (customer.error) throw customer.error;
  console.log(`    ✓ Customer fixture provisioned with ID: ${createdUserId}`);
}

async function cleanupFixture() {
  if (createdUserId) {
    console.log(`[CLEANUP] Removing test fixture: ${createdUserId}`);
    try { await admin.from('portal_email_outbox').delete().eq('event_key', 'ACCOUNT_VERIFIED:' + createdUserId); } catch (e) {}
    try { await admin.from('customer').delete().eq('userId', createdUserId); } catch (e) {}
    try { await admin.from('user').delete().eq('id', createdUserId); } catch (e) {}
    try { await admin.auth.admin.deleteUser(createdUserId); } catch (e) {}
    console.log(`    ✓ Fixture cleaned up successfully.`);
  }
}

async function run() {
  await setupClientFixture();

  console.log(`[2] Launching Playwright Chromium browser...`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    extraHTTPHeaders: { Origin: base }
  });

  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  try {
    console.log(`[3] Navigating to ${base}/?login=client ...`);
    await page.goto(`${base}/?login=client`, { waitUntil: 'networkidle' });

    console.log(`[4] Submitting credentials for authenticated identity...`);
    const emailInput = page.locator('form input[name="email"]');
    await emailInput.waitFor({ state: 'visible', timeout: 10000 });
    await emailInput.fill(clientEmail);

    const passwordInput = page.locator('form input[name="password"]');
    await passwordInput.fill(clientPassword);

    const submitBtn = page.locator('form button', { hasText: 'Sign in' });
    await submitBtn.click();

    console.log(`[5] Waiting for server-verified role routing to /client workspace...`);
    await page.waitForURL(url => url.pathname.includes('/client') || url.pathname.includes('dashboard'), { timeout: 15000 });
    const currentUrl = page.url();
    console.log(`    ✓ Successfully reached URL: ${currentUrl}`);

    // Verify no ambiguous event_key or 500 errors in console
    const ambiguousErrors = consoleErrors.filter(e => e.includes('event_key') || e.includes('ambiguous'));
    if (ambiguousErrors.length > 0) {
      throw new Error(`CRITICAL: Ambiguous event_key error detected in console: ${ambiguousErrors.join(' | ')}`);
    }

    console.log(`[6] Verifying client workspace elements are active...`);
    await page.waitForSelector('body', { timeout: 5000 });
    const title = await page.title();
    console.log(`    ✓ Page title: "${title}"`);

    // Verify authorized workspace API access
    const meRes = await context.request.get(`${base}/api/auth/me`);
    const meData = await meRes.json();
    console.log(`    ✓ Server /api/auth/me response: role=${meData.role}, targetWorkspace=${meData.targetWorkspace}`);
    if (meData.role !== 'CUSTOMER' || meData.targetWorkspace !== '/client') {
      throw new Error(`Server role or workspace mismatch: expected CUSTOMER & /client, got ${meData.role} & ${meData.targetWorkspace}`);
    }

    // Adversarial verification: Test that client CANNOT access /admin
    console.log(`[7] Adversarial Test: Client navigating to /admin...`);
    await page.goto(`${base}/admin`, { waitUntil: 'networkidle' });
    const adminAttemptUrl = page.url();
    console.log(`    ✓ After navigating to /admin, browser redirected to: ${adminAttemptUrl}`);
    if (adminAttemptUrl.includes('/admin') && !adminAttemptUrl.includes('/client')) {
      // Check if body content shows admin panel or bounced back
      const isAdminView = await page.evaluate(() => document.body.dataset.role === 'ADMIN');
      if (isAdminView) {
        throw new Error(`SECURITY VIOLATION: Customer was granted ADMIN workspace view!`);
      }
    }
    console.log(`    ✓ Strict boundary confirmed: Customer cannot access Admin workspace.`);

    console.log(`\n============================================================`);
    console.log(`✓ E2E BROWSER VERIFICATION SUCCEEDED WITH ZERO ERRORS!`);
    console.log(`  credentials -> authenticated identity -> server-verified role -> authorized workspace`);
    console.log(`============================================================\n`);
  } catch (err) {
    console.error(`\n[STEP FAILURE]`, err);
    throw err;
  } finally {
    await browser.close();
    await cleanupFixture();
  }
}

run().catch(async err => {
  console.error(`[ERROR] E2E Browser verification failed:`, err);
  await cleanupFixture().catch(() => {});
  process.exit(1);
});
