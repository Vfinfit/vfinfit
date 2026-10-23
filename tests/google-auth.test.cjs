const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { installWebAuth } = require('../ai-agent/server/server/web-auth');
const { createIdentityService } = require('../ai-agent/server/server/auth');
const { browserOrigin } = require('../ai-agent/server/server/session-cookies');

const env = {
  NODE_ENV: 'production',
  PUBLIC_SITE_URL: 'https://www.vfinfit.com',
  TRUSTED_ORIGINS: 'https://www.vfinfit.com,https://vfinfit.com',
  SUPABASE_URL: 'https://mock.supabase.co',
  SUPABASE_ANON_KEY: 'mock-anon-key',
  SUPABASE_SECRET_KEY: 'mock-service-role-key',
  ENFORCE_ADMIN_MFA: 'true'
};

async function createAuthHarness(t, { identityResult, userTokens = {} } = {}) {
  const app = express();
  app.use(express.json());
  const calls = [];

  const identityService = {
    identity: async (token) => {
      calls.push({ action: 'identity', token });
      if (typeof identityResult === 'function') return identityResult(token);
      return identityResult || {
        user: { id: 'usr-client-1', email: 'client@vfinfit.com', role: 'CUSTOMER', status: 'ACTIVE', emailVerified: true },
        customer: { id: 'cust-1', userId: 'usr-client-1', name: 'Verified Client' },
        kiosk: null,
        employeeProfile: null,
        mfaRequired: false,
        impersonating: false,
        originalAdmin: null
      };
    },
    request: async (path, options = {}, token) => {
      calls.push({ action: 'request', path, options, token });
      if (path.includes('/portal_session_revocations')) return [];
      return {};
    }
  };

  const clientFactory = () => ({
    auth: {
      setSession: async ({ access_token, refresh_token }) => {
        calls.push({ action: 'setSession', access_token, refresh_token });
        if (access_token === 'invalid-token') {
          return { data: { session: null }, error: { message: 'Invalid session token' } };
        }
        return {
          data: {
            session: {
              access_token,
              refresh_token,
              expires_in: 3600
            }
          },
          error: null
        };
      },
      signInWithPassword: async ({ email, password }) => {
        calls.push({ action: 'signInWithPassword', email });
        if (password === 'wrong-password') return { data: {}, error: new Error('Invalid credentials') };
        return {
          data: {
            session: { access_token: 'pwd-access-token', refresh_token: 'pwd-refresh-token', expires_in: 3600 }
          },
          error: null
        };
      },
      refreshSession: async ({ refresh_token }) => {
        calls.push({ action: 'refreshSession', refresh_token });
        return {
          data: { session: { access_token: 'refreshed-access', refresh_token, expires_in: 3600 } },
          error: null
        };
      }
    }
  });

  installWebAuth(app, { env, identityService, clientFactory });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const port = server.address().port;
  const request = (path, { method = 'POST', body, headers = {}, cookie } = {}) => {
    const reqHeaders = {
      origin: env.PUBLIC_SITE_URL,
      'Content-Type': 'application/json',
      ...headers
    };
    if (cookie) reqHeaders.cookie = cookie;
    return fetch(`http://127.0.0.1:${port}/api/auth/${path}`, {
      method,
      headers: reqHeaders,
      body: body ? JSON.stringify(body) : undefined
    });
  };

  return { request, calls };
}

