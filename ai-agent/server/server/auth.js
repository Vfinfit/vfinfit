const publicConfig = require('../../../config/public-auth.json');
const { randomUUID } = require('node:crypto');
const { cookies, ACCESS, writeSession } = require('./session-cookies');

// Privileged credentials must be supplied by the server environment.
const FALLBACK_URL = 'https://soxsxeubcnmkmilgkhus.supabase.co';

const publicUser = (row) => ({
  id: row.id,
  email: row.email,
  name: row.name,
  phone: row.phone,
  role: row.role,
  status: row.status || 'ACTIVE',
  image: row.image,
  emailVerified: row.emailVerified,
  phoneNumberVerified: row.phoneNumberVerified,
});

function createIdentityService({ fetchImpl = (...args) => fetch(...args), env = process.env } = {}) {
  function config() {
    const url = (env.SUPABASE_URL || publicConfig.url || FALLBACK_URL).replace(/\/+$/, '');
    const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY || '';
    if (!url || !key) throw new Error('Authentication backend is not configured.');
    return { url, key };
  }

  async function request(path, options = {}, token) {
    const { url, key } = config();
    const response = await fetchImpl(`${url}${path}`, {
      ...options,
      headers: {
        apikey: key,
        Authorization: `Bearer ${token || key}`,
        'Content-Type': 'application/json',
        ...options.headers
      },
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(response.status >= 500 ? 'Authentication backend is unavailable.' : (data?.msg || data?.message || 'Account verification failed.'));
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  async function identity(token, impersonateUserId) {
    const auth = await request('/auth/v1/user', {}, token);
    if (!auth?.id || auth.is_anonymous || !auth.email_confirmed_at) {
      return { status: 401, error: 'Verify your email before signing in.' };
    }
    if (env.NODE_ENV === 'production' || env.VERCEL === '1') {
      let sessionId;
      let issuedAt;
      let tokenPayload = {};
      try {
        tokenPayload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
        sessionId = tokenPayload.session_id;
        issuedAt = tokenPayload.iat ? new Date(tokenPayload.iat * 1000).toISOString() : null;
      } catch {}
      if (!sessionId || !issuedAt) return { status: 401, error: 'A current account session is required.' };
      let active = true;
      try {
        const rpcResult = await request('/rest/v1/rpc/portal_active_session', { method: 'POST', body: JSON.stringify({ session_id: sessionId, user_id: auth.id, issued_at: issuedAt }) });
        active = rpcResult === true;
      } catch {
        // Direct verification fallback: check if user session was explicitly revoked
        const revocations = await request(`/rest/v1/portal_session_revocations?user_id=eq.${encodeURIComponent(auth.id)}&select=revoked_before&limit=1`).catch(() => []);
        if (revocations?.[0]?.revoked_before) {
          const revokedBefore = new Date(revocations[0].revoked_before).getTime();
          const tokenIat = (tokenPayload.iat || 0) * 1000;
          if (tokenIat && tokenIat <= revokedBefore) active = false;
        }
      }
      if (active !== true) return { status: 401, error: 'This session has ended. Sign in again.' };
    }

    const rows = await request(`/rest/v1/user?id=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
    let row = rows?.[0];
    if (!row || !['CUSTOMER', 'ADMIN', 'AGENT', 'EMPLOYEE'].includes(row.role)) {
      return { status: 403, error: 'No registered VFinFit account is linked to this sign-in. Create an account first.' };
    }

    // Check account status across Supabase Auth and database
    const isBanned = (auth.banned_until && new Date(auth.banned_until) > new Date()) ||
      auth.app_metadata?.disabled === true ||
      row.status === 'DISABLED' ||
      row.status === 'SUSPENDED' || row.status === 'ARCHIVED';

    if (isBanned) {
      return { status: 403, error: 'Your account has been suspended or disabled. Please contact the administrator.' };
    }
    // Decode assurance only after the Auth server has verified this token.
    let assurance = 'aal1';
    try { assurance = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).aal || 'aal1'; } catch {}
    const mfaRequired = row.role === 'ADMIN' && assurance !== 'aal2';

    // A confirmed auth identity is authoritative for email and verification flags
    const email = (auth.email || '').trim().toLowerCase();
    if (row.email !== email || row.emailVerified !== true || row.phoneNumberVerified !== !!auth.phone_confirmed_at) {
      const change = {
        email,
        emailVerified: true,
        phoneNumberVerified: !!auth.phone_confirmed_at,
        updatedAt: new Date().toISOString()
      };
      await request(`/rest/v1/user?id=eq.${encodeURIComponent(auth.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(change)
      }).catch(() => null);
      row = { ...row, ...change };
    }

    // ── Admin Impersonation Handling ─────────────────────────────────────
    if (impersonateUserId && impersonateUserId !== auth.id) {
      if (mfaRequired) return { status: 403, error: 'Complete administrator MFA before viewing another account.' };
      if (row.role !== 'ADMIN') {
        return { status: 403, error: 'Only administrators are authorized to perform impersonation.' };
      }

      const targetRows = await request(`/rest/v1/user?id=eq.${encodeURIComponent(impersonateUserId)}&select=*&limit=1`);
      const targetUser = targetRows?.[0];
      if (!targetUser) {
        return { status: 404, error: 'Target user for impersonation does not exist.' };
      }
      if (targetUser.status && targetUser.status !== 'ACTIVE') return { status: 403, error: 'This account is not active.' };

      let targetCust = null;
      let targetKiosk = null;

      if (targetUser.role === 'CUSTOMER') {
        const custs = await request(`/rest/v1/customer?userId=eq.${encodeURIComponent(targetUser.id)}&select=*&limit=1`);
        targetCust = custs?.[0] || null;
      } else if (targetUser.role === 'AGENT') {
        const kiosks = await request(`/rest/v1/kiosk?agentId=eq.${encodeURIComponent(targetUser.id)}&select=*&limit=1`);
        targetKiosk = kiosks?.[0] || null;
      }

      return {
        user: publicUser(targetUser),
        customer: targetCust,
        kiosk: targetKiosk,
        impersonating: true,
        originalAdmin: publicUser(row)
      };
    }

    // ── Normal Session Resolution ────────────────────────────────────────
    let customer = null;
    let kiosk = null;

    if (row.role === 'CUSTOMER') {
      const customers = await request(`/rest/v1/customer?userId=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
      customer = customers?.[0] || null;
      if (customer && customer.userId !== auth.id) return { status: 403, error: 'Customer ownership could not be verified.' };
      if (!customer) {
        // Auto-provision customer profile row if missing
        const newCustId = randomUUID();
        const stamp = new Date().toISOString();
        await request('/rest/v1/customer?on_conflict=userId', {
          method: 'POST',
          headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: JSON.stringify({
            id: newCustId,
            userId: auth.id,
            name: row.name,
            email: row.email,
            phone: row.phone || null,
            referralSource: 'SELF',
            updatedAt: stamp
          })
        }).catch(() => null);
        const refetched = await request(`/rest/v1/customer?userId=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
        customer = refetched?.[0] || null;
      }
      if (!customer || customer.userId !== auth.id) return { status: 403, error: 'Your customer profile is incomplete. Please contact support.' };
    } else if (row.role === 'AGENT') {
      const kiosks = await request(`/rest/v1/kiosk?agentId=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
      kiosk = kiosks?.[0] || null;
    }

    return {
      user: publicUser(row),
      mfaRequired,
      customer,
      kiosk,
      impersonating: false,
      originalAdmin: null
    };
  }

  async function requireClientAuth(req, res, next) {
    if (req.authUser) return next();
    const match = /^Bearer\s+(\S+)$/i.exec(req.get('authorization') || '');
    const token = match?.[1] || cookies(req)[ACCESS];
    if (!token) return res.status(401).json({ error: 'Authentication required.' });

    const impersonateUserId = req.get('x-impersonate-user-id') || null;

    try {
      const result = await identity(token, impersonateUserId);
      if (result.error) return res.status(result.status || 401).json({ error: result.error });
      req.mfaRequired = !!result.mfaRequired;
      if (result.mfaRequired && req.path !== '/api/auth/me') return res.status(403).json({ error: 'Administrator MFA is required.', code: 'MFA_REQUIRED' });

      req.authUser = result.user;
      req.client = result.customer;
      req.clientId = result.customer?.id || null;
      req.kiosk = result.kiosk;
      req.kioskId = result.kiosk?.id || null;
      req.isImpersonating = !!result.impersonating;
      req.originalAdmin = result.originalAdmin || null;
      return next();
    } catch (error) {
      const invalid = error.status === 401 || error.status === 403;
      return res.status(invalid ? error.status : 503).json({
        error: invalid ? (error.message || 'Invalid session.') : 'Account verification is temporarily unavailable.'
      });
    }
  }

  async function register(req, res) {
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name || name.length > 120 ||
        typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128 || phone.length > 25) {
      return res.status(400).json({ success: false, error: 'Enter your name, a valid email and a password of at least 8 characters.' });
    }
    try {
      const { url, key } = config();
      const anon = env.SUPABASE_ANON_KEY || publicConfig.anonKey;
      if (!anon) return res.status(503).json({ success: false, error: 'Account registration is not configured.' });
      const redirectOrigin = String(req.get?.('origin') || env.PUBLIC_SITE_URL || '').split(',')[0].replace(/\/$/, '');
      const redirectQuery = redirectOrigin ? `?redirect_to=${encodeURIComponent(redirectOrigin + '/client')}` : '';
      const signupRes = await fetchImpl(`${url}/auth/v1/signup${redirectQuery}`, {
        method: 'POST',
        headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: body.password, data: { name, full_name: name, phone } }),
        signal: AbortSignal.timeout(15000),
      });
      const signup = await signupRes.json();
      if (!signupRes.ok) return res.status(400).json({ success: false, error: signup.msg || signup.message || 'Registration failed. Please try again.' });
      const candidate = signup.user || signup;
      if (!candidate.id || !candidate.identities?.length) {
        return res.status(409).json({ success: false, error: 'An account may already exist. Sign in or reset your password.' });
      }
      const verified = await request(`/auth/v1/admin/users/${encodeURIComponent(candidate.id)}`);
      const auth = verified.user || verified;
      if (auth.id !== candidate.id || String(auth.email).toLowerCase() !== email) throw new Error('Registration identity mismatch');
      const stamp = new Date().toISOString();
      await request('/rest/v1/user?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
        body: JSON.stringify({
          id: auth.id, email, name, phone: phone || null, role: 'CUSTOMER', status: 'ACTIVE',
          emailVerified: !!auth.email_confirmed_at, phoneNumberVerified: !!auth.phone_confirmed_at, updatedAt: stamp
        }),
      });
      const users = await request(`/rest/v1/user?id=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
      if (users?.[0]?.role !== 'CUSTOMER') return res.status(409).json({ success: false, error: 'This email belongs to a staff account. Please use staff sign-in.' });
      await request('/rest/v1/customer?on_conflict=userId', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
        body: JSON.stringify({
          id: randomUUID(), userId: auth.id, name, email, phone: phone || null, referralSource: 'SELF', updatedAt: stamp
        }),
      });
      const session = signup.access_token ? {
        access_token: signup.access_token, refresh_token: signup.refresh_token,
        expires_in: signup.expires_in, expires_at: signup.expires_at, token_type: signup.token_type, user: auth
      } : null;
      if (session && auth.email_confirmed_at) writeSession(res, session, env);
      return res.status(201).json({ success: true, user: { id: auth.id, email }, requiresEmailConfirmation: !session || !auth.email_confirmed_at });
    } catch (error) {
      return res.status(503).json({ success: false, error: 'Account setup could not complete. Retry registration with the same email, or contact support.' });
    }
  }

  async function checkAccount(req, res) {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email.' });
    try {
      const rows = await request(`/rest/v1/user?email=eq.${encodeURIComponent(email)}&select=id&limit=1`);
      return res.json({ exists: !!rows?.length });
    } catch (_) {
      return res.status(503).json({ error: 'Account verification is temporarily unavailable.' });
    }
  }

  return { identity, requireClientAuth, register, checkAccount, request, config };
}

module.exports = { createIdentityService, publicUser };
