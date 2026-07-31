import { test, expect } from '@playwright/test';
import { openDashboardAs, failOtherApiCalls, installSupabaseStub, mockUsersMe, toastWithText } from './helpers';

/**
 * Drives the real FinfitApp. Nothing here reimplements loadTab, switchRole or
 * TAB_ROLES — if the application's guard is removed, these tests fail.
 */
test.describe('Tab Route Guards & Role Authorization', () => {

  test('ROUTE GUARD: a CUSTOMER calling loadTab("admin-users") is denied and the admin view never renders', async ({ page }) => {
    await openDashboardAs(page, 'CUSTOMER');

    await page.evaluate(() => (window as any).FinfitApp.loadTab('admin-users'));

    await expect(toastWithText(page, /Access Denied/i)).toBeVisible({ timeout: 5000 });

    const content = await page.locator('#view-container').textContent();
    expect(content).not.toContain('User & Role Management');
    expect(await page.evaluate(() => (window as any).FinfitApp.activeTab)).not.toBe('admin-users');
  });

  test('ROUTE GUARD: an ADMIN calling loadTab("admin-users") is allowed through', async ({ page }) => {
    // Negative control. Without this, a guard that blocks *everyone* would
    // still satisfy the test above.
    await openDashboardAs(page, 'ADMIN');

    await page.evaluate(() => (window as any).FinfitApp.loadTab('admin-users'));

    await expect(toastWithText(page, /Access Denied/i)).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).FinfitApp.activeTab)).toBe('admin-users');
  });

  test('ROLE SWITCH LOCK: a CUSTOMER calling switchRole("ADMIN") is rejected and the role is unchanged', async ({ page }) => {
    await openDashboardAs(page, 'CUSTOMER');

    await page.evaluate(() => (window as any).FinfitApp.switchRole('ADMIN'));

    await expect(toastWithText(page, /not authorized/i)).toBeVisible({ timeout: 5000 });
    expect(await page.evaluate(() => (window as any).FinfitApp.authRole)).toBe('CUSTOMER');
    expect(await page.evaluate(() => (window as any).FinfitApp.activeRole)).toBe('CUSTOMER');
  });

  test('BOOT RACE: switchRole is refused while authRole is still unresolved', async ({ page }) => {
    // The old guard read `if (this.authRole && …)`, so a call arriving before
    // checkAuthGuard resolved skipped the check and was treated as authorized.
    await openDashboardAs(page, 'ADMIN');

    const activeRole = await page.evaluate(() => {
      const app = (window as any).FinfitApp;
      app.authRole = null;
      app.activeRole = null;
      app.switchRole('ADMIN');
      return app.activeRole;
    });

    await expect(toastWithText(page, /not authorized/i)).toBeVisible({ timeout: 5000 });
    expect(activeRole).toBeNull();
  });

  test('ERROR BOUNDARY: a failing backend call renders the error card, never fabricated revenue', async ({ page }) => {
    await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
    await mockUsersMe(page, 'ADMIN');
    await failOtherApiCalls(page);
    await page.goto('/dashboard.html');
    await page.waitForFunction(() => (window as any).FinfitApp?.authRole === 'ADMIN', undefined, { timeout: 10000 });

    await page.evaluate(() => (window as any).FinfitApp.loadTab('admin-overview'));

    const vc = page.locator('#view-container');
    await expect(vc).toContainText(/Unable to Load Tab Data/i, { timeout: 10000 });
    await expect(page.locator('#view-container button', { hasText: 'Retry' })).toBeVisible();

    // resolveMock used to answer any failure with a fixed totalRevenue of
    // 128450. A denial must never render as revenue.
    const content = await vc.textContent();
    expect(content).not.toContain('128,450');
    expect(content).not.toContain('128450');
  });

  test('NO FABRICATED LISTS: a denied kiosk read reports failure instead of mock rows', async ({ page }) => {
    await openDashboardAs(page, 'ADMIN');

    // getClient() is the stub; kiosk reads resolve to { data: null }. The old
    // fetchKiosks merged localStorage phantoms and fell back to mockDB.kiosks
    // while still reporting success: true.
    const res = await page.evaluate(async () => {
      localStorage.setItem('finfit_created_kiosks', JSON.stringify([{ id: 'ksk_phantom', agentName: 'Phantom Kiosk' }]));
      return await (window as any).FinfitAPI.fetchKiosks();
    });

    const serialised = JSON.stringify(res);
    expect(serialised).not.toContain('Phantom Kiosk');
    expect(serialised).not.toContain('ksk_phantom');
  });

});
