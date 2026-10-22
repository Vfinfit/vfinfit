const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

// Load environment variables for end-to-end tests
try {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
    }
  }
} catch {}

test.describe('VFINFIT — Email Verification Success Page & Redirect Control', () => {

  test('1. Mobile Viewport 390x844: Successful verification lands on /email-verified, DOES NOT auto-load portal, waits for explicit Continue click', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // Navigate to /email-verified with simulated verification tokens
    await page.goto('/email-verified#access_token=simulated_access_token&refresh_token=simulated_refresh_token&type=signup');

    // 1. Assert URL contains /email-verified
    await expect(page).toHaveURL(/\/email-verified/);

    // 2. Assert URL tokens are SANITIZED immediately from address bar
    await page.waitForFunction(() => !window.location.hash.includes('access_token='));
    const currentUrl = page.url();
    expect(currentUrl).not.toContain('access_token=');
    expect(currentUrl).not.toContain('refresh_token=');

    // 3. Assert "You're good to go." is visible
    const heading = page.locator('#success-heading');
    await expect(heading).toBeVisible();
    await expect(heading).toHaveText("You're good to go.");

    // 4. Assert secondary confirmation is visible
    await expect(page.locator('text=Your email has been successfully verified.')).toBeVisible();
    await expect(page.locator('text=Your vFINFIT account is ready. Continue to your portal when you\'re ready.')).toBeVisible();

    // 5. CRITICAL NON-NEGOTIABLE: Portal must NOT automatically load!
    // Verify portal DOM elements are NOT rendered
    await expect(page.locator('#portal-content')).toHaveCount(0);
    await expect(page.locator('.portal-panel')).toHaveCount(0);
    await expect(page.locator('#customer-nav')).toHaveCount(0);

    // 6. Assert "Continue to Portal" CTA button is visible and properly sized
    const continueBtn = page.locator('#continue-to-portal-btn');
    await expect(continueBtn).toBeVisible();
    await expect(continueBtn).toContainText('Continue to Portal');

    // 7. Verify no horizontal scrolling in 390x844 viewport
    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);

    // 8. User explicitly clicks "Continue to Portal"
    const navigationPromise = page.waitForNavigation({ timeout: 10000 }).catch(() => null);
    await continueBtn.click();
    await navigationPromise;

    // 9. Assert portal navigation initiated
    const destinationUrl = page.url();
    expect(destinationUrl.includes('/client') || destinationUrl.includes('/dashboard.html')).toBe(true);
  });

  test('2. Mobile Viewport 360x800: Page renders without horizontal overflow, clipped text, or hidden CTA', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });

    await page.goto('/email-verified#access_token=sim_token_360&refresh_token=sim_rt_360&type=signup');

    const heading = page.locator('#success-heading');
    await expect(heading).toBeVisible();
    await expect(heading).toHaveText("You're good to go.");

    const continueBtn = page.locator('#continue-to-portal-btn');
    await expect(continueBtn).toBeVisible();

    const backBtn = page.locator('#back-to-website-btn');
    await expect(backBtn).toBeVisible();

    // Verify no horizontal scrolling in 360x800 viewport
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(overflow).toBe(false);

    // Verify continue button is fully within the viewport
    const boundingBox = await continueBtn.boundingBox();
    expect(boundingBox).not.toBeNull();
    expect(boundingBox.x).toBeGreaterThanOrEqual(0);
    expect(boundingBox.x + boundingBox.width).toBeLessThanOrEqual(360 + 5);
  });

  test('3. Expired verification link: displays safe error, scrubs tokens, and allows requesting new email', async ({ page }) => {
    await page.goto('/email-verified#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');

    // 1. Assert expired heading
    const expiredHeading = page.locator('#expired-heading');
    await expect(expiredHeading).toBeVisible();
    await expect(expiredHeading).toHaveText('Verification link expired');

    // 2. Assert safe message
    await expect(page.locator('text=This verification link is no longer valid or has expired.')).toBeVisible();

    // 3. Assert CTA to request a new email
    const requestNewBtn = page.locator('#request-new-verification-btn');
    await expect(requestNewBtn).toBeVisible();
    await expect(requestNewBtn).toContainText('Request a new verification email');

    // 4. Assert URL hash was sanitized
    const currentUrl = page.url();
    expect(currentUrl).not.toContain('otp_expired');
    expect(currentUrl).not.toContain('access_denied');

    // 5. Clicking CTA navigates to client login
    await requestNewBtn.click();
    await expect(page).toHaveURL(/\/?login=client/);
  });

  test('4. Invalid or corrupted verification link: displays safe error and back to sign in CTA', async ({ page }) => {
    await page.goto('/email-verified#error=access_denied&error_code=bad_jwt&error_description=Invalid+token');

    const invalidHeading = page.locator('#invalid-heading');
    await expect(invalidHeading).toBeVisible();
    await expect(invalidHeading).toHaveText('Invalid verification link');

    const signInBtn = page.locator('#invalid-go-login-btn');
    await expect(signInBtn).toBeVisible();
    await expect(signInBtn).toContainText('Go to Client Sign in');

    // Clicking CTA navigates to login
    await signInBtn.click();
    await expect(page).toHaveURL(/\/?login=client/);
  });

  test('5. Direct /email-verified unauthenticated: does NOT falsely claim verification, displays neutral prompt', async ({ page }) => {
    // Clear storage and cookies to guarantee unauthenticated state
    await page.context().clearCookies();
    await page.goto('/email-verified');

    // 1. Assert neutral heading
    const directHeading = page.locator('#direct-heading');
    await expect(directHeading).toBeVisible();
    await expect(directHeading).toHaveText('Email verification');

    // 2. Assert neutral guidance message
    await expect(page.locator('text=Please complete verification from the link sent to your email.')).toBeVisible();

    // 3. Assert FALSE CLAIM IS NOT PRESENT
    await expect(page.locator('text="You\'re good to go."')).toHaveCount(0);
    await expect(page.locator('#success-heading')).toHaveCount(0);

    // 4. Action button to sign in
    const signInBtn = page.locator('#direct-sign-in-btn');
    await expect(signInBtn).toBeVisible();
    await expect(signInBtn).toContainText('Go to Client Sign in');
  });

  test('6. Dashboard.html with type=signup redirects to /email-verified and does NOT auto-mount portal', async ({ page }) => {
    // If a user with a signup verification token lands on /dashboard.html, checkAuthGuard must redirect them to /email-verified
    await page.goto('/dashboard.html#access_token=redirect_test_token&refresh_token=redirect_test_rt&type=signup');

    // Must be redirected to /email-verified
    await expect(page).toHaveURL(/\/email-verified/);

    // Portal must NOT be mounted
    await expect(page.locator('#customer-nav')).toHaveCount(0);
    await expect(page.locator('#portal-content')).toHaveCount(0);

    // Success UI must be shown
    await expect(page.locator('#success-heading')).toBeVisible();
  });

  test('7. Password recovery isolation: /reset-password remains completely separate and functional', async ({ page }) => {
    await page.goto('/reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');

    // Password reset dialog must mount (ClientAccess.jsx reset mode)
    await expect(page.locator('section.dialog')).toBeVisible();
    await expect(page.locator('.dialog-head h2')).toContainText('Choose a new password');

    // /email-verified success UI must NOT be mounted
    await expect(page.locator('#success-heading')).toHaveCount(0);
  });

  test('8. Real Supabase Auth: Complete signup verification link lifecycle', async ({ page }) => {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://soxsxeubcnmkmilgkhus.supabase.co';
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!serviceKey) {
      test.skip('No Supabase secret key configured in environment');
      return;
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

    const testEmail = `verify-test-${Date.now()}@vfinfit.test`;
    const password = 'TestVerification123!';

    // Create user in Supabase with email_confirm = false
    const { data: userData, error: userErr } = await admin.auth.admin.createUser({
      email: testEmail,
      password,
      email_confirm: false,
      user_metadata: { name: 'E2E Verification User', phone: '9876543210' }
    });

    if (userErr) {
      console.warn('Could not create test user for E2E verification:', userErr.message);
      return;
    }

    const userId = userData.user.id;

    try {
      // Generate real signup verification link targeting /email-verified
      const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
        type: 'signup',
        email: testEmail,
        password,
        options: { redirectTo: 'http://127.0.0.1:3000/email-verified' }
      });

      expect(linkErr).toBeNull();
      const actionLink = linkData.properties.action_link;

      // Follow redirect to obtain tokens
      const verifyRes = await fetch(actionLink, { redirect: 'manual' });
      expect(verifyRes.status).toBe(303);
      const redirectUrl = verifyRes.headers.get('location');
      expect(redirectUrl).toContain('/email-verified');
      expect(redirectUrl).toContain('#access_token=');

      // Navigate via Playwright to the verification URL
      const relativeUrl = redirectUrl.replace(/^https?:\/\/[^/]+/, '');
      await page.goto(relativeUrl);

      // Verify user lands on /email-verified
      await expect(page).toHaveURL(/\/email-verified/);

      // Verify portal has NOT loaded automatically
      await expect(page.locator('#customer-nav')).toHaveCount(0);
      await expect(page.locator('#portal-content')).toHaveCount(0);

      // Verify success UI
      await expect(page.locator('#success-heading')).toHaveText("You're good to go.");
      await expect(page.locator('text=Your email has been successfully verified.')).toBeVisible();

      // Click "Continue to Portal"
      const continueBtn = page.locator('#continue-to-portal-btn');
      await expect(continueBtn).toBeVisible();
      await continueBtn.click();

      // Assert portal navigation happens upon explicit user click
      await page.waitForURL(/\/(client|dashboard\.html)/, { timeout: 10000 });
    } finally {
      // Clean up test user
      await admin.auth.admin.deleteUser(userId).catch(() => null);
    }
  });

});
