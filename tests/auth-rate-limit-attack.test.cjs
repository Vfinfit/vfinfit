const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { installWebAuth } = require('../ai-agent/server/server/web-auth');

test('rate limit attack: 10 rapid incorrect logins trigger 429 after 5 attempts in production', async (t) => {
  const env = {
    NODE_ENV: 'production',
    VERCEL: '1',
    PUBLIC_SITE_URL: 'https://finfit.test',
    CRON_SECRET: 'test_cron_secret_12345678901234567890'
  };

  const app = express();
  app.use(express.json());

  // Track attempts
  let attempts = 0;
  installWebAuth(app, {
    env,
    identityService: { identity: async () => ({}) },
    clientFactory: () => ({
      auth: {
        signInWithPassword: async () => {
          attempts++;
          return { error: { message: 'Invalid credentials' } };
        }
      }
    })
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const port = server.address().port;
  const statuses = [];

  for (let i = 1; i <= 8; i++) {
    const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: {
        origin: env.PUBLIC_SITE_URL,
        'Content-Type': 'application/json',
        'x-forwarded-for': '198.51.100.42'
      },
      body: JSON.stringify({ email: 'attacker@example.test', password: 'wrong-password' })
    });
    statuses.push(res.status);
  }

  console.log('Login attack HTTP response statuses:', statuses);
  // First attempts should be 401 (invalid credentials from mock provider)
  assert.equal(statuses[0], 401);
  assert.equal(statuses[4], 401);
  // Attempts 6+ must trigger 429 Too Many Requests
  assert.equal(statuses[5], 429);
  assert.equal(statuses[6], 429);
});
