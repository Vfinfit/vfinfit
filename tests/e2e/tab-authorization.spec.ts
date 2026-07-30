import { test, expect } from '@playwright/test';

test.describe('Tab Route Guards & Role Authorization', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard.html');
  });

  test('ROUTE GUARD: CUSTOMER role attempting loadTab("admin-users") is blocked with Access Denied toast', async ({ page }) => {
    // Inject CUSTOMER session into window context
    await page.evaluate(() => {
      if ((window as any).FinfitApp) {
        (window as any).FinfitApp.authRole = 'CUSTOMER';
      }
    });

    // Attempt to invoke admin-users tab
    await page.evaluate(() => {
      if ((window as any).FinfitApp) {
        (window as any).FinfitApp.loadTab('admin-users');
      }
    });

    // Assert Access Denied toast is shown
    const toast = page.locator('.toast, [role="alert"]').filter({ hasText: /Access Denied|not authorized/i });
    await expect(toast).toBeVisible({ timeout: 5000 });

    // Assert admin-users view is NOT rendered
    const viewContainer = page.locator('#view-container');
    const contentText = await viewContainer.textContent();
    expect(contentText).not.toContain('User & Role Management');
  });

  test('ROLE SWITCH LOCK: Client calling switchRole("ADMIN") is rejected', async ({ page }) => {
    // Inject CUSTOMER session into window context
    await page.evaluate(() => {
      if ((window as any).FinfitApp) {
        (window as any).FinfitApp.authRole = 'CUSTOMER';
        (window as any).FinfitApp.switchRole('ADMIN');
      }
    });

    // Assert warning toast is shown
    const toast = page.locator('.toast, [role="alert"]').filter({ hasText: /restricted|authorized/i });
    await expect(toast).toBeVisible({ timeout: 5000 });

    // Assert authRole remains CUSTOMER
    const currentRole = await page.evaluate(() => (window as any).FinfitApp?.authRole);
    expect(currentRole).toBe('CUSTOMER');
  });

  test('ERROR BOUNDARY: Failed API requests display error state card with retry button', async ({ page }) => {
    // Inject mock failure into FinfitAPI fetch call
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

    // Assert Error State card is rendered inside #view-container
    const errorCard = page.locator('#view-container').filter({ hasText: /Unable to Load Tab Data/i });
    await expect(errorCard).toBeVisible({ timeout: 5000 });

    // Assert Retry button is present
    const retryBtn = page.locator('button:has-text("Retry")');
    await expect(retryBtn).toBeVisible();
  });

});
