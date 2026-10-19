const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');
const { randomBytes, randomUUID } = require('node:crypto');
const fs = require('node:fs');

if (process.env.RUN_LIVE_AUTH_TESTS !== 'true') throw new Error('Set RUN_LIVE_AUTH_TESTS=true to run production-connected smoke tests.');
for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!match || process.env[match[1]]) continue;
  let value = match[2].trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
  process.env[match[1]] = value;
}

const base = String(process.env.LIVE_TEST_BASE_URL || '').replace(/\/$/, '');
if (!/^https:\/\//.test(base)) throw new Error('LIVE_TEST_BASE_URL must be an HTTPS deployment URL.');
const admin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { autoRefreshToken: false, persistSession: false },
  }
);
const runId = Date.now().toString(36);
const suffix = '@vfinfit.invalid';
const roles = [
  { role: 'CUSTOMER', expected: '/client', email: 'smoke-client-' + runId + suffix },
  { role: 'AGENT', expected: '/kiosk', email: 'smoke-kiosk-' + runId + suffix },
  { role: 'EMPLOYEE', expected: '/employee', email: 'smoke-employee-' + runId + suffix },
  { role: 'ADMIN', expected: '/admin', email: 'smoke-admin-' + runId + suffix },
].map(item => ({ ...item, password: randomBytes(24).toString('base64url') + '!9a' }));
const created = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
async function createFixture(item) {
  const auth = await admin.auth.admin.createUser({
    email: item.email,
    password: item.password,
    email_confirm: true,
    user_metadata: { name: 'VFinFit ' + item.role + ' smoke' },
    app_metadata: { role: item.role },
  });
  if (auth.error) throw auth.error;
  item.id = auth.data.user.id;
  created.push(item);
  const now = new Date().toISOString();
  const user = await admin.from('user').insert({
    id: item.id, name: 'VFinFit ' + item.role + ' smoke', email: item.email,
    role: item.role, status: 'ACTIVE', emailVerified: true, updatedAt: now,
  });
  if (user.error) throw user.error;
  if (item.role === 'CUSTOMER') {
    const profile = await admin.from('customer').insert({
      id: randomUUID(), userId: item.id, name: 'VFinFit client smoke', email: item.email,
      referralSource: 'SELF', updatedAt: now,
    });
    if (profile.error) throw profile.error;
  }
  if (item.role === 'AGENT') {
    const profile = await admin.from('kiosk').insert({
      id: randomUUID(), agentId: item.id, longitude: '0', latitude: '0',
      city: 'Patna', address: 'Automated smoke fixture', updatedAt: now,
    });
    if (profile.error) throw profile.error;
  }
  if (item.role === 'EMPLOYEE') {
    const profile = await admin.from('employee_profiles').insert({
      user_id: item.id, team: 'Release verification', skills: ['smoke'],
      permissions: { reviewDocuments: true, updateStatus: true, deliverDocuments: true },
      assignment_rules: {}, active: true,
    });
    if (profile.error) throw profile.error;
  }
}
async function browserContext(browser) {
  const context = await browser.newContext({ extraHTTPHeaders: { Origin: base } });
  if (process.env.VERCEL_SHARE_BYPASS) {
    const page = await context.newPage();
    await page.goto(base + '/?_vercel_share=' + encodeURIComponent(process.env.VERCEL_SHARE_BYPASS), { waitUntil: 'domcontentloaded' });
    await page.close();
  }
  return context;
}
async function json(response) {
  return response.json().catch(() => ({}));
}
async function verifyRole(browser, item) {
  const context = await browserContext(browser);
  try {
    const login = await context.request.post(base + '/api/auth/login', { data: { email: item.email, password: item.password } });
    const loginBody = await json(login);
    assert(login.status() === 200, item.role + ' login returned ' + login.status() + ': ' + (loginBody.error || 'unknown error'));
    assert(loginBody.user?.role === item.role, item.role + ' login resolved the wrong identity');
    assert(loginBody.targetWorkspace === item.expected, item.role + ' login returned the wrong workspace');
    const me = await context.request.get(base + '/api/auth/me');
    const meBody = await json(me);
    assert(me.status() === 200 && meBody.role === item.role, item.role + ' session cookie was not accepted');
    const portal = await context.request.get(base + '/api/portal/data');
    if (item.role === 'ADMIN') {
      assert(meBody.mfaRequired === true && portal.status() === 403, 'Admin APIs must require AAL2 MFA');
    } else {
      assert(portal.status() === 200, item.role + ' portal data returned ' + portal.status());
    }
    console.log('[PASS] ' + item.role + ' login, route, cookie, and data scope');
  } finally {
    await context.close();
  }
}
async function verifyRegistration(browser) {
  const context = await browserContext(browser);
  let authId;
  const initial = 'singh.variz19+vfinfit-' + runId + '@gmail.com';
  const changed = 'singh.variz19+vfinfit-fixed-' + runId + '@gmail.com';
  const password = randomBytes(24).toString('base64url') + '!9a';
  try {
    const signup = await context.request.post(base + '/api/auth/register', { data: { name: 'VFinFit release check', email: initial, password } });
    const signupBody = await json(signup);
    assert(signup.status() === 201 && signupBody.requiresEmailConfirmation, 'Client registration did not enter verification state');
    authId = signupBody.user?.id;
    assert(authId, 'Client registration did not return an Auth identity');
    const before = await admin.from('user').select('id').eq('id', authId);
    assert(!before.error && before.data.length === 0, 'Unverified signup provisioned application access');

    const changedResponse = await context.request.post(base + '/api/auth/change-registration-email', { data: { email: changed } });
    const changedBody = await json(changedResponse);
    assert(changedResponse.status() === 200, 'Registration email change returned ' + changedResponse.status() + ': ' + (changedBody.error || 'unknown error'));
    if (changedBody.verificationSent !== false) {
      const resend = await context.request.post(base + '/api/auth/resend', { data: { email: changed } });
      assert([200, 429].includes(resend.status()), 'Verification resend returned ' + resend.status());
    }
    const confirmation = await admin.auth.admin.updateUserById(authId, { email_confirm: true });
    if (confirmation.error) throw confirmation.error;

    const login = await context.request.post(base + '/api/auth/login', { data: { email: changed, password } });
    const loginBody = await json(login);
    assert(login.status() === 200 && loginBody.user?.role === 'CUSTOMER', 'Verified registration did not provision a customer');
    const linked = await admin.from('customer').select('id,userId').eq('userId', authId).maybeSingle();
    assert(!linked.error && linked.data?.userId === authId, 'Verified registration did not create the owned client profile');
    console.log('[PASS] signup, verification gate, email correction, resend, and client provisioning');
  } finally {
    await context.close();
    if (authId) {
      await admin.from('user').delete().eq('id', authId);
      await admin.from('portal_pending_registrations').delete().eq('auth_user_id', authId);
      await admin.auth.admin.deleteUser(authId);
    }
  }
}
async function verifyAuthMail(browser) {
  const context = await browserContext(browser);
  try {
    const address = process.env.TEST_DELIVERY_EMAIL;
    const otp = await context.request.post(base + '/api/auth/otp', { data: { email: address } });
    const recovery = await context.request.post(base + '/api/auth/recover', { data: { email: address } });
    assert(otp.status() === 200, 'OTP provider request returned ' + otp.status());
    assert(recovery.status() === 200, 'Recovery provider request returned ' + recovery.status());
    console.log('[PASS] real OTP and recovery delivery requests accepted for TEST_DELIVERY_EMAIL');
  } finally {
    await context.close();
  }
}
async function cleanup() {
  for (const item of created.reverse()) {
    if (item.id) {
      await admin.from('portal_email_outbox').delete().eq('event_key', 'ACCOUNT_VERIFIED:' + item.id);
      await admin.from('user').delete().eq('id', item.id);
      await admin.auth.admin.deleteUser(item.id);
    }
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const item of roles) await createFixture(item);
    for (const item of roles) await verifyRole(browser, item);
    await verifyRegistration(browser);
    await verifyAuthMail(browser);
  } finally {
    await cleanup();
    await browser.close();
  }
})().catch(error => {
  console.error('[FAIL] ' + error.message);
  process.exit(1);
});
