const { ACCESS, REFRESH, cookies, writeSession, clearSession, browserOrigin } = require('./session-cookies');
const { distributedAllowed, checkLoginRateLimit } = require('./auth-rate-limit');

function installWebAuth(app, { identityService, env = process.env, clientFactory, adminClientFactory }) {
  const { createClient } = require('@supabase/supabase-js');
  const { sendEmail } = require('./email');
  const publicConfig = require('../../../config/public-auth.json');
  const client = clientFactory || (() => createClient(env.SUPABASE_URL || publicConfig.url, env.SUPABASE_ANON_KEY || publicConfig.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  }));
  const adminClient = adminClientFactory || (() => createClient(env.SUPABASE_URL || publicConfig.url, env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  }));
  const email = value => String(value || '').trim().toLowerCase();
  const redirectOrigin = req => {
    const origin = req.get('origin');
    if (origin && browserOrigin(req, env)) return origin.replace(/\/$/, '');
    return String(env.PUBLIC_SITE_URL || 'https://www.vfinfit.com').split(',')[0].replace(/\/$/, '');
  };
  const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
  function serviceError(res, error) {
    if (!error) return false;
    if (error.status === 429) {
      res.status(429).json({ error: 'Too many attempts. Please wait before trying again.' });
      return true;
    }
    if (error.status === 0 || error.status >= 500 || error.name === 'AuthRetryableFetchError') {
      res.status(503).json({ error: 'Sign-in is temporarily unavailable. Please try again shortly.' });
      return true;
    }
    return false;
  }
  async function flushNotifications() {
    if (env.NOTIFICATIONS_DRY_RUN === 'true' || process.env.NOTIFICATIONS_DRY_RUN === 'true' || process.env.RECOVERY_PREVIEW_READ_ONLY === 'true') return;
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return;
    try {
      const worker = require('../../../api/notification-jobs');
      if (worker?.dispatch) await worker.dispatch();
    } catch (error) {
      console.warn('[web-auth] notification dispatch failed:', error.message);
    }
  }
  const route = fn => async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    if (!browserOrigin(req, env)) return res.status(403).json({ error: 'Request origin is not allowed.' });
    try {
      await fn(req, res);
    } catch (err) {
      console.error('[web-auth error]', err);
      const status = err.status && err.status >= 400 && err.status < 500 ? err.status : 503;
      res.status(status).json({ error: (status < 500 && err.message) || 'Authentication is temporarily unavailable. Please retry.' });
    }
  };
  async function complete(res, session) {
    if (!session) return res.status(401).json({ error: 'The code or credentials are invalid or expired.' });
    const identity = await identityService.identity(session.access_token);
    if (identity.error) return res.status(identity.status || 403).json({ error: identity.error });
    await flushNotifications();
    writeSession(res, session, env);
    const role = identity.user?.role;
    res.json({
      success: true,
      ...identity,
      role,
      targetWorkspace: { CUSTOMER: '/client', AGENT: '/kiosk', EMPLOYEE: '/employee', ADMIN: '/admin' }[role]
    });
  }
  app.post('/api/auth/login', route(async (req, res) => {
    const allowed = await checkLoginRateLimit(req, { limit: 5, windowMs: 60000 });
    if (!allowed) return res.status(429).json({ error: 'Too many login attempts. Please wait a minute before retrying.' });
    if (!validEmail(email(req.body?.email)) || typeof req.body?.password !== 'string' || req.body.password.length > 128) return res.status(400).json({ error: 'Enter a valid email and password.' });
    const { data, error } = await client().auth.signInWithPassword({ email: email(req.body.email), password: req.body.password });
    if (serviceError(res, error)) return;
    if (error) return res.status(401).json({ error: 'Email or password is incorrect.' });
    await complete(res, data.session);
  }));
  app.post('/api/auth/otp', route(async (req, res) => {
    const address = email(req.body?.email);
    if (!validEmail(address)) return res.status(400).json({ error: 'Enter a valid email.' });
    const { error } = await client().auth.signInWithOtp({ email: address, options: { shouldCreateUser: false } });
    if (serviceError(res, error)) return;
    res.json({ success: true, message: 'If this account is eligible, a sign-in code will arrive by email.' });
  }));
  app.post('/api/auth/verify-otp', route(async (req, res) => {
    if (!validEmail(email(req.body?.email)) || !/^\d{6,10}$/.test(String(req.body?.token || ''))) return res.status(400).json({ error: 'Enter your email and the code from your email.' });
    const { data, error } = await client().auth.verifyOtp({ email: email(req.body.email), token: String(req.body.token), type: 'email' });
    if (serviceError(res, error)) return;
    if (error) return res.status(401).json({ error: 'This code is invalid or expired. Request a new code.' });
    await complete(res, data.session);
  }));
  app.post('/api/auth/recover', route(async (req, res) => {
    const address = email(req.body?.email);
    if (!validEmail(address)) return res.status(400).json({ error: 'Enter a valid email.' });
    try {
      const { data, error } = await adminClient().auth.admin.generateLink({ type: 'recovery', email: address, options: { redirectTo: redirectOrigin(req) + '/reset-password' } });
      const link = data?.properties?.action_link;
      if (!error && link) {
        const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:28px"><h2 style="color:#1D24AB">Reset your VFinFit password</h2><p>Use this secure, single-use link to choose a new password.</p><p><a href="${link}" style="display:inline-block;background:#1D24AB;color:white;padding:12px 20px;border-radius:6px;text-decoration:none">Reset password</a></p><p style="color:#64748b;font-size:12px">If you did not request this, you can ignore this email.</p></div>`;
        const delivery = await sendEmail(address, 'Reset your VFinFit password', html, null, `auth-recovery:${data.user?.id || address}:${Date.now()}`);
        if (!delivery.ok) console.error('[web-auth recovery] Email delivery failed:', delivery.error);
      }
    } catch (error) {
      console.error('[web-auth recovery] Link generation failed:', error.message);
    }
    res.json({ success: true, message: 'If an account exists, recovery instructions will arrive by email.' });
  }));
  app.post('/api/auth/resend', route(async (req, res) => {
    const address = email(req.body?.email);
    if (!validEmail(address)) return res.status(400).json({ error: 'Enter a valid email.' });
    const { error } = await client().auth.resend({ type: 'signup', email: address, options: { emailRedirectTo: redirectOrigin(req) + '/email-verified' } });
    if (error && (error.status === 429 || error.status >= 500)) {
      try {
        const { data: linkData, error: linkErr } = await adminClient().auth.admin.generateLink({
          type: 'signup',
          email: address,
          options: { redirectTo: redirectOrigin(req) + '/email-verified' }
        });
        const link = linkData?.properties?.action_link;
        if (!linkErr && link) {
          const { sendEmail } = require('./email');
          const html = `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 24px auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
              <div style="background: #1D24AB; padding: 24px 24px; text-align: left;">
                <h2 style="margin: 0; color: #ffffff; font-size: 20px;">vFINFIT Financial Services</h2>
                <p style="margin: 6px 0 0 0; color: #ffffff; font-size: 13px; opacity: 0.9;">Authorised Tax &amp; GST Compliance Partner</p>
              </div>
              <div style="padding: 32px 24px; color: #1e293b;">
                <h1 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 700; color: #0f172a;">Verify Your Account Email</h1>
                <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #334155;">
                  Please click the button below to confirm your email address and activate your vFinfit client portal access:
                </p>
                <div style="text-align: center; margin: 28px 0;">
                  <a href="${link}" style="background: #1D24AB; color: #ffffff; padding: 13px 28px; border-radius: 6px; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-block; box-shadow: 0 2px 4px rgba(29,36,171,0.2);">
                    Verify Email &amp; Activate Account &rarr;
                  </a>
                </div>
                <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
                  If you did not request this, you can safely ignore this email.
                </p>
              </div>
            </div>
          `;
          const delivery = await sendEmail(address, 'Verify your vFinfit account', html, null, `auth-resend:${address}:${Date.now()}`);
          if (delivery.ok) return res.json({ success: true });
        }
      } catch (err) {
        console.warn('[web-auth resend] Fallback delivery failed:', err.message);
      }
      return res.status(error.status === 429 ? 429 : 503).json({ error: 'Unable to resend verification right now.' });
    }
    res.json({ success: true });
  }));
  app.post('/api/auth/session', route(async (req, res) => {
    // Exchange an existing SDK callback session for HttpOnly cookies. Verify it first.
    if (typeof req.body?.access_token !== 'string' || typeof req.body?.refresh_token !== 'string') return res.status(400).json({ error: 'Invalid session.' });
    const { data, error } = await client().auth.setSession({ access_token: req.body.access_token, refresh_token: req.body.refresh_token });
    if (error) return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    await complete(res, data.session);
  }));
  app.post('/api/auth/password', route(async (req, res) => {
    const token = cookies(req)[ACCESS] || (/^Bearer\s+(\S+)$/i.exec(req.get('authorization') || '')?.[1]);
    const password = req.body?.password;
    if (!token) return res.status(401).json({ error: 'Open a valid recovery link or sign in first.' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    }

    try {
      const { data, error } = await client().auth.getUser(token);
      if (!error && data?.user?.id) {
        await adminClient().auth.admin.updateUserById(data.user.id, { password });
        clearSession(res, env);
        return res.json({ success: true, requiresLogin: true });
      }
    } catch {}

    const identity = await identityService.identity(token);
    if (identity.error) return res.status(identity.status || 401).json({ error: identity.error });
    await identityService.request('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password }) }, token);
    clearSession(res, env);
    res.json({ success: true, requiresLogin: true });
  }));
  app.post('/api/auth/refresh', route(async (req, res) => {
    const refresh_token = cookies(req)[REFRESH];
    if (!refresh_token) return res.status(401).json({ error: 'Please sign in.' });
    const { data, error } = await client().auth.refreshSession({ refresh_token });
    if (serviceError(res, error)) return;
    if (error) { clearSession(res, env); return res.status(401).json({ error: 'Session expired. Please sign in again.' }); }
    await complete(res, data.session);
  }));
  app.post('/api/auth/logout', route(async (req, res) => {
    const token = cookies(req)[ACCESS] || (/^Bearer\s+(\S+)$/i.exec(req.get('authorization') || '')?.[1]);
    clearSession(res, env);
    if (token) {
      try {
        const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
        if (payload.sub && identityService.invalidateIdentityCache) {
          identityService.invalidateIdentityCache(payload.sub);
        }
      } catch {}
      await identityService.request('/auth/v1/logout?scope=local', { method: 'POST' }, token).catch(() => null);
    }
    res.json({ success: true });
  }));
  app.post('/api/auth/mfa/setup', route(async (req, res) => {
    const token = cookies(req)[ACCESS] || (/^Bearer\s+(\S+)$/i.exec(req.get('authorization') || '')?.[1]);
    if (!token) return res.status(401).json({ error: 'Sign in first.' });
    const identity = await identityService.identity(token);
    if (identity.error || identity.user.role !== 'ADMIN') return res.status(403).json({ error: 'Administrator access required.' });
    const user = await identityService.request('/auth/v1/user', {}, token);
    const reset = req.body?.reset === true;
    if (reset) {
      let assurance = 'aal1';
      try { assurance = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).aal || 'aal1'; } catch {}
      if ((user.factors || []).some(f => f.status === 'verified') && assurance !== 'aal2') return res.status(403).json({ error: 'Verify an existing authenticator before resetting MFA.' });
      for (const f of user.factors || []) {
        await identityService.request(`/auth/v1/admin/users/${encodeURIComponent(user.id)}/factors/${encodeURIComponent(f.id)}`, { method: 'DELETE' }).catch(async () => {
          await identityService.request(`/auth/v1/factors/${encodeURIComponent(f.id)}`, { method: 'DELETE' }, token).catch(() => null);
        });
      }
    } else {
      const factor = user.factors?.find(f => f.factor_type === 'totp' && f.status === 'verified');
      if (factor) return res.json({ factorId: factor.id });
    }
    // Remove unfinished enrollments so retries do not exhaust the factor limit.
    for (const pending of user.factors || []) if (pending.factor_type === 'totp' && pending.status === 'unverified') {
      await identityService.request('/auth/v1/factors/' + encodeURIComponent(pending.id), { method: 'DELETE' }, token).catch(() => null);
    }
    const enrolled = await identityService.request('/auth/v1/factors', { method: 'POST', body: JSON.stringify({ factor_type: 'totp', friendly_name: 'VFinFit admin' }) }, token);
    const rawQr = enrolled.totp?.qr_code;
    const qrCode = rawQr && !rawQr.startsWith('data:') ? `data:image/svg+xml;utf-8,${rawQr}` : rawQr;
    res.json({ factorId: enrolled.id, qrCode, secret: enrolled.totp?.secret });
  }));
  app.post('/api/auth/mfa/verify', route(async (req, res) => {
    const token = cookies(req)[ACCESS] || (/^Bearer\s+(\S+)$/i.exec(req.get('authorization') || '')?.[1]);
    if (!token || !/^[0-9a-f-]{36}$/i.test(req.body?.factorId || '') || !/^\d{6}$/.test(req.body?.code || '')) return res.status(400).json({ error: 'Enter the six-digit authenticator code.' });
    const id = encodeURIComponent(req.body.factorId);
    try {
      const challenge = await identityService.request(`/auth/v1/factors/${id}/challenge`, { method: 'POST', body: '{}' }, token);
      const session = await identityService.request(`/auth/v1/factors/${id}/verify`, { method: 'POST', body: JSON.stringify({ challenge_id: challenge.id, code: req.body.code }) }, token);
      await complete(res, session);
    } catch (error) {
      console.error('[mfa verify error]', error?.data || error?.message || error);
      if (error.status >= 400 && error.status < 500) {
        return res.status(401).json({ error: error.data?.msg || error.data?.message || error.message || 'Invalid or expired authenticator code.' });
      }
      throw error;
    }
  }));
}
module.exports = { installWebAuth };
