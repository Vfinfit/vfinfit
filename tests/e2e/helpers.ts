import type { Page } from '@playwright/test';

/**
 * Test harness for the FinFit web app.
 *
 * Design rule: stub only at the network boundary, never the application.
 *
 * Earlier versions of these specs replaced `window.FinfitApp` with a
 * hand-written object that reimplemented loadTab/switchRole/TAB_ROLES, then
 * asserted against that object. Those tests passed against any application
 * state whatsoever, including a completely broken one. Anything that mocks the
 * unit under test is not a test.
 *
 * Two boundaries get stubbed here:
 *
 *  1. The Supabase CDN bundle (`@supabase/supabase-js`). Replacing it means
 *     `js/supabase-auth.js` runs for real against a controllable client, so
 *     verifyOtp / signInWithPassword / getCurrentUserProfile are all genuinely
 *     exercised. addInitScript cannot do this — the CDN script loads after it
 *     and overwrites `window.supabase`.
 *
 *  2. `/api/v1/*` via page.route.
 */

export const TEST_USER_ID = 'usr_test_1';
export const TEST_EMAIL = 'test.user@example.com';

export type SupabaseStubOptions = {
  /** Role returned by `from('user').select('role')` — the server's answer. */
  dbRole?: 'ADMIN' | 'AGENT' | 'CUSTOMER' | null;
  /** Force the role lookup to fail, to test error handling vs. denial. */
  dbRoleError?: string | null;
  /** Whether signInWithPassword succeeds. */
  signInOk?: boolean;
  /** Whether there is an active session (drives checkAuthGuard). */
  hasSession?: boolean;
  /** Whether sb.auth.verifyOtp succeeds. */
  verifyOtpOk?: boolean;
};

function buildSupabaseStub(o: SupabaseStubOptions) {
  const cfg = {
    dbRole: o.dbRole ?? 'CUSTOMER',
    dbRoleError: o.dbRoleError ?? null,
    signInOk: o.signInOk ?? true,
    hasSession: o.hasSession ?? true,
    verifyOtpOk: o.verifyOtpOk ?? false,
    userId: TEST_USER_ID,
    email: TEST_EMAIL,
  };

  // Replaces the CDN bundle. Must expose `createClient` on window.supabase,
  // which is all js/supabase-auth.js consumes.
  return `
window.__testCfg = ${JSON.stringify(cfg)};
window.__testCalls = { signOut: 0, verifyOtp: 0, kioskUpdate: 0 };

function makeQuery(table) {
  const cfg = window.__testCfg;
  const result = () => {
    if (table === 'user') {
      if (cfg.dbRoleError) return { data: null, error: { message: cfg.dbRoleError } };
      return { data: cfg.dbRole ? { role: cfg.dbRole } : null, error: null };
    }
    return { data: null, error: null };
  };
  // Mirrors the supabase-js builder surface the app actually calls. Anything
  // missing here throws "is not a function" mid-render, which surfaces as an
  // unrelated screen failing to draw rather than as a clear harness gap.
  const chain = {
    select: () => chain,
    eq: () => chain,
    neq: () => chain,
    gt: () => chain,
    gte: () => chain,
    lt: () => chain,
    lte: () => chain,
    in: () => chain,
    or: () => chain,
    is: () => chain,
    order: () => chain,
    limit: () => chain,
    update: () => { if (table === 'kiosk') window.__testCalls.kioskUpdate++; return chain; },
    insert: () => chain,
    upsert: () => chain,
    maybeSingle: async () => result(),
    single: async () => result(),
    then: (res) => Promise.resolve(result()).then(res)
  };
  return chain;
}

window.supabase = {
  createClient: () => ({
    from: (table) => makeQuery(table),
    storage: { from: () => ({ upload: async () => ({ error: null }), createSignedUrl: async () => ({ data: null, error: null }) }) },
    auth: {
      getSession: async () => ({
        data: {
          session: window.__testCfg.hasSession
            ? { user: { id: window.__testCfg.userId, email: window.__testCfg.email }, access_token: 'mock-access-token' }
            : null
        }
      }),
      getUser: async () => ({
        data: {
          user: window.__testCfg.hasSession
            ? { id: window.__testCfg.userId, email: window.__testCfg.email, user_metadata: { name: 'Test User' }, app_metadata: {} }
            : null
        }
      }),
      signInWithPassword: async () => window.__testCfg.signInOk
        ? { data: { user: { id: window.__testCfg.userId, email: window.__testCfg.email }, session: {} }, error: null }
        : { data: null, error: { message: 'Invalid login credentials' } },
      signUp: async () => ({ data: { user: { id: window.__testCfg.userId, email: window.__testCfg.email, app_metadata: {}, user_metadata: {} } }, error: null }),
      signInWithOtp: async () => ({ data: {}, error: null }),
      verifyOtp: async () => {
        window.__testCalls.verifyOtp++;
        return window.__testCfg.verifyOtpOk
          ? { data: { user: { id: window.__testCfg.userId }, session: {} }, error: null }
          : { data: null, error: { message: 'Token has expired or is invalid' } };
      },
      signOut: async () => { window.__testCalls.signOut++; return { error: null }; },
      updateUser: async () => ({ data: {}, error: null }),
      refreshSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
    }
  })
};
`;
}

/** Replaces the Supabase CDN bundle with a controllable stub. Call before goto. */
export async function installSupabaseStub(page: Page, opts: SupabaseStubOptions = {}) {
  await page.route('**/@supabase/supabase-js*', route =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: buildSupabaseStub(opts) })
  );
}

/** Answers /api/v1/users/me with `role`, so checkAuthGuard can resolve. */
export async function mockUsersMe(page: Page, role: 'ADMIN' | 'AGENT' | 'CUSTOMER') {
  await page.route('**/api/v1/users/me', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: { id: TEST_USER_ID, email: TEST_EMAIL, name: 'Test User', role } }),
    })
  );
}

/** Fails every backend call except /users/me with a 500 envelope. */
export async function failOtherApiCalls(page: Page) {
  await page.route('**/api/v1/**', route => {
    if (route.request().url().includes('/users/me')) return route.fallback();
    return route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, error: 'Database Connection Failed' }),
    });
  });
}

/** Loads the dashboard as `role` with the real app code running. */
export async function openDashboardAs(page: Page, role: 'ADMIN' | 'AGENT' | 'CUSTOMER') {
  await installSupabaseStub(page, { dbRole: role, hasSession: true });
  await mockUsersMe(page, role);
  await page.goto('/dashboard.html');
  await page.waitForFunction(
    (r) => (window as any).FinfitApp?.authRole === r,
    role,
    { timeout: 10000 }
  );
}

/** Toasts rendered by the app's own showToast(). */
export function toastWithText(page: Page, pattern: RegExp) {
  return page.locator('#toast-container .toast').filter({ hasText: pattern });
}
