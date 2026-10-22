const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

// Load environment variables
try {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
    }
  }
} catch {}

test.describe('Password Reset / Forgot Password Full E2E Lifecycle', () => {

  test('1. Forgot Password form renders, validates email, sends reset, and navigates back to sign in', async ({ page }) => {
    await page.goto('/?login=client');
    await expect(page.locator('section.dialog')).toBeVisible();

    // Click "Forgot password?" link
    const forgotLink = page.locator('#forgot-password-link');
    await expect(forgotLink).toBeVisible();
    await forgotLink.click();

    // Verify dialog title updated to "Reset your password"
    await expect(page.locator('.dialog-head h2')).toContainText('Reset your password');

    // Fill registered email
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toBeVisible();
    await emailInput.fill('singh.variz31@gmail.com');

    // Submit "Send reset link"
    const submitBtn = page.locator('#auth-submit-btn');
    await expect(submitBtn).toBeVisible();
    await expect(submitBtn).toContainText('Send reset link');
    await submitBtn.click();

    // Verify generic safe confirmation
    const statusMsg = page.locator('p[role="status"], p.form-alert');
    await expect(statusMsg).toBeVisible();
    await expect(statusMsg).toContainText('If an account exists for this email, you will receive password reset instructions');

    // Verify "Back to sign in" returns to login form
    const backLink = page.locator('#back-to-login-link');
    await expect(backLink).toBeVisible();
    await backLink.click();
    await expect(page.locator('.dialog-head h2')).toContainText('Client portal');
  });

  test('2. Invalid or expired recovery link displays clear error and offers "Request a new reset link"', async ({ page }) => {
    // Navigate with Supabase's exact expired error hash
    await page.goto('/reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
    await expect(page.locator('section.dialog')).toBeVisible();

    // Assert the dialog title
    await expect(page.locator('.dialog-head h2')).toContainText('Choose a new password');

    // Assert error message
    const errorAlert = page.locator('p.form-alert, [role="alert"]');
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText('Your password reset link is invalid or has expired');

    // Assert "Request a new reset link" button is visible and active
    const requestNewBtn = page.locator('#request-new-reset-btn');
    await expect(requestNewBtn).toBeVisible();
    await expect(requestNewBtn).toContainText('Request a new reset link');

    // Click it and verify it seamlessly transitions to the forgot-password form
    await requestNewBtn.click();
    await expect(page.locator('.dialog-head h2')).toContainText('Reset your password');
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });

  test('3. Direct access to /reset-password without tokens displays informative missing session notice', async ({ page }) => {
    await page.goto('/reset-password');
    await expect(page.locator('section.dialog')).toBeVisible();

    // Assert error message about missing recovery session
    const errorAlert = page.locator('p.form-alert, [role="alert"]');
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText('No active password recovery session found');

    // Assert "Request a new reset link" button
    const requestNewBtn = page.locator('#request-new-reset-btn');
    await expect(requestNewBtn).toBeVisible();
    await requestNewBtn.click();
    await expect(page.locator('.dialog-head h2')).toContainText('Reset your password');
  });

  test('4. Full End-to-End Password Reset: Valid link -> Show/Hide toggles -> Validation -> Password Updated -> Sign In', async ({ page }) => {
    // 1. Generate real Supabase recovery link
    const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    const testEmail = 'singh.variz31@gmail.com';
    const newPassword = 'VarizSecure' + Math.floor(Math.random() * 899999 + 100000) + '!';

    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email: testEmail,
      options: { redirectTo: 'http://127.0.0.1:3000/reset-password' }
    });
    expect(linkErr).toBeNull();
    const actionLink = linkData.properties.action_link;

    // Follow redirect to obtain the client tokens
    const verifyRes = await fetch(actionLink, { redirect: 'manual' });
    expect(verifyRes.status).toBe(303);
    const redirectUrl = verifyRes.headers.get('location');
    expect(redirectUrl).toContain('#access_token=');

    // Extract the hash and navigate directly in Playwright browser
    const hash = redirectUrl.split('#')[1];
    await page.goto('/reset-password#' + hash);

    // 2. Verify dialog renders
    await expect(page.locator('section.dialog')).toBeVisible();
    await expect(page.locator('.dialog-head h2')).toContainText('Choose a new password');

    // 3. Verify New Password & Confirm Password inputs
    const newPwInput = page.locator('#reset-new-password');
    const confirmPwInput = page.locator('#reset-confirm-password');
    await expect(newPwInput).toBeVisible();
    await expect(confirmPwInput).toBeVisible();
    expect(await newPwInput.getAttribute('type')).toBe('password');
    expect(await confirmPwInput.getAttribute('type')).toBe('password');

    // 4. Test Show/Hide password toggle buttons
    const toggles = page.locator('.password-toggle-btn');
    expect(await toggles.count()).toBeGreaterThanOrEqual(2);

    // Toggle new password visibility
    await toggles.first().click();
    expect(await newPwInput.getAttribute('type')).toBe('text');
    await toggles.first().click();
    expect(await newPwInput.getAttribute('type')).toBe('password');

    // 5. Test Client-Side Validation Feedback
    const submitBtn = page.locator('#auth-submit-btn');
    // Too short:
    await newPwInput.fill('short');
    await confirmPwInput.fill('short');
    await expect(submitBtn).toBeDisabled();

    // Mismatched:
    await newPwInput.fill('ValidPass123!');
    await confirmPwInput.fill('MismatchPass123!');
    await expect(page.locator('text=Passwords do not match')).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    // Matching valid password:
    await newPwInput.fill(newPassword);
    await confirmPwInput.fill(newPassword);
    await expect(page.locator('text=Passwords match')).toBeVisible();
    await expect(submitBtn).toBeEnabled();

    // 6. Submit the password update
    await submitBtn.click();

    // 7. Assert success state
    const successBox = page.locator('p[role="status"], p.form-alert.success');
    await expect(successBox).toBeVisible();
    await expect(successBox).toContainText('Password updated successfully');

    // 8. Assert "Sign in to your account" button appears
    const signInBtn = page.locator('#sign-in-after-reset-btn');
    await expect(signInBtn).toBeVisible();
    await signInBtn.click();

    // 9. Verify transition to login dialog
    await expect(page.locator('.dialog-head h2')).toContainText('Client portal');

    // 10. Authenticate with the new password
    await page.locator('input[type="email"]').fill(testEmail);
    await page.locator('input[name="password"]').fill(newPassword);
    await page.locator('#auth-submit-btn').click();

    // Verify successful client portal login navigation
    await page.waitForURL(/\/client|\/dashboard/, { timeout: 15000 });
    expect(page.url()).toMatch(/\/client|\/dashboard/);
  });

  test('5. Post-cleanup page reload without tokens safely displays missing session notice and interactive request link', async ({ page }) => {
    const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    const testEmail = 'singh.variz31@gmail.com';

    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email: testEmail,
      options: { redirectTo: 'http://127.0.0.1:3000/reset-password' }
    });
    expect(linkErr).toBeNull();
    const actionLink = linkData.properties.action_link;

    const verifyRes = await fetch(actionLink, { redirect: 'manual' });
    expect(verifyRes.status).toBe(303);
    const redirectUrl = verifyRes.headers.get('location');
    const hash = redirectUrl.split('#')[1];

    // Navigate to reset password with hash
    await page.goto('/reset-password#' + hash);
    await expect(page.locator('section.dialog')).toBeVisible();
    await expect(page.locator('.dialog-head h2')).toContainText('Choose a new password');

    // Wait until URL hash has been cleaned to '/reset-password' to protect token from browser history
    await page.waitForFunction(() => window.location.hash === '');

    // Reload the page: because hash was cleaned and tokens were not persisted in persistent storage,
    // reloading safely detects missing recovery tokens and displays the recovery prompt
    await page.reload();

    await expect(page.locator('section.dialog')).toBeVisible();
    await expect(page.locator('.dialog-head h2')).toContainText('Choose a new password');
    const missingAlert = page.locator('p.form-alert, [role="alert"]');
    await expect(missingAlert).toBeVisible();
    await expect(missingAlert).toContainText('No active password recovery session found');

    // Clicking request new link cleanly takes user to the request form
    const requestBtn = page.locator('#request-new-reset-btn');
    await expect(requestBtn).toBeVisible();
    await requestBtn.click();
    await expect(page.locator('.dialog-head h2')).toContainText('Reset your password');
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });
});

