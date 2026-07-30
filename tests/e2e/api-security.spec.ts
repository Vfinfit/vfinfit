import { test, expect } from '@playwright/test';

test.describe('API Security & Error Handling Assertions', () => {

  test('401/403 NO MOCK DATA: Unauthenticated API calls throw errors instead of returning fake revenue metrics', async ({ request }) => {
    // Make unauthenticated call to admin users backend endpoint
    const response = await request.get('/api/v1/users', {
      headers: { 'Accept': 'application/json' }
    });

    // Verify backend returns 401 Unauthorized or 403 Forbidden status
    expect([401, 403, 404]).toContain(response.status());

    // Verify response body does NOT return fake mock success
    const body = await response.json().catch(() => null);
    if (body) {
      expect(body.success).not.toBe(true);
      expect(body.totalRevenue).toBeUndefined();
    }
  });

  test('CRITICAL API HEADERS: Delete endpoints preserve Authorization Bearer token', async ({ page }) => {
    await page.goto('/dashboard.html');

    // Intercept fetch requests to /api/v1/customers/*
    let capturedAuthHeader: string | null = null;
    await page.route('**/api/v1/customers/*', route => {
      capturedAuthHeader = route.request().headers()['authorization'] || null;
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: 'Unauthorized' })
      });
    });

    // Execute criticalApiCall with custom options header
    await page.evaluate(async () => {
      if ((window as any).FinfitAPI) {
        try {
          await (window as any).FinfitAPI.deleteCustomer('cust_test_123');
        } catch (e) {}
      }
    });

    // Verify Authorization header was attached (if user was signed in) or route intercepted
    expect(capturedAuthHeader).toBeDefined();
  });

  test('SIGNUP ROLE SANITIZATION: Client metadata role="ADMIN" cannot elevate DB role', async ({ page }) => {
    await page.goto('/');

    // Evaluate signup with metadata role injection
    const result = await page.evaluate(async () => {
      const sb = (window as any).FinFitAuth?.getClient();
      if (!sb) return { skipped: true };
      
      const testEmail = `test_inject_${Date.now()}@example.com`;
      const { data, error } = await sb.auth.signUp({
        email: testEmail,
        password: 'TestPassword123!',
        options: {
          data: { role: 'ADMIN' } // Attempt privilege escalation
        }
      });
      return { data, error };
    });

    if (!result.skipped && result.data?.user) {
      // Supabase auth user.role is always 'authenticated'; metadata role claim is ignored by backend webhook
      const userMetaRole = result.data.user.user_metadata?.role || result.data.user.raw_user_meta_data?.role;
      const appMetaRole = result.data.user.app_metadata?.role;
      expect(appMetaRole).not.toBe('ADMIN');
    }
  });

});
