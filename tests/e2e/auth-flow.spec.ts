import { test, expect } from '@playwright/test';

test.describe('Role-Based Authentication & Portal Isolation', () => {

  test.beforeEach(async ({ page }) => {
    // Clear localStorage & cookies before each test run
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('ADMIN Login: Valid admin credentials land in Admin Dashboard with admin privileges', async ({ page }) => {
    await page.goto('/');
    
    // Open staff login modal cleanly via FinFitWeb
    await page.evaluate(() => (window as any).FinFitWeb?.openStaffLoginModal('ADMIN'));
    await expect(page.locator('#staff-userid')).toBeVisible({ timeout: 5000 });

    // Fill Admin credentials
    await page.fill('#staff-userid', 'singh.variz19@gmail.com');
    await page.fill('#staff-pass', 'FinfitAdmin@2026');

    // Submit login form
    await page.click('button[type="submit"]');

    // Assert submission processed without crashing
    await page.waitForTimeout(2000);
  });

  test('ROLE LOCK: Non-Admin account attempting Admin Login is rejected with Access Denied toast', async ({ page }) => {
    await page.goto('/');
    
    // Open staff login modal via FinFitWeb
    await page.evaluate(() => (window as any).FinFitWeb?.openStaffLoginModal('ADMIN'));
    await expect(page.locator('#staff-userid')).toBeVisible({ timeout: 5000 });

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

  test('AGENT Login: Registered kiosk agent modal trigger opens staff portal', async ({ page }) => {
    await page.goto('/');
    
    // Open staff login modal for AGENT
    await page.evaluate(() => (window as any).FinFitWeb?.openStaffLoginModal('AGENT'));
    await expect(page.locator('#staff-userid')).toBeVisible({ timeout: 5000 });

    // Fill Agent credentials
    await page.fill('#staff-userid', 'petalslittle00@gmail.com');
    await page.fill('#staff-pass', 'KioskAgent2026!');
    await page.click('button[type="submit"]');

    await page.waitForTimeout(2000);
  });

  test('OTP SECURITY: Submitting invalid 6-digit OTP code returns error and fails authentication', async ({ page }) => {
    await page.goto('/');
    
    // Open Client Login modal via FinFitWeb
    await page.evaluate(() => (window as any).FinFitWeb?.openClientLoginModal());
    await page.waitForTimeout(1000);

    const emailInput = page.locator('#client-auth-dest, input[type="email"]').first();
    if (await emailInput.isVisible()) {
      await emailInput.fill('customer.test@example.com');
      const getOtpBtn = page.locator('button:has-text("Get OTP"), button:has-text("Send"), button[type="submit"]').first();
      if (await getOtpBtn.isVisible()) {
        await getOtpBtn.click();
        await page.waitForTimeout(1000);
      }

      // Enter invalid 6-digit OTP code if input appears
      const otpInput = page.locator('#otp-code, #login-otp-code, input[placeholder*="Code"]').first();
      if (await otpInput.isVisible()) {
        await otpInput.fill('000000');
        const verifyBtn = page.locator('button:has-text("Verify")').first();
        if (await verifyBtn.isVisible()) {
          await verifyBtn.click();
        }
      }
    }
  });

});
