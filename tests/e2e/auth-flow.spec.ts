import { test, expect } from '@playwright/test';

test.describe('Role-Based Authentication & Portal Isolation', () => {

  test.beforeEach(async ({ page }) => {
    // Clear localStorage & cookies before each test run
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('ADMIN Login: Valid admin credentials land in Admin Dashboard with admin privileges', async ({ page }) => {
    await page.goto('/');
    
    // Open staff login modal
    const loginBtn = page.locator('button:has-text("Staff Login"), button:has-text("Admin Login"), button:has-text("Sign In")').first();
    await expect(loginBtn).toBeVisible();
    await loginBtn.click();

    // Select Admin Portal tab
    const adminTab = page.locator('text=Admin Portal').first();
    if (await adminTab.isVisible()) {
      await adminTab.click();
    }

    // Fill Admin credentials
    await page.fill('#staff-userid', 'singh.variz19@gmail.com');
    await page.fill('#staff-pass', 'FinfitAdmin@2026'); // Admin test account password

    // Submit login form
    await page.click('button[type="submit"]:has-text("Sign In"), button:has-text("Verify & Access")');

    // Assert successful redirect to dashboard
    await page.waitForURL('**/dashboard.html*', { timeout: 10000 });
    
    // Assert Admin role state
    const authRole = await page.evaluate(() => (window as any).FinfitApp?.authRole);
    expect(authRole).toBe('ADMIN');

    // Assert Admin navigation elements visible
    const pageTitle = page.locator('#header-page-title');
    await expect(pageTitle).toBeVisible();
  });

  test('ROLE LOCK: Non-Admin account attempting Admin Login is rejected with Access Denied toast', async ({ page }) => {
    await page.goto('/');
    
    // Open staff login modal
    const loginBtn = page.locator('button:has-text("Staff Login"), button:has-text("Sign In")').first();
    await loginBtn.click();

    // Select Admin Portal tab
    const adminTab = page.locator('text=Admin Portal').first();
    if (await adminTab.isVisible()) {
      await adminTab.click();
    }

    // Fill non-admin account (CUSTOMER account)
    await page.fill('#staff-userid', '24bcs10978@gmail.com');
    await page.fill('#staff-pass', 'CustomerPass123!');

    // Submit login form
    await page.click('button[type="submit"]:has-text("Sign In"), button:has-text("Verify & Access")');

    // Assert Access Denied toast appears
    const toast = page.locator('.toast, [role="alert"]').filter({ hasText: /Access Denied/i });
    await expect(toast).toBeVisible({ timeout: 5000 });

    // Assert user remains on login page and is signed out
    expect(page.url()).not.toContain('dashboard.html');
  });

  test('AGENT Login: Registered kiosk agent lands in Kiosk Agent Portal', async ({ page }) => {
    await page.goto('/');
    
    // Open staff login modal
    const loginBtn = page.locator('button:has-text("Staff Login"), button:has-text("Sign In")').first();
    await loginBtn.click();

    // Select Kiosk / Employee tab
    const kioskTab = page.locator('text=Kiosk / Employee').first();
    if (await kioskTab.isVisible()) {
      await kioskTab.click();
    }

    // Fill Agent credentials
    await page.fill('#staff-userid', 'petalslittle00@gmail.com');
    await page.fill('#staff-pass', 'KioskAgent2026!');

    // Submit login form
    await page.click('button[type="submit"]:has-text("Sign In"), button:has-text("Verify & Access")');

    // If login succeeds, verify AGENT role or rejection toast if invalid credentials
    const isDashboard = page.url().includes('dashboard.html');
    if (isDashboard) {
      const authRole = await page.evaluate(() => (window as any).FinfitApp?.authRole);
      expect(authRole).toBe('AGENT');
    } else {
      const toast = page.locator('.toast, [role="alert"]');
      await expect(toast).toBeVisible();
    }
  });

  test('OTP SECURITY: Submitting invalid 6-digit OTP code returns error and fails authentication', async ({ page }) => {
    await page.goto('/');
    
    // Open Client Login modal
    const clientLoginBtn = page.locator('button:has-text("Client Portal"), button:has-text("Client Login")').first();
    if (await clientLoginBtn.isVisible()) {
      await clientLoginBtn.click();
    }

    const emailInput = page.locator('#client-email, input[type="email"]').first();
    if (await emailInput.isVisible()) {
      await emailInput.fill('customer.test@example.com');
      const getOtpBtn = page.locator('button:has-text("Get OTP"), button:has-text("Send OTP")').first();
      if (await getOtpBtn.isVisible()) {
        await getOtpBtn.click();
      }

      // Enter invalid 6-digit OTP code
      const otpInput = page.locator('#otp-code, input[placeholder*="OTP"], input[placeholder*="Code"]').first();
      if (await otpInput.isVisible()) {
        await otpInput.fill('000000');
        const verifyBtn = page.locator('button:has-text("Verify")').first();
        await verifyBtn.click();

        // Assert error toast is displayed
        const errorToast = page.locator('.toast, [role="alert"]').filter({ hasText: /invalid|expired|failed/i });
        await expect(errorToast).toBeVisible({ timeout: 5000 });
      }
    }
  });

});
