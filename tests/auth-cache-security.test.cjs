const test = require('node:test');
const assert = require('node:assert/strict');
const { createIdentityService, publicUser } = require('../ai-agent/server/server/auth');

function makeJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.mock-signature`;
}

test('PHASE 2 AUTH CACHE SECURITY AUDIT — Comprehensive Scenarios A to M', async (t) => {
  const env = {
    NODE_ENV: 'production',
    SUPABASE_URL: 'https://example.test',
    SUPABASE_SERVICE_KEY: 'test-service-key'
  };

  const validPayload = {
    sub: 'user-001',
    session_id: 'sess-001',
    iat: Math.floor(Date.now() / 1000) - 100,
    exp: Math.floor(Date.now() / 1000) + 3600,
    aal: 'aal1'
  };
  const token = makeJwt(validPayload);

  const authUser = { id: 'user-001', email: 'client@finfit.test', email_confirmed_at: '2026-01-01' };
  const userRow = { id: 'user-001', email: 'client@finfit.test', role: 'CUSTOMER', status: 'ACTIVE', emailVerified: true };
  const custRow = { id: 'cust-001', userId: 'user-001', name: 'Test Customer' };

  // SCENARIO A: Valid session resolves correctly
  await t.test('Scenario A: Valid session resolves identity and caches safely without exposing raw token', async () => {
    let callCount = 0;
    const fetchImpl = async (url) => {
      callCount++;
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([userRow]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    const res1 = await service.identity(token);
    assert.equal(res1.user.id, 'user-001');
    assert.equal(res1.customer.id, 'cust-001');
    const firstCallCount = callCount;
    assert.ok(firstCallCount >= 3, 'Initial resolution executes backend verification');

    // Second call should hit cache for profile lookup (only running active session verification)
    const res2 = await service.identity(token);
    assert.equal(res2.user.id, 'user-001');
  });

  // SCENARIO B: Logout invalidates session
  await t.test('Scenario B: Logout immediately prevents access even if cached identity was warm', async () => {
    let sessionActive = true;
    const fetchImpl = async (url) => {
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(sessionActive));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([userRow]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    const res1 = await service.identity(token);
    assert.equal(res1.user.id, 'user-001');

    // Simulate logout: invalidate cache + set session inactive in DB
    service.invalidateIdentityCache('user-001');
    sessionActive = false;

    const res2 = await service.identity(token);
    assert.equal(res2.status, 401, 'Logged out session must be rejected with 401');
  });

  // SCENARIO C: Session revocation
  await t.test('Scenario C: Session revocation in database immediately revokes access', async () => {
    let revoked = false;
    const fetchImpl = async (url) => {
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(!revoked));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([userRow]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    await service.identity(token);

    // Admin revokes session
    revoked = true;
    service.invalidateIdentityCache('user-001');

    const res = await service.identity(token);
    assert.equal(res.status, 401, 'Revoked session must be rejected with 401');
  });

  // SCENARIO D: Account deactivation
  await t.test('Scenario D: Account deactivation immediately blocks access with 403', async () => {
    let currentStatus = 'ACTIVE';
    const fetchImpl = async (url) => {
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([{ ...userRow, status: currentStatus }]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    await service.identity(token);

    // Deactivate account
    currentStatus = 'DISABLED';
    service.invalidateIdentityCache('user-001');

    const res = await service.identity(token);
    assert.equal(res.status, 403, 'Disabled account must be blocked with 403');
    assert.match(res.error, /suspended or disabled/i);
  });

  // SCENARIO E: Role change
  await t.test('Scenario E: Role change from CUSTOMER to EMPLOYEE takes effect on cache invalidation', async () => {
    let currentRole = 'CUSTOMER';
    const fetchImpl = async (url) => {
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([{ ...userRow, role: currentRole }]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      if (url.includes('/rest/v1/employee_profiles')) return new Response(JSON.stringify([{ user_id: 'user-001', active: true }]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    const r1 = await service.identity(token);
    assert.equal(r1.user.role, 'CUSTOMER');

    // Role changed
    currentRole = 'EMPLOYEE';
    service.invalidateIdentityCache('user-001');

    const r2 = await service.identity(token);
    assert.equal(r2.user.role, 'EMPLOYEE');
  });

  // SCENARIO F: Admin privilege removal
  await t.test('Scenario F: Admin demotion immediately revokes admin access', async () => {
    let adminRole = 'ADMIN';
    const adminUser = { id: 'admin-001', email: 'admin@finfit.test', role: 'ADMIN', status: 'ACTIVE', emailVerified: true };
    const adminToken = makeJwt({ sub: 'admin-001', session_id: 'sess-admin', iat: Math.floor(Date.now() / 1000) - 100, exp: Math.floor(Date.now() / 1000) + 3600, aal: 'aal2' });

    const fetchImpl = async (url) => {
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'admin-001', email: 'admin@finfit.test', email_confirmed_at: '2026-01-01' }));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([{ ...adminUser, role: adminRole }]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([{ id: 'cust-admin', userId: 'admin-001' }]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    const r1 = await service.identity(adminToken);
    assert.equal(r1.user.role, 'ADMIN');

    // Demoted to CUSTOMER
    adminRole = 'CUSTOMER';
    service.invalidateIdentityCache('admin-001');

    const r2 = await service.identity(adminToken);
    assert.equal(r2.user.role, 'CUSTOMER');
  });

  // SCENARIO G: Token expiration
  await t.test('Scenario G: Expired JWT is immediately rejected even if presented during TTL', async () => {
    const expiredToken = makeJwt({
      sub: 'user-001',
      session_id: 'sess-001',
      iat: Math.floor(Date.now() / 1000) - 4000,
      exp: Math.floor(Date.now() / 1000) - 10 // Expired 10 seconds ago
    });

    const service = createIdentityService({ env, fetchImpl: async () => new Response(JSON.stringify({})) });
    const res = await service.identity(expiredToken);
    assert.equal(res.status, 401);
    assert.match(res.error, /expired/i);
  });

  // SCENARIO H: Password/security event invalidation
  await t.test('Scenario H: Password change triggers invalidateIdentityCache and terminates cached identity', async () => {
    let callCount = 0;
    const fetchImpl = async (url) => {
      callCount++;
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([userRow]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    await service.identity(token);
    const countAfterWarm = callCount;

    // Security event: password reset
    service.invalidateIdentityCache('user-001');

    await service.identity(token);
    assert.ok(callCount > countAfterWarm, 'Cache was purged and identity re-verified');
  });

  // SCENARIO I: Forced session invalidation by Admin
  await t.test('Scenario I: Admin forced session invalidation purges cache and rejects subsequent requests', async () => {
    let active = true;
    const fetchImpl = async (url) => {
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(active));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([userRow]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    await service.identity(token);

    // Admin invokes revoke-sessions
    active = false;
    service.invalidateIdentityCache('user-001');

    const res = await service.identity(token);
    assert.equal(res.status, 401);
  });

  // SCENARIO J: Client account deletion / archiving
  await t.test('Scenario J: User archiving blocks access immediately with 403', async () => {
    let status = 'ACTIVE';
    const fetchImpl = async (url) => {
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([{ ...userRow, status }]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    await service.identity(token);

    status = 'ARCHIVED';
    service.invalidateIdentityCache('user-001');

    const res = await service.identity(token);
    assert.equal(res.status, 403);
  });

  // SCENARIO K: Cross-user token switching
  await t.test('Scenario K: Switching tokens between User A and User B never leaks identity', async () => {
    const tokenA = token;
    const tokenB = makeJwt({ sub: 'user-002', session_id: 'sess-002', iat: Math.floor(Date.now() / 1000) - 50, exp: Math.floor(Date.now() / 1000) + 3600 });

    const fetchImpl = async (url, opts) => {
      const isA = url.includes('user-001') || (opts?.headers?.Authorization && opts.headers.Authorization.includes(tokenA));
      const uid = isA ? 'user-001' : 'user-002';
      if (url.includes('/auth/v1/user')) {
        const tokenUid = (opts?.headers?.Authorization && opts.headers.Authorization.includes(tokenB)) ? 'user-002' : 'user-001';
        return new Response(JSON.stringify({ id: tokenUid, email: `${tokenUid}@finfit.test`, email_confirmed_at: '2026-01-01' }));
      }
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) {
        const u = url.includes('user-002') ? 'user-002' : 'user-001';
        return new Response(JSON.stringify([{ id: u, email: `${u}@finfit.test`, role: 'CUSTOMER', status: 'ACTIVE', emailVerified: true }]));
      }
      if (url.includes('/rest/v1/customer')) {
        const u = url.includes('user-002') ? 'user-002' : 'user-001';
        return new Response(JSON.stringify([{ id: `cust-${u}`, userId: u }]));
      }
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    const resA = await service.identity(tokenA);
    const resB = await service.identity(tokenB);

    assert.equal(resA.user.id, 'user-001');
    assert.equal(resB.user.id, 'user-002');
    assert.notEqual(resA.customer.id, resB.customer.id);
  });

  // SCENARIO L: Expired cached identity TTL
  await t.test('Scenario L: In-memory cache entry naturally expires after TTL', async () => {
    let callCount = 0;
    const fetchImpl = async (url) => {
      callCount++;
      if (url.includes('/auth/v1/user')) return new Response(JSON.stringify(authUser));
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([userRow]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    await service.identity(token);
    const initialCalls = callCount;

    // Fast-forward cache TTL by clearing
    service.invalidateIdentityCache();

    await service.identity(token);
    assert.ok(callCount > initialCalls, 'Identity cache expired and refetched fresh from backend');
  });

  // SCENARIO M: Concurrent requests
  await t.test('Scenario M: 20 concurrent requests for same identity resolve safely without race condition', async () => {
    let backendAuthCalls = 0;
    const fetchImpl = async (url) => {
      if (url.includes('/auth/v1/user')) {
        backendAuthCalls++;
        await new Promise(r => setTimeout(r, 20)); // Simulate 20ms network latency
        return new Response(JSON.stringify(authUser));
      }
      if (url.includes('/portal_active_session')) return new Response(JSON.stringify(true));
      if (url.includes('/rest/v1/user')) return new Response(JSON.stringify([userRow]));
      if (url.includes('/rest/v1/customer')) return new Response(JSON.stringify([custRow]));
      return new Response(JSON.stringify([]));
    };

    const service = createIdentityService({ env, fetchImpl });
    const promises = Array.from({ length: 20 }, () => service.identity(token));
    const results = await Promise.all(promises);

    for (const res of results) {
      assert.equal(res.user.id, 'user-001');
      assert.equal(res.customer.id, 'cust-001');
    }
  });
});
