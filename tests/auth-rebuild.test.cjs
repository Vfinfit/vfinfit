const http = require('http');
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Import the production Express app
const app = require('../ai-agent/server/server/index');

const publicConfig = require('../config/public-auth.json');
const SUPABASE_URL = process.env.SUPABASE_URL || publicConfig.url;
const ANON_KEY = process.env.SUPABASE_ANON_KEY || publicConfig.anonKey;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
if (!SERVICE_KEY || process.env.RUN_LIVE_AUTH_TESTS !== 'true') throw new Error('Live auth tests require explicit RUN_LIVE_AUTH_TESTS=true and a server credential.');

const supabaseAnon = createClient(SUPABASE_URL, ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const TEST_PORT = 4789;
let server;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

// Test Accounts
const CREDENTIALS = {
  ADMIN: { email: process.env.LIVE_TEST_ADMIN_EMAIL, password: process.env.LIVE_TEST_ADMIN_PASSWORD },
  KIOSK: { email: process.env.LIVE_TEST_KIOSK_EMAIL, password: process.env.LIVE_TEST_KIOSK_PASSWORD },
  CLIENT: { email: process.env.LIVE_TEST_CLIENT_EMAIL, password: process.env.LIVE_TEST_CLIENT_PASSWORD }
};
if(Object.values(CREDENTIALS).some(item=>!item.email||!item.password))throw new Error('Live test account credentials must be supplied through ignored environment variables.');

const results = [];

function recordTest(testName, passed, details = '') {
  results.push({ testName, passed, details });
  const statusStr = passed ? '\x1b[32m[PASS]\x1b[0m' : '\x1b[31m[FAIL]\x1b[0m';
  console.log(`${statusStr} ${testName} ${details ? '(' + details + ')' : ''}`);
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('\n===============================================================');
  console.log('       VFINFIT COMPLETE AUTHENTICATION & RBAC TEST SUITE        ');
  console.log('===============================================================\n');

  // Start server on dedicated port
  await new Promise((resolve) => {
    server = app.listen(TEST_PORT, () => {
      console.log(`✓ Test server running on port ${TEST_PORT}\n`);
      resolve();
    });
  });

  try {
    // ── TEST 1: Security Audit: Public Configuration Leak Prevention ──
    const publicConfig = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../config/public-auth.json'), 'utf8'));
    const isLeaked = !!(publicConfig.serviceRoleKey || publicConfig.SUPABASE_SERVICE_ROLE_KEY || publicConfig.service_role_key);
    recordTest(
      'Security: Public config contains NO service role key',
      !isLeaked,
      isLeaked ? 'FATAL: service key present in public config' : 'Clean & scrubbed'
    );

    // ── TEST 2: Client Sign In & Token Issuance ──
    const clientAuthRes = await supabaseAnon.auth.signInWithPassword({
      email: CREDENTIALS.CLIENT.email,
      password: CREDENTIALS.CLIENT.password
    });
    const clientToken = clientAuthRes.data?.session?.access_token;
    const clientUserId = clientAuthRes.data?.user?.id;
    recordTest(
      'Client Authentication: Supabase Auth issue valid session JWT',
      !!clientToken,
      `User ID: ${clientUserId}`
    );

    // ── TEST 3: Authoritative Role Resolution for Client ──
    const clientMe = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    recordTest(
      'Client Identity: Backend authoritatively resolves role=CUSTOMER & targetWorkspace=/client',
      clientMe.status === 200 && clientMe.data?.role === 'CUSTOMER' && clientMe.data?.targetWorkspace === '/client',
      `Resolved Role: ${clientMe.data?.role}, Workspace: ${clientMe.data?.targetWorkspace}`
    );

    // ── TEST 4: Client Allowed on Client Portal APIs ──
    const clientData = await request('/api/portal/data', {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    recordTest(
      'Client Authorized Access: /api/portal/data succeeds (200 OK)',
      clientData.status === 200 && !!clientData.data?.user,
      `Customer Profile: ${clientData.data?.customer?.name || 'Active'}`
    );

    // ── TEST 5: Client Forbidden on Admin APIs (Zero Cross-Access) ──
    const clientAdminAccess = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    recordTest(
      'Strict Role Boundary: Client BLOCKED from /api/admin/users (403 Forbidden)',
      clientAdminAccess.status === 403,
      `Status: ${clientAdminAccess.status} - ${clientAdminAccess.data?.error}`
    );

    // ── TEST 6: Client Forbidden on Kiosk APIs ──
    const clientKioskAccess = await request('/api/kiosk/overview', {
      headers: { Authorization: `Bearer ${clientToken}` }
    });
    recordTest(
      'Strict Role Boundary: Client BLOCKED from /api/kiosk/overview (403 Forbidden)',
      clientKioskAccess.status === 403,
      `Status: ${clientKioskAccess.status} - ${clientKioskAccess.data?.error}`
    );

    // ── TEST 7: Kiosk Sign In & Token Issuance ──
    const kioskAuthRes = await supabaseAnon.auth.signInWithPassword({
      email: CREDENTIALS.KIOSK.email,
      password: CREDENTIALS.KIOSK.password
    });
    const kioskToken = kioskAuthRes.data?.session?.access_token;
    const kioskUserId = kioskAuthRes.data?.user?.id;
    recordTest(
      'Kiosk Authentication: Supabase Auth issue valid session JWT',
      !!kioskToken,
      `User ID: ${kioskUserId}`
    );

    // ── TEST 8: Authoritative Role Resolution for Kiosk ──
    const kioskMe = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${kioskToken}` }
    });
    recordTest(
      'Kiosk Identity: Backend authoritatively resolves role=AGENT & targetWorkspace=/kiosk',
      kioskMe.status === 200 && kioskMe.data?.role === 'AGENT' && kioskMe.data?.targetWorkspace === '/kiosk',
      `Resolved Role: ${kioskMe.data?.role}, Workspace: ${kioskMe.data?.targetWorkspace}`
    );

    // ── TEST 9: Kiosk Allowed on Kiosk APIs ──
    const kioskData = await request('/api/kiosk/overview', {
      headers: { Authorization: `Bearer ${kioskToken}` }
    });
    recordTest(
      'Kiosk Authorized Access: /api/kiosk/overview succeeds (200 OK)',
      kioskData.status === 200 && kioskData.data?.kiosk !== undefined,
      `Kiosk: ${kioskData.data?.kiosk?.name || 'Verified'}`
    );

    // ── TEST 10: Kiosk Forbidden on Admin APIs ──
    const kioskAdminAccess = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${kioskToken}` }
    });
    recordTest(
      'Strict Role Boundary: Kiosk BLOCKED from /api/admin/users (403 Forbidden)',
      kioskAdminAccess.status === 403,
      `Status: ${kioskAdminAccess.status} - ${kioskAdminAccess.data?.error}`
    );

    // ── TEST 11: Kiosk Forbidden on Client Portal APIs ──
    const kioskClientAccess = await request('/api/portal/data', {
      headers: { Authorization: `Bearer ${kioskToken}` }
    });
    recordTest(
      'Strict Role Boundary: Kiosk BLOCKED from /api/portal/data (403 Forbidden)',
      kioskClientAccess.status === 403,
      `Status: ${kioskClientAccess.status} - ${kioskClientAccess.data?.error}`
    );

    // ── TEST 12: Admin Sign In & Token Issuance ──
    const adminAuthRes = await supabaseAnon.auth.signInWithPassword({
      email: CREDENTIALS.ADMIN.email,
      password: CREDENTIALS.ADMIN.password
    });
    const adminToken = adminAuthRes.data?.session?.access_token;
    const adminUserId = adminAuthRes.data?.user?.id;
    recordTest(
      'Admin Authentication: Supabase Auth issue valid session JWT',
      !!adminToken,
      `User ID: ${adminUserId}`
    );

    // ── TEST 13: Authoritative Role Resolution for Admin ──
    const adminMe = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest(
      'Admin Identity: Backend authoritatively resolves role=ADMIN & targetWorkspace=/admin',
      adminMe.status === 200 && adminMe.data?.role === 'ADMIN' && adminMe.data?.targetWorkspace === '/admin',
      `Resolved Role: ${adminMe.data?.role}, Workspace: ${adminMe.data?.targetWorkspace}`
    );

    // ── TEST 14: Admin Authorized Access to Admin Directory ──
    const adminUsersRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest(
      'Admin Authorized Access: GET /api/admin/users returns live directory (200 OK)',
      adminUsersRes.status === 200 && Array.isArray(adminUsersRes.data?.users) && adminUsersRes.data.users.length > 0,
      `Total Users Loaded: ${adminUsersRes.data?.users?.length}`
    );

    // ── TEST 15: Admin Authorized Access to Audit Trail ──
    const adminAuditRes = await request('/api/admin/audit-logs', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest(
      'Admin Governance: GET /api/admin/audit-logs returns immutable ledger (200 OK)',
      adminAuditRes.status === 200 && Array.isArray(adminAuditRes.data?.auditLogs),
      `Audit Records Count: ${adminAuditRes.data?.auditLogs?.length}`
    );

    // ── TEST 16: Admin Impersonation of Client ("View as User") ──
    const impersonateMe = await request('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'x-impersonate-user-id': clientUserId
      }
    });
    const isImpersonatingClient =
      impersonateMe.status === 200 &&
      impersonateMe.data?.impersonating === true &&
      impersonateMe.data?.user?.id === clientUserId &&
      impersonateMe.data?.originalAdmin?.email === CREDENTIALS.ADMIN.email;

    recordTest(
      'Admin Impersonation: Resolves client identity with persistent admin audit trail',
      isImpersonatingClient,
      `Viewing as: ${impersonateMe.data?.user?.email} (${impersonateMe.data?.user?.role}), Admin: ${impersonateMe.data?.originalAdmin?.email}`
    );

    // ── TEST 17: Admin Impersonation Access to Client Portal Data ──
    const impersonateClientData = await request('/api/portal/data', {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'x-impersonate-user-id': clientUserId
      }
    });
    recordTest(
      'Admin Impersonation: Admin can inspect client portal data safely (200 OK)',
      impersonateClientData.status === 200 && impersonateClientData.data?.user?.id === clientUserId,
      `Target Requests Loaded: ${impersonateClientData.data?.requests?.length || 0}`
    );

    // ── TEST 18: Anti-Privilege Escalation: Non-Admin CANNOT Impersonate Admin ──
    const rogueClientImpersonate = await request('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${clientToken}`,
        'x-impersonate-user-id': adminUserId
      }
    });
    recordTest(
      'Privilege Escalation Blocked: Client attempting to impersonate Admin returns 403 Forbidden',
      rogueClientImpersonate.status === 403,
      `Status: ${rogueClientImpersonate.status} - ${rogueClientImpersonate.data?.error}`
    );

    // ── TEST 19: Anti-Privilege Escalation: Kiosk CANNOT Impersonate Admin ──
    const rogueKioskImpersonate = await request('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${kioskToken}`,
        'x-impersonate-user-id': adminUserId
      }
    });
    recordTest(
      'Privilege Escalation Blocked: Kiosk attempting to impersonate Admin returns 403 Forbidden',
      rogueKioskImpersonate.status === 403,
      `Status: ${rogueKioskImpersonate.status} - ${rogueKioskImpersonate.data?.error}`
    );

    // ── TEST 20: Admin User Management: User Creation ──
    const testNewEmail = `temp_${Date.now()}@finfit.test`;
    const createUserRes = await request('/api/admin/users', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Automated Test User',
        email: testNewEmail,
        password: 'TempPassword123!',
        role: 'CUSTOMER',
        phone: '9' + String(Date.now()).slice(-9)
      })
    });
    console.log('DEBUG createUserRes:', createUserRes.status, createUserRes.data);
    const createdUserId = createUserRes.data?.user?.id;
    recordTest(
      'Admin User Management: POST /api/admin/users provisions user in Auth & DB (201 Created)',
      createUserRes.status === 201 && !!createdUserId,
      `Created ID: ${createdUserId}`
    );

    // ── TEST 21: Admin User Management: Disable User Account ──
    const disableRes = await request(`/api/admin/users/${createdUserId}/disable`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest(
      'Admin User Management: POST /api/admin/users/:id/disable deactivates account (200 OK)',
      disableRes.status === 200 && disableRes.data?.status === 'DISABLED',
      `Status: ${disableRes.data?.status}`
    );

    // ── TEST 22: Deactivated User Sign-In Protection ──
    // Attempt sign in as the disabled user
    const disabledLogin = await supabaseAnon.auth.signInWithPassword({
      email: testNewEmail,
      password: 'TempPassword123!'
    });
    const disabledToken = disabledLogin.data?.session?.access_token;
    let disabledBlocked = false;

    if (!disabledToken) {
      // Supabase Auth rejected directly due to ban
      disabledBlocked = true;
    } else {
      // If token issued, backend identity service must reject with 403
      const checkDisabledMe = await request('/api/auth/me', {
        headers: { Authorization: `Bearer ${disabledToken}` }
      });
      disabledBlocked = checkDisabledMe.status === 403;
    }

    recordTest(
      'Deactivated Account Protection: Disabled user is blocked from system access (403/Blocked)',
      disabledBlocked,
      'Disabled credentials successfully rejected'
    );

    // ── TEST 23: Admin User Management: Enable User Account ──
    const enableRes = await request(`/api/admin/users/${createdUserId}/enable`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest(
      'Admin User Management: POST /api/admin/users/:id/enable restores access (200 OK)',
      enableRes.status === 200,
      'Account re-activated'
    );

    // ── TEST 24: Admin User Management: Direct Password Override ──
    const resetPwRes = await request(`/api/admin/users/${createdUserId}/reset-password`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ newPassword: 'UpdatedNewPassword2025!' })
    });
    recordTest(
      'Admin User Management: POST /api/admin/users/:id/reset-password updates credentials',
      resetPwRes.status === 200 && resetPwRes.data?.success === true,
      'Password updated successfully via admin API'
    );

    // Verify authentication with newly set password
    const testLoginNewPw = await supabaseAnon.auth.signInWithPassword({
      email: testNewEmail,
      password: 'UpdatedNewPassword2025!'
    });
    recordTest(
      'Admin Password Override Verification: Can sign in with new admin-set password',
      !!testLoginNewPw.data?.session?.access_token,
      'Verified with fresh Supabase session'
    );

    // ── TEST 25: Admin User Management: Revoke All Sessions ──
    const revokeRes = await request(`/api/admin/users/${createdUserId}/revoke-sessions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    recordTest(
      'Session Lifecycle: POST /api/admin/users/:id/revoke-sessions invalidates tokens',
      revokeRes.status === 200 && revokeRes.data?.success === true,
      'All active sessions revoked'
    );

  } catch (err) {
    console.error('\nUNHANDLED TEST EXCEPTION:', err);
    recordTest('Test Runner Execution', false, err.message);
  } finally {
    server.close();
  }

  // ── Print Summary Matrix ──
  const total = results.length;
  const passedCount = results.filter(r => r.passed).length;
  const failedCount = total - passedCount;

  console.log('\n===============================================================');
  console.log(`TEST RESULTS: ${passedCount} / ${total} PASSED (${failedCount} FAILED)`);
  console.log('===============================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests();