test('Google Auth Backend 1: Authenticated Google user with matching client obtains secure HttpOnly session', async t => {
  const { request } = await createAuthHarness(t);
  const res = await request('session', {
    body: { access_token: 'valid-google-token', refresh_token: 'valid-google-refresh' }
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.equal(data.role, 'CUSTOMER');
  assert.equal(data.targetWorkspace, '/client');
  assert.equal(data.user.id, 'usr-client-1');

  // Verify HttpOnly cookies
  const cookies = res.headers.get('set-cookie');
  assert.ok(cookies.includes('vfinfit_access'));
  assert.ok(cookies.includes('vfinfit_refresh'));
  assert.ok(cookies.includes('HttpOnly'));
  assert.ok(cookies.includes('SameSite=Lax'));
  assert.ok(cookies.includes('Secure'));
});

test('Google Auth Backend 2: Google user without existing vFINFIT client is rejected with safe 403 message', async t => {
  const { request } = await createAuthHarness(t, {
    identityResult: {
      status: 403,
      error: 'No existing vFINFIT client account was found for this Google email address. Please create a client account first or sign in using your registered credentials.'
    }
  });

  const res = await request('session', {
    body: { access_token: 'stranger-google-token', refresh_token: 'stranger-refresh' }
  });

  assert.equal(res.status, 403);
  const data = await res.json();
  assert.match(data.error, /No existing vFINFIT client account was found/i);
  assert.equal(res.headers.get('set-cookie'), null);
});

test('Google Auth Backend 3: Anonymous or unverified Google token is rejected with 401', async t => {
  const { request } = await createAuthHarness(t, {
    identityResult: { status: 401, error: 'Verify your email before signing in.' }
  });

  const res = await request('session', {
    body: { access_token: 'unverified-token', refresh_token: 'refresh' }
  });

  assert.equal(res.status, 401);
  const data = await res.json();
  assert.match(data.error, /Verify your email/i);
  assert.equal(res.headers.get('set-cookie'), null);
});

test('Google Auth Backend 4: Inactive or suspended client account is rejected with 403', async t => {
  const { request } = await createAuthHarness(t, {
    identityResult: {
      status: 403,
      error: 'Your account has been suspended or disabled. Please contact the administrator.'
    }
  });

  const res = await request('session', {
    body: { access_token: 'banned-client-token', refresh_token: 'refresh' }
  });

  assert.equal(res.status, 403);
  const data = await res.json();
  assert.match(data.error, /suspended or disabled/i);
  assert.equal(res.headers.get('set-cookie'), null);
});

test('Google Auth Backend 5: Admin account authenticated via Google cannot bypass MFA or access client portal', async t => {
  const { request } = await createAuthHarness(t, {
    identityResult: {
      user: { id: 'admin-1', email: 'admin@vfinfit.com', role: 'ADMIN', status: 'ACTIVE', emailVerified: true },
      customer: null,
      kiosk: null,
      employeeProfile: null,
      mfaRequired: true,
      impersonating: false,
      originalAdmin: null
    }
  });

  const res = await request('session', {
    body: { access_token: 'admin-google-token', refresh_token: 'refresh' }
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.role, 'ADMIN');
  assert.equal(data.mfaRequired, true);
  assert.equal(data.targetWorkspace, '/admin');
  assert.notEqual(data.targetWorkspace, '/client');
});

test('Google Auth Backend 6: Malformed or invalid OAuth session tokens return HTTP 400 or 401 without crashing', async t => {
  const { request } = await createAuthHarness(t);

  // Missing tokens
  const res1 = await request('session', { body: {} });
  assert.equal(res1.status, 400);

  // Non-string tokens
  const res2 = await request('session', { body: { access_token: 12345, refresh_token: {} } });
  assert.equal(res2.status, 400);

  // Expired / invalid token rejected by auth provider
  const res3 = await request('session', { body: { access_token: 'invalid-token', refresh_token: 'bad-refresh' } });
  assert.equal(res3.status, 401);
});

test('Google Auth Backend 7: Cross-origin session establishment attempts are rejected with 403', async t => {
  const { request } = await createAuthHarness(t);
  const res = await request('session', {
    body: { access_token: 'valid-google-token', refresh_token: 'valid-google-refresh' },
    headers: { origin: 'https://malicious-attacker.com' }
  });

  assert.equal(res.status, 403);
  assert.equal(res.headers.get('set-cookie'), null);
});

test('Google Auth Backend 8: Logout terminates cookies and notifies provider', async t => {
  const { request, calls } = await createAuthHarness(t);
  const res = await request('logout', {
    cookie: 'vfinfit_access=active-token'
  });

  assert.equal(res.status, 200);
  const cookies = res.headers.get('set-cookie');
  assert.match(cookies, /vfinfit_access=;/);
  assert.match(cookies, /Expires=Thu, 01 Jan 1970/);
  assert.ok(calls.some(c => c.action === 'request' && c.path.includes('/auth/v1/logout')));
});

test('Google Auth Security 9: Zero client secrets or service-role keys exposed in public client bundles', () => {
  const fs = require('fs');
  const path = require('path');
  const pubClient = fs.readFileSync(path.resolve(__dirname, '../website/src/services/supabaseAuth.js'), 'utf8');
  assert.ok(!pubClient.includes('service_role'));
  assert.ok(!pubClient.includes('SUPABASE_SECRET_KEY'));
  assert.ok(!pubClient.includes('client_secret'));

  const publicConfig = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../config/public-auth.json'), 'utf8'));
  assert.ok(!publicConfig.serviceRoleKey);
  assert.ok(!publicConfig.secretKey);
  assert.ok(!publicConfig.clientSecret);
});

test('Google Auth Security 10: Auth-core validateGoogleSession handles PKCE exchange, cancellation, and role enforcement', async () => {
  const vm = require('node:vm');
  const fs = require('fs');

  let signedOut = false;
  let codeExchanged = false;
  let urlCleaned = false;

  const mockClient = {
    auth: {
      exchangeCodeForSession: async (code) => {
        codeExchanged = code;
        return { data: { session: { access_token: 'pkce-access', refresh_token: 'pkce-refresh' } }, error: null };
      },
      getSession: async () => ({
        data: { session: { access_token: 'mock-access', refresh_token: 'mock-refresh' } }
      }),
      signOut: async () => {
        signedOut = true;
        return {};
      }
    }
  };

  // Test Case A: User cancels Google sign-in
  {
    const storage = new Map();
    const context = {
      localStorage: { removeItem: k => storage.delete(k), setItem: (k, v) => storage.set(k, v) },
      fetch: async () => new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 }),
      URLSearchParams,
      Response,
      AbortSignal,
      location: { origin: 'https://www.vfinfit.com' },
      window: {
        location: {
          search: '?error=access_denied&error_description=User+denied+access',
          hash: '',
          pathname: '/'
        },
        history: {
          replaceState: (state, title, url) => { urlCleaned = url; }
        }
      }
    };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync('js/auth-core.js', 'utf8'), context);
    const api = context.createFinFitAuth(() => mockClient);
    const result = await api.validateGoogleSession();
    assert.equal(result.cancelled, true);
    assert.equal(result.success, false);
    assert.equal(urlCleaned, '/?login=client');
  }

  // Test Case B: PKCE code exchange and URL sanitization
  {
    codeExchanged = false;
    urlCleaned = false;
    const storage = new Map();
    const context = {
      localStorage: { removeItem: k => storage.delete(k), setItem: (k, v) => storage.set(k, v) },
      fetch: async (url) => {
        if (url.includes('/api/auth/me')) {
          return new Response(JSON.stringify({
            authenticated: true,
            user: { id: 'u1', role: 'CUSTOMER' },
            customer: { id: 'c1', userId: 'u1' }
          }));
        }
        return new Response(JSON.stringify({ success: true }));
      },
      URLSearchParams,
      Response,
      AbortSignal,
      location: { origin: 'https://www.vfinfit.com' },
      window: {
        location: {
          search: '?auth=google&code=valid-pkce-authorization-code',
          hash: '',
          pathname: '/'
        },
        history: {
          replaceState: (state, title, url) => { urlCleaned = url; }
        }
      }
    };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync('js/auth-core.js', 'utf8'), context);
    const api = context.createFinFitAuth(() => mockClient);
    const result = await api.validateGoogleSession();
    assert.equal(result.success, true);
    assert.equal(result.role, 'CUSTOMER');
    assert.equal(result.eligible, true);
    assert.equal(codeExchanged, 'valid-pkce-authorization-code');
    assert.equal(urlCleaned, '/?login=client');
  }

  // Test Case C: Unlinked / non-existent client account
  {
    signedOut = false;
    const storage = new Map();
    const context = {
      localStorage: { removeItem: k => storage.delete(k), setItem: (k, v) => storage.set(k, v) },
      fetch: async (url) => {
        if (url.includes('/api/auth/me')) {
          return new Response(JSON.stringify({
            error: 'No existing vFINFIT client account was found for this Google email address. Please create a client account first or sign in using your registered credentials.'
          }), { status: 403 });
        }
        if (url.includes('/api/auth/logout')) return new Response(JSON.stringify({ success: true }));
        return new Response(JSON.stringify({ error: 'fail' }), { status: 403 });
      },
      URLSearchParams,
      Response,
      AbortSignal,
      location: { origin: 'https://www.vfinfit.com' },
      window: {
        location: { search: '?auth=google', hash: '', pathname: '/' },
        history: { replaceState: () => {} }
      }
    };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync('js/auth-core.js', 'utf8'), context);
    const api = context.createFinFitAuth(() => mockClient);
    const result = await api.validateGoogleSession();
    assert.equal(result.success, false);
    assert.equal(result.eligible, false);
    assert.equal(result.notFound, true);
    assert.match(result.error, /No existing vFINFIT client account was found/i);
    assert.equal(signedOut, true);
  }

  // Test Case D: Non-customer role (Admin/Agent) rejected
  {
    signedOut = false;
    const storage = new Map();
    const context = {
      localStorage: { removeItem: k => storage.delete(k), setItem: (k, v) => storage.set(k, v) },
      fetch: async (url) => {
        if (url.includes('/api/auth/me')) {
          return new Response(JSON.stringify({
            authenticated: true,
            user: { id: 'admin-1', role: 'ADMIN' },
            customer: null
          }));
        }
        if (url.includes('/api/auth/logout')) return new Response(JSON.stringify({ success: true }));
        return new Response(JSON.stringify({ success: true }));
      },
      URLSearchParams,
      Response,
      AbortSignal,
      location: { origin: 'https://www.vfinfit.com' },
      window: {
        location: { search: '?auth=google', hash: '', pathname: '/' },
        history: { replaceState: () => {} }
      }
    };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync('js/auth-core.js', 'utf8'), context);
    const api = context.createFinFitAuth(() => mockClient);
    const result = await api.validateGoogleSession();
    assert.equal(result.success, false);
    assert.equal(result.eligible, false);
    assert.equal(result.notCustomer, true);
    assert.match(result.error, /only for client accounts/i);
    assert.equal(signedOut, true);
  }
});
