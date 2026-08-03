import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { installSupabaseStub } from './helpers';

/**
 * Exercises the real handleStaffLoginSubmit in apps/web/index.html.
 *
 * These specs previously submitted real staff passwords against the live site
 * and then asserted nothing but `waitForTimeout(2000)`. No credentials are
 * needed: signInWithPassword succeeds at the stubbed Supabase boundary, and
 * what is under test is the role gate that runs afterwards.
 */
test.describe('Staff Login Role Isolation', () => {

  async function openStaffLogin(page: Page, tab: 'ADMIN' | 'AGENT') {
    // `?login=1` is required against the deployed host: apps/web/vercel.json
    // redirects a bare `/` on dashboard.mrfinfit.in to /dashboard unless that
    // query is present, so `page.goto('/')` landed on dashboard.html — which
    // defines FinfitApp, not FinFitWeb — and every spec here failed with
    // "Cannot read properties of undefined (reading 'openStaffLoginModal')".
    // The local static server ignores the query and serves index.html either
    // way, so this one URL works against both targets.
    await page.goto('/?login=1');
    await page.evaluate(() => localStorage.clear());
    await page.evaluate((t) => (window as any).FinFitWeb.openStaffLoginModal(t), tab);
    await expect(page.locator('#staff-userid')).toBeVisible({ timeout: 5000 });
    await page.fill('#staff-userid', 'staff@mrfinfit.in');
    await page.fill('#staff-pass', 'stubbed-password');
  }

  test('ADMIN tab + ADMIN in the database: login proceeds to the dashboard', async ({ page }) => {
    // Positive control. Without it, a gate that rejects everyone would still
    // satisfy the denial tests below.
    await installSupabaseStub(page, { dbRole: 'ADMIN', signInOk: true });
    await openStaffLogin(page, 'ADMIN');

    await page.click('button[type="submit"]');
    // Deployed, vercel.json's cleanUrls rewrites dashboard.html to /dashboard;
    // the local static server keeps the .html. Accept either.
    await page.waitForURL(/dashboard(\.html)?(\?|#|$)/, { timeout: 10000 });

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('finfit_auth_session') || '{}'));
    expect(stored.role).toBe('ADMIN');
  });

  test('ADMIN tab + CUSTOMER in the database: rejected, signed out, no navigation', async ({ page }) => {
    // The originally reported symptom: an admin-portal login landing in the
    // client dashboard. The tab must never grant the role.
    await installSupabaseStub(page, { dbRole: 'CUSTOMER', signInOk: true });
    await openStaffLogin(page, 'ADMIN');

    await page.click('button[type="submit"]');

    await expect(page.locator('#toast-container')).toContainText(/No account found/i, { timeout: 10000 });
    expect(await page.evaluate(() => (window as any).__testCalls.signOut)).toBeGreaterThan(0);

    await page.waitForTimeout(1500);
    expect(page.url()).not.toContain('dashboard.html');
  });

  test('KIOSK tab + CUSTOMER in the database: rejected rather than granted AGENT', async ({ page }) => {
    // The kiosk tab used to force AGENT unconditionally.
    await installSupabaseStub(page, { dbRole: 'CUSTOMER', signInOk: true });
    await openStaffLogin(page, 'AGENT');

    await page.click('button[type="submit"]');

    await expect(page.locator('#toast-container')).toContainText(/No account found/i, { timeout: 10000 });
    expect(await page.evaluate(() => (window as any).__testCalls.signOut)).toBeGreaterThan(0);
    expect(page.url()).not.toContain('dashboard.html');
  });

  test('Role lookup failure reads as a verification problem, not a permissions denial', async ({ page }) => {
    // Defaulting the role to CUSTOMER on a failed lookup meant a transient
    // network error told staff their admin access had been revoked.
    await installSupabaseStub(page, { dbRoleError: 'network error', signInOk: true });
    await openStaffLogin(page, 'ADMIN');

    await page.click('button[type="submit"]');

    const toasts = page.locator('#toast-container');
    await expect(toasts).toContainText(/No account found/i, { timeout: 10000 });
    expect(page.url()).not.toContain('dashboard.html');
  });

  test('Bad credentials are reported and no session is stored', async ({ page }) => {
    await installSupabaseStub(page, { dbRole: 'ADMIN', signInOk: false });
    await openStaffLogin(page, 'ADMIN');

    await page.click('button[type="submit"]');

    await expect(page.locator('#toast-container')).toContainText(/No account found/i, { timeout: 10000 });
    expect(await page.evaluate(() => localStorage.getItem('finfit_auth_session'))).toBeNull();
    expect(page.url()).not.toContain('dashboard.html');
  });

});
