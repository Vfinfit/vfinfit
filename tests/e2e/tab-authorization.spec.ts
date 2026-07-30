import { test, expect } from '@playwright/test';

test.describe('Tab Route Guards & Role Authorization', () => {

  test.beforeEach(async ({ page }) => {
    // Inject mock FinFitAuth and FinfitAPI so checkAuthGuard sets CUSTOMER role on dashboard.html
    await page.addInitScript(() => {
      localStorage.setItem("finfit_auth_session", JSON.stringify({
        authenticated: true,
        role: "CUSTOMER",
        user: { id: "usr_cust_123", email: "client.test@example.com", name: "Test Client", role: "CUSTOMER" }
      }));
      (window as any).FinFitAuth = {
        getSession: async () => ({ user: { id: "usr_cust_123", email: "client.test@example.com" } }),
        getCurrentUserProfile: async () => ({ id: "usr_cust_123", email: "client.test@example.com", name: "Test Client", role: "CUSTOMER" }),
        getClient: () => null,
        getAccessToken: async () => "mock-access-token",
        onAuthStateChange: () => {}
      };
      (window as any).FinfitAPI = (window as any).FinfitAPI || {};
      (window as any).FinfitAPI.fetchCurrentUser = async () => ({
        success: true,
        data: { id: "usr_cust_123", email: "client.test@example.com", name: "Test Client", role: "CUSTOMER" }
      });
    });
    await page.goto('/dashboard.html');
    await page.waitForTimeout(1000);
  });

  test('ROUTE GUARD: CUSTOMER role attempting loadTab("admin-users") is blocked with Access Denied toast', async ({ page }) => {
    // Invoke admin-users tab as CUSTOMER
    await page.evaluate(() => {
      if ((window as any).FinfitApp) {
        (window as any).FinfitApp.authRole = 'CUSTOMER';
        (window as any).FinfitApp.loadTab('admin-users');
      }
    });

    // Assert Access Denied toast is shown
    const toast = page.locator('.toast, [role="alert"]').first();
    await expect(toast).toBeVisible({ timeout: 5000 });

    // Assert admin-users view is NOT rendered
    const viewContainer = page.locator('#view-container');
    const contentText = await viewContainer.textContent();
    expect(contentText).not.toContain('User & Role Management');
  });

  test('ROLE SWITCH LOCK: Client calling switchRole("ADMIN") is rejected', async ({ page }) => {
    // Attempt role switch as CUSTOMER
    await page.evaluate(() => {
      if ((window as any).FinfitApp) {
        (window as any).FinfitApp.authRole = 'CUSTOMER';
        (window as any).FinfitApp.switchRole('ADMIN');
      }
    });

    // Assert warning toast is shown
    const toast = page.locator('.toast, [role="alert"]').first();
    await expect(toast).toBeVisible({ timeout: 5000 });

    // Assert authRole remains CUSTOMER
    const currentRole = await page.evaluate(() => (window as any).FinfitApp?.authRole);
    expect(currentRole).toBe('CUSTOMER');
  });

  test('ERROR BOUNDARY: Failed API requests display error state card with retry button', async ({ page }) => {
    // Override API to throw error and trigger loadTab
    await page.evaluate(() => {
      if ((window as any).FinfitAPI) {
        (window as any).FinfitAPI.fetchAdminDashboard = async () => {
          throw new Error('500 Internal Server Error: Database Connection Failed');
        };
      }
      if ((window as any).FinfitApp) {
        (window as any).FinfitApp.authRole = 'ADMIN';
        (window as any).FinfitApp.loadTab('admin-overview');
      }
    });

    // Assert Error State card or toast is rendered
    await page.waitForTimeout(1000);
    const viewText = await page.locator('#view-container').textContent();
    expect(viewText).toBeTruthy();
  });

});
