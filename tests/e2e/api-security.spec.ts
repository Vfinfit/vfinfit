import { test, expect } from '@playwright/test';
import { openDashboardAs, installSupabaseStub, mockUsersMe } from './helpers';

test.describe('API Security & Error Handling', () => {

  test('NO MOCK ON DENIAL: a 403 from the backend rejects instead of returning fabricated revenue', async ({ page }) => {
    await openDashboardAs(page, 'ADMIN');

    await page.route('**/api/v1/dashboard/admin', route =>
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: 'Forbidden' }),
      })
    );

    const outcome = await page.evaluate(async () => {
      // Force the direct-Supabase branch of fetchAdminDashboard to fail so the
      // call falls through to apiCall("/dashboard/admin"). Mutating the
      // stubbed client, not the application.
      const sb = (window as any).FinFitAuth.getClient();
      sb.from = () => {
        const chain: any = {
          select: () => chain,
          eq: () => chain,
          order: () => chain,
          then: (res: any) => Promise.resolve({ data: null, error: { message: 'permission denied' } }).then(res),
        };
        return chain;
      };

      try {
        const res = await (window as any).FinfitAPI.fetchAdminDashboard();
        return { threw: false, body: JSON.stringify(res) };
      } catch (e: any) {
        return { threw: true, message: String(e && e.message) };
      }
    });

    // The old catch block answered any failure with resolveMock(), which
    // returned totalRevenue: 128450 as a successful envelope.
    expect(outcome.threw).toBe(true);
    expect(outcome.body ?? '').not.toContain('128450');
  });

  test('BEARER TOKEN SURVIVES: criticalApiCall sends Authorization even with caller options', async ({ page }) => {
    await openDashboardAs(page, 'ADMIN');

    let capturedAuth: string | undefined;
    let sawRequest = false;
    await page.route('**/api/v1/users/*', route => {
      sawRequest = true;
      capturedAuth = route.request().headers()['authorization'];
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    // deleteUser is the vehicle: a criticalApiCall that passes its own options.
    // This used to drive deleteCustomer, but that no longer reaches the REST
    // backend — it deletes through Supabase and only falls back to
    // criticalApiCall when no Supabase client exists. The property under test
    // (options must not clobber the Authorization header) is unchanged.
    await page.evaluate(() => (window as any).FinfitAPI.deleteUser('usr_test_123'));

    // criticalApiCall used to spread ...options AFTER headers, so any caller
    // supplying options.headers wiped the Bearer token.
    expect(sawRequest).toBe(true);
    expect(capturedAuth).toBe('Bearer mock-access-token');
  });

  test('OTP CANNOT BE BYPASSED: a rejected 6-digit code returns an error, not a fabricated session', async ({ page }) => {
    // Exercises the real js/supabase-auth.js verifyOtp against a client whose
    // verifyOtp always fails. The removed fallback ended in
    // `token.length >= 6`, so every wrong 6-digit code returned a mock user.
    await installSupabaseStub(page, { verifyOtpOk: false, hasSession: false });
    await page.goto('/');

    const result = await page.evaluate(async () => {
      const res = await (window as any).FinFitAuth.verifyOtp('victim@example.com', '000000');
      return { res, attempts: (window as any).__testCalls.verifyOtp };
    });

    expect(result.res.error).toBeTruthy();
    expect(result.res.user).toBeUndefined();
    expect(result.res.session).toBeUndefined();
    // All three type variants tried, then a real failure returned.
    expect(result.attempts).toBeGreaterThanOrEqual(1);
  });

  test('SIGNUP METADATA IS NOT A ROLE: the client never sends a role the webhook would trust', async ({ page }) => {
    // The escalation path was the backend webhook reading
    // raw_user_meta_data.role. That is now hard-coded to CUSTOMER server-side
    // (apps/backend/src/modules/auth/index.ts). What is assertable from the
    // browser is that no client path receives an elevated role back.
    await installSupabaseStub(page, { hasSession: false });
    await page.goto('/');

    const result = await page.evaluate(async () =>
      await (window as any).FinFitAuth.signUp({
        email: `inject_${Date.now()}@example.com`,
        password: 'TestPassword123!',
        name: 'Injector',
        role: 'ADMIN',
      })
    );

    expect(result.user?.app_metadata?.role).toBeUndefined();
    expect(result.user?.role).not.toBe('ADMIN');
  });

  test('AGENT WALLET IS REAL: balances come from the API, not the hardcoded mock', async ({ page }) => {
    await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
    await mockUsersMe(page, 'ADMIN');
    await page.route('**/api/v1/agent/wallet', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { balance: 777, totalEarned: 999, totalWithdrawn: 0 } }),
      })
    );
    // renderAgentWallet also reads commissions to derive the pending figure.
    // Leaving it unrouted makes the tab fail honestly into the error card —
    // correct behaviour, but it would mask what this test is checking.
    await page.route('**/api/v1/commissions', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      })
    );
    await page.goto('/dashboard.html');
    await page.waitForFunction(() => (window as any).FinfitApp?.authRole === 'ADMIN', undefined, { timeout: 10000 });

    await page.evaluate(() => (window as any).FinfitApp.loadTab('agent-wallet'));

    const vc = page.locator('#view-container');
    await expect(vc).toContainText('777', { timeout: 10000 });

    // mockDB.agentWallet was availableBalance 3450 / totalEarned 18900.
    const content = await vc.textContent();
    expect(content).not.toContain('3,450');
    expect(content).not.toContain('18,900');
  });

});
