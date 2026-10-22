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

test('9. Password Policy Boundaries: Strict 8-128 chars enforcement on server', async t => {
  const { post } = await createServerHarness(t);
  const authHeader = { Authorization: 'Bearer valid-test-access-token' };

  // 7 chars: must be rejected
  const res7 = await post('password', { password: 'Pass12!' }, authHeader);
  assert.equal(res7.status, 400);

  // Exactly 8 chars: accepted
  const res8 = await post('password', { password: 'Pass123!' }, authHeader);
  assert.equal(res8.status, 200);

  // Exactly 128 chars: accepted
  const pass128 = 'A'.repeat(127) + '!';
  const res128 = await post('password', { password: pass128 }, authHeader);
  assert.equal(res128.status, 200);

  // 129 chars: must be rejected
  const pass129 = 'A'.repeat(128) + '!';
  const res129 = await post('password', { password: pass129 }, authHeader);
  assert.equal(res129.status, 400);

  // Unicode and special symbols: accepted
  const resUnicode = await post('password', { password: 'P@$$wørd_Secure_123!✓' }, authHeader);
  assert.equal(resUnicode.status, 200);
});

test('10. Server-Authoritative Identity: Server ignores forged client user IDs and derives identity strictly from token', async t => {
  const { post, calls } = await createServerHarness(t, { user: { id: 'legit-user-id', role: 'CUSTOMER' }, customer: { id: 'c1', userId: 'legit-user-id' } });
  
  // Attacker attempts to forge target userId in request body
  const res = await post('password', {
    password: 'AttackerNewPassword123!',
    userId: 'victim-user-id',
    id: 'victim-user-id'
  }, {
    Authorization: 'Bearer valid-test-access-token'
  });

  assert.equal(res.status, 200);
  const userPut = calls.find(([path, opts]) => path === '/auth/v1/user' && opts.method === 'PUT');
  assert.ok(userPut, 'Server must process update for token identity');
  // Verified that the server did not call any victim user id endpoint
  const victimCall = calls.find(([path]) => String(path).includes('victim-user-id'));
  assert.equal(victimCall, undefined, 'Server must never target a client-supplied user ID');
});

test('11. Secret Exposure Protection: Frontend files and public anon client do NOT contain service-role secret keys', async t => {
  const fs = require('fs');
  const path = require('path');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return;

  const filesToCheck = [
    'website/src/services/supabaseAuth.js',
    'website/src/new-site/ClientAccess.jsx',
    'website/src/new-site/NewWebsite.jsx',
    'js/auth-core.js',
    'dashboard/js/auth-core.js',
    'website/public/js/auth-core.js'
  ];

  for (const relPath of filesToCheck) {
    const fullPath = path.resolve(__dirname, '..', relPath);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(!content.includes(serviceKey), `${relPath} must not contain service-role key`);
      assert.ok(!content.includes('service_role'), `${relPath} must not contain service_role token`);
      assert.ok(!content.includes('sb_secret_'), `${relPath} must not contain sb_secret_ prefix`);
    }
  }
});

