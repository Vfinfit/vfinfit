const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { installWebAuth } = require('../ai-agent/server/server/web-auth');
const { createClient } = require('@supabase/supabase-js');

// Load .env if present
try {
  require('dotenv').config();
} catch {}

const env = {
  NODE_ENV: 'production',
  PUBLIC_SITE_URL: 'https://www.vfinfit.com',
  SUPABASE_URL: process.env.SUPABASE_URL || 'https://soxsxeubcnmkmilgkhus.supabase.co',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || 'sb_publishable_whEirQFJ1Zd7okK-B2A1NA_cGmaVSu3',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || 'sb_secret_5ZcCmBjc4HSCbT9zsMmKvA_FN8s5Yyc',
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY || 'sb_secret_5ZcCmBjc4HSCbT9zsMmKvA_FN8s5Yyc',
  TRUSTED_ORIGINS: 'https://www.vfinfit.com,https://vfinfit.com'
};

async function createServerHarness(t, identity = { user: { id: 'u1', role: 'CUSTOMER' }, customer: { id: 'c1', userId: 'u1' } }) {
  const app = express();
  app.use(express.json());
  const calls = [];
  const session = { access_token: 'valid-test-access-token', refresh_token: 'valid-test-refresh-token', expires_in: 3600 };

  installWebAuth(app, {
    env,
    identityService: {
      identity: async (token) => {
        if (!token || token === 'invalid') return { error: 'Invalid token', status: 401 };
        return identity;
      },
      request: async (...args) => {
        calls.push(args);
        return {};
      }
    },
    clientFactory: () => ({
      auth: {
        signInWithPassword: async () => ({ data: { session } }),
      }
    }),
    adminClientFactory: () => ({
      auth: {
        admin: {
          generateLink: async ({ type, email, options }) => {
            calls.push(['generateLink', { type, email, options }]);
            return {
              data: {
                properties: { action_link: `https://auth.test/verify?token=mock&type=${type}&redirect_to=${encodeURIComponent(options.redirectTo)}` },
                user: { id: 'test-user-id', email }
              },
              error: null
            };
          }
        }
      }
    })
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const port = server.address().port;
  const post = (path, body = {}, headers = {}) => fetch(`http://127.0.0.1:${port}/api/auth/${path}`, {
    method: 'POST',
    headers: { origin: env.PUBLIC_SITE_URL, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body)
  });

  return { post, calls };
}

test('1. POST /api/auth/recover accepts valid email and returns generic safe success response', async t => {
  const { post, calls } = await createServerHarness(t);
  const res = await post('recover', { email: 'client@example.com' });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.match(data.message, /recovery instructions will arrive/i);
  // Email existence is never leaked
  assert.equal(data.user, undefined);
  assert.equal(data.exists, undefined);
  assert.ok(calls.some(([name, args]) => name === 'generateLink' && args.email === 'client@example.com'));
});

test('2. POST /api/auth/recover rejects invalid email format with 400', async t => {
  const { post } = await createServerHarness(t);
  const res = await post('recover', { email: 'not-an-email' });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.match(data.error, /valid email/i);
});

test('3. POST /api/auth/password rejects request without recovery session or cookie with 401', async t => {
  const { post } = await createServerHarness(t);
  const res = await post('password', { password: 'ValidNewPassword123!' });
  assert.equal(res.status, 401);
  const data = await res.json();
  assert.match(data.error, /Open a valid recovery link/i);
});

test('4. POST /api/auth/password enforces minimum password length of 8 chars', async t => {
  const { post } = await createServerHarness(t);
  const res = await post('password', { password: 'short' }, {
    Authorization: 'Bearer valid-test-access-token'
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.match(data.error, /between 8 and 128 characters/i);
});

test('5. POST /api/auth/password accepts Authorization: Bearer <recovery_token> and updates user in auth provider', async t => {
  const { post, calls } = await createServerHarness(t);
  const res = await post('password', { password: 'ValidNewPassword123!' }, {
    Authorization: 'Bearer valid-test-access-token'
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.equal(data.requiresLogin, true);

  // Verify that PUT /auth/v1/user was called with the Bearer token
  const userPut = calls.find(([path, opts, token]) => path === '/auth/v1/user' && opts.method === 'PUT' && token === 'valid-test-access-token');
  assert.ok(userPut, 'PUT /auth/v1/user must be invoked with recovery bearer token');
  assert.equal(JSON.parse(userPut[1].body).password, 'ValidNewPassword123!');
});

test('6. POST /api/auth/password also accepts HttpOnly cookie and clears session cookies on completion', async t => {
  const { post, calls } = await createServerHarness(t);
  const res = await post('password', { password: 'AnotherSecurePassword#456' }, {
    cookie: 'vfinfit_access=cookie-access-token'
  });
  assert.equal(res.status, 200);
  const setCookie = res.headers.get('set-cookie');
  assert.ok(setCookie, 'Response must set cookies to clear session');
  assert.match(setCookie, /vfinfit_access=;/);
});

test('7. Real Supabase Auth: Complete recovery lifecycle end-to-end', async t => {
  const admin = createClient(process.env.SUPABASE_URL || env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });

  const testEmail = 'singh.variz31@gmail.com';
  const newPassword = 'VarizSecurePassword' + Math.floor(Math.random() * 899999 + 100000) + '!';

  // Step A: Generate genuine recovery link
  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email: testEmail,
    options: { redirectTo: 'https://www.vfinfit.com/reset-password' }
  });
  assert.equal(linkErr, null, 'Link generation must succeed');
  assert.ok(linkData.properties?.action_link, 'Must generate valid action_link');

  // Step B: Follow action_link to verify token and extract redirect hash
  const verifyRes = await fetch(linkData.properties.action_link, { redirect: 'manual' });
  assert.equal(verifyRes.status, 303, 'Verify endpoint must return HTTP 303 redirect');
  const location = verifyRes.headers.get('location');
  assert.ok(location.includes('#access_token='), 'Redirect must contain access_token hash');
  assert.ok(location.includes('type=recovery'), 'Hash must indicate type=recovery');

  const hash = location.split('#')[1];
  const hashParams = new URLSearchParams(hash);
  const recoveryAccessToken = hashParams.get('access_token');
  const recoveryRefreshToken = hashParams.get('refresh_token');
  assert.ok(recoveryAccessToken && recoveryAccessToken.length > 50, 'Must have valid recovery access token');

  // Step C: Establish recovery session on client SDK
  const client = createClient(process.env.SUPABASE_URL || env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const { data: sessionData, error: sessionErr } = await client.auth.setSession({
    access_token: recoveryAccessToken,
    refresh_token: recoveryRefreshToken
  });
  assert.equal(sessionErr, null, 'Client setSession with recovery tokens must succeed');
  assert.equal(sessionData.user.email, testEmail);

  // Step D: Execute authoritative password update
  const { data: updateData, error: updateErr } = await client.auth.updateUser({ password: newPassword });
  assert.equal(updateErr, null, 'Client updateUser with new password must succeed');
  assert.equal(updateData.user.email, testEmail);

  // Step E: Cleanly sign out recovery session
  await client.auth.signOut({ scope: 'local' });

  // Step F: Authenticate with the newly set password
  const { data: loginData, error: loginErr } = await client.auth.signInWithPassword({
    email: testEmail,
    password: newPassword
  });
  assert.equal(loginErr, null, 'Sign in with newly set password must succeed');
  assert.equal(loginData.user.email, testEmail);

  // Step G: Confirm old/incorrect password is rejected
  const { data: badLoginData, error: badLoginErr } = await client.auth.signInWithPassword({
    email: testEmail,
    password: 'IncorrectOldPassword123!'
  });
  assert.ok(badLoginErr, 'Incorrect password must be rejected');
});

test('8. Replay & Expiration: Already-used recovery link is rejected with otp_expired', async t => {
  const admin = createClient(process.env.SUPABASE_URL || env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });

  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email: 'singh.variz31@gmail.com',
    options: { redirectTo: 'https://www.vfinfit.com/reset-password' }
  });
  assert.equal(linkErr, null);
  const actionLink = linkData.properties.action_link;

  // Use 1: succeeds
  const res1 = await fetch(actionLink, { redirect: 'manual' });
  assert.equal(res1.status, 303);

  // Use 2: expired / already used
  const res2 = await fetch(actionLink, { redirect: 'manual' });
  assert.equal(res2.status, 303);
  const loc2 = res2.headers.get('location');
  assert.ok(loc2.includes('error=access_denied') || loc2.includes('otp_expired'), 'Second use must return access_denied / otp_expired');
});
