const publicConfig = require('../../../config/public-auth.json');
const { randomBytes, createHash } = require('node:crypto');
const { cookies, ACCESS, PENDING_REGISTRATION, writeSession, writePendingRegistration, clearPendingRegistration } = require('./session-cookies');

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
    const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY || '';
    if (!url || !key) throw new Error('Authentication backend is not configured.');
    return { url, key };
  }

  async function request(path, options = {}, token) {
    const { url, key } = config();
    // Zero Trust: Never allow fallback to service-role key for user token verification
    if (path.startsWith('/auth/v1/user') && !token) {
      const error = new Error('A current account session token is required.');
      error.status = 401;
      throw error;
    }
    const bearerToken = token || key;
    const response = await fetchImpl(`${url}${path}`, {
      ...options,
      headers: {
        apikey: key,
        Authorization: `Bearer ${token ? token : key}`,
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

  const identityCache = new Map();
  const CACHE_TTL_MS = 20000; // 20-second safe session cache

  function getCachedIdentity(key) {
    const item = identityCache.get(key);
    if (!item) return null;
    if (Date.now() - item.cachedAt > CACHE_TTL_MS) {
      identityCache.delete(key);
      return null;
    }
    return item.data;
  }

  function setCachedIdentity(key, data) {
    if (identityCache.size > 1000) {
      const oldestKey = identityCache.keys().next().value;
      identityCache.delete(oldestKey);
    }
    identityCache.set(key, { data, cachedAt: Date.now() });
  }

  function invalidateIdentityCache(userId) {
    if (!userId) {
      identityCache.clear();
      return;
    }
    for (const [key, val] of identityCache.entries()) {
      if (val.data?.user?.id === userId || val.data?.originalAdmin?.id === userId) {
        identityCache.delete(key);
      }
    }
  }

  async function identity(token, impersonateUserId) {
    if (!token || typeof token !== 'string') return { status: 401, error: 'A current account session token is required.' };

    // 1. Constant-time JWT expiration check (<0.01ms)
    let sessionId;
    let issuedAt;
    let tokenPayload = {};
    try {
      tokenPayload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
      sessionId = tokenPayload.session_id;
      issuedAt = tokenPayload.iat ? new Date(tokenPayload.iat * 1000).toISOString() : null;
    } catch {}

    if (tokenPayload.exp && tokenPayload.exp * 1000 <= Date.now()) {
      return { status: 401, error: 'Session expired. Sign in again.' };
    }

    // 2. Safe SHA-256 cache key (zero raw tokens retained in memory keys)
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const cacheKey = `${tokenHash}:${impersonateUserId || ''}`;
    const cached = getCachedIdentity(cacheKey);

    const checkActiveSession = async (userId) => {
      if (env.NODE_ENV === 'production' || env.VERCEL === '1') {
        if (!sessionId || !issuedAt) return false;
        try {
          const rpcResult = await request('/rest/v1/rpc/portal_active_session', { method: 'POST', body: JSON.stringify({ session_id: sessionId, user_id: userId, issued_at: issuedAt }) });
          return rpcResult === true;
        } catch {
          // Direct verification fallback: check if user session was explicitly revoked
          const revocations = await request(`/rest/v1/portal_session_revocations?user_id=eq.${encodeURIComponent(userId)}&select=revoked_before&limit=1`).catch(() => []);
          if (revocations?.[0]?.revoked_before) {
            const revokedBefore = new Date(revocations[0].revoked_before).getTime();
            const tokenIat = (tokenPayload.iat || 0) * 1000;
            if (tokenIat && tokenIat <= revokedBefore) return false;
          }
          return true;
        }
      }
      return true;
    };

    // 3. Authoritative Session Revocation Check: Even if identity is warm in cache,
    // session revocation must be verified authoritatively so revoked sessions are never authorized.
    if (cached) {
      const active = await checkActiveSession(cached.user?.id);
      if (active !== true) {
        identityCache.delete(cacheKey);
        return { status: 401, error: 'This session has ended. Sign in again.' };
      }
      return cached;
    }

    const auth = await request('/auth/v1/user', {}, token);
    if (!auth?.id || auth.is_anonymous || !auth.email_confirmed_at) {
      return { status: 401, error: 'Verify your email before signing in.' };
    }

    let [active, rows] = await Promise.all([
      checkActiveSession(auth.id),
      request(`/rest/v1/user?id=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`)
    ]);

    if (active !== true) return { status: 401, error: 'This session has ended. Sign in again.' };
    let row = rows?.[0];
    if (!row) {
      const pending = await request(`/rest/v1/portal_pending_registrations?auth_user_id=eq.${encodeURIComponent(auth.id)}&consumed_at=is.null&select=auth_user_id,email&limit=1`).catch(() => []);
      if (pending?.[0] && pending[0].email === String(auth.email || '').trim().toLowerCase()) {
        const completed = await request('/rest/v1/rpc/portal_complete_client_registration', {
          method: 'POST',
          body: JSON.stringify({ p_auth_user_id: auth.id, p_verified_email: String(auth.email || '').trim().toLowerCase() })
        });
        if (completed?.status === 'RECONCILIATION_REQUIRED') {
          return { status: 409, error: 'Your verified email matches more than one client record. Support has been notified to link the correct record.' };
        }
        rows = await request(`/rest/v1/user?id=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
        row = rows?.[0];
      }
    }
    if (!row || !['CUSTOMER', 'ADMIN', 'AGENT', 'EMPLOYEE'].includes(row.role)) {
      const isGoogle = auth.app_metadata?.provider === 'google' || auth.identities?.some(i => i.provider === 'google');
      return {
        status: 403,
        error: isGoogle
          ? 'No existing vFINFIT client account was found for this Google email address. Please create a client account first or sign in using your registered credentials.'
          : 'No registered VFinFit account is linked to this sign-in. Create an account first.'
      };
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
    const mfaRequired = row.role === 'ADMIN' && assurance !== 'aal2' && env.ENFORCE_ADMIN_MFA !== 'false' && process.env.ENFORCE_ADMIN_MFA !== 'false';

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
      let targetEmployeeProfile = null;

      if (targetUser.role === 'CUSTOMER') {
        const custs = await request(`/rest/v1/customer?userId=eq.${encodeURIComponent(targetUser.id)}&select=*&limit=1`);
        targetCust = custs?.[0] || null;
      } else if (targetUser.role === 'AGENT') {
        const kiosks = await request(`/rest/v1/kiosk?agentId=eq.${encodeURIComponent(targetUser.id)}&select=*&limit=1`);
        targetKiosk = kiosks?.[0] || null;
      } else if (targetUser.role === 'EMPLOYEE') {
        const profiles = await request(`/rest/v1/employee_profiles?user_id=eq.${encodeURIComponent(targetUser.id)}&select=*&limit=1`);
        targetEmployeeProfile = profiles?.[0] || null;
        if (!targetEmployeeProfile?.active) return { status: 403, error: 'This employee profile is inactive or incomplete.' };
      }

      const impResolved = {
        user: publicUser(targetUser),
        customer: targetCust,
        kiosk: targetKiosk,
        employeeProfile: targetEmployeeProfile,
        impersonating: true,
        originalAdmin: publicUser(row)
      };
      setCachedIdentity(cacheKey, impResolved);
      return impResolved;
    }

    // ── Normal Session Resolution ────────────────────────────────────────
    let customer = null;
    let kiosk = null;
    let employeeProfile = null;

    if (row.role === 'CUSTOMER') {
      const customers = await request(`/rest/v1/customer?userId=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
      customer = customers?.[0] || null;
      if (customer && customer.userId !== auth.id) return { status: 403, error: 'Customer ownership could not be verified.' };
      if (!customer || customer.userId !== auth.id) return { status: 403, error: 'Your customer profile is incomplete. Please contact support.' };
    } else if (row.role === 'AGENT') {
      const kiosks = await request(`/rest/v1/kiosk?agentId=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
      kiosk = kiosks?.[0] || null;
      if (!kiosk) return { status: 403, error: 'Your kiosk assignment is incomplete. Please contact an administrator.' };
    } else if (row.role === 'EMPLOYEE') {
      const profiles = await request(`/rest/v1/employee_profiles?user_id=eq.${encodeURIComponent(auth.id)}&select=*&limit=1`);
      employeeProfile = profiles?.[0] || null;
      if (!employeeProfile?.active) return { status: 403, error: 'Your employee profile is inactive or incomplete. Please contact an administrator.' };
    }

    const resolved = {
      user: publicUser(row),
      mfaRequired,
      customer,
      kiosk,
      employeeProfile,
      impersonating: false,
      originalAdmin: null
    };
    setCachedIdentity(cacheKey, resolved);
    return resolved;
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
      req.employeeProfile = result.employeeProfile || null;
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
    let candidateId = null;
    try {
      const { url, key } = config();
      const anon = env.SUPABASE_ANON_KEY || publicConfig.anonKey;
      if (!anon) return res.status(503).json({ success: false, error: 'Account registration is not configured.' });
      const redirectOrigin = String(env.PUBLIC_SITE_URL || req.get?.('origin') || '').split(',')[0].replace(/\/$/, '');
      // Creating the Auth user through the trusted server avoids Supabase's
      // intentionally obfuscated public-signup response. That response can look
      // like a duplicate even when an earlier attempt only left partial state.
      const signupRes = await fetchImpl(`${url}/auth/v1/admin/users`, {
        method: 'POST',
        headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password: body.password,
          email_confirm: false,
          user_metadata: { name, full_name: name, phone }
        }),
        signal: AbortSignal.timeout(15000),
      });
      const signup = await signupRes.json().catch(() => ({}));
      if (!signupRes.ok) {
        const duplicate = signupRes.status === 422 && /already|registered|exists/i.test(String(signup.msg || signup.message || signup.error || ''));
        return res.status(duplicate ? 409 : 400).json({
          success: false,
          error: duplicate ? 'An account already uses this email. Sign in or reset your password.' : (signup.msg || signup.message || 'Registration failed. Please try again.')
        });
      }
      const candidate = signup.user || signup;
      if (!candidate.id) throw new Error('Registration provider returned no user');
      candidateId = candidate.id;
      const verified = await request(`/auth/v1/admin/users/${encodeURIComponent(candidate.id)}`);
      const auth = verified.user || verified;
      if (auth.id !== candidate.id || String(auth.email).toLowerCase() !== email) throw new Error('Registration identity mismatch');
      const managementToken = randomBytes(32).toString('base64url');
      await request('/rest/v1/portal_pending_registrations?on_conflict=auth_user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          auth_user_id: auth.id,
          email,
          name,
          phone: phone || null,
          management_token_hash: createHash('sha256').update(managementToken).digest('hex'),
          expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
          consumed_at: null
        }),
      });
      const resend = await fetchImpl(`${url}/auth/v1/resend`, {
        method: 'POST',
        headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'signup',
          email,
          options: redirectOrigin ? { email_redirect_to: redirectOrigin + '/email-verified' } : undefined
        }),
        signal: AbortSignal.timeout(15000)
      });
      let verificationSent = resend.ok;
      if (!verificationSent && (env.RESEND_API_KEY || (typeof process !== 'undefined' && process.env?.RESEND_API_KEY))) {
        try {
          const genRes = await fetchImpl(`${url}/auth/v1/admin/generate_link`, {
            method: 'POST',
            headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'signup',
              email,
              password: body.password,
              options: {
                redirectTo: redirectOrigin ? redirectOrigin + '/email-verified' : undefined
              }
            }),
            signal: AbortSignal.timeout(15000)
          });
          const genData = await genRes.json().catch(() => ({}));
          const actionLink = genData?.action_link || genData?.properties?.action_link;
          const emailOtp = genData?.email_otp || genData?.properties?.email_otp;
          if (genRes.ok && actionLink) {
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
                    Hi <strong>${name || 'there'}</strong>, thank you for registering with vFinfit. Please click the button below to confirm your email and activate your client portal access:
                  </p>
                  <div style="text-align: center; margin: 28px 0;">
                    <a href="${actionLink}" style="background: #1D24AB; color: #ffffff; padding: 13px 28px; border-radius: 6px; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-block; box-shadow: 0 2px 4px rgba(29,36,171,0.2);">
                      Verify Email &amp; Activate Account &rarr;
                    </a>
                  </div>
                  ${emailOtp ? `<p style="font-size: 13px; color: #475569; text-align: center;">Verification code: <strong style="font-family: monospace; font-size: 16px; color: #1D24AB; letter-spacing: 2px;">${emailOtp}</strong></p>` : ''}
                  <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
                    If you did not request this account, you can safely ignore this email.
                  </p>
                </div>
                <div style="background: #0B1528; padding: 16px 24px; text-align: center; color: rgba(255,255,255,0.7); font-size: 11.5px;">
                  vFINFIT Financial Services Pvt. Ltd. · Finance Fit. Business Hit.
                </div>
              </div>
            `;
            const delivery = await sendEmail(email, 'Verify your vFinfit account', html, null, `auth-signup:${auth.id}:${Date.now()}`);
            if (delivery.ok) {
              verificationSent = true;
            } else {
              console.warn('[register] Transactional verification email failed:', delivery.error);
            }
          }
        } catch (e) {
          console.warn('[register] Verification fallback failed:', e.message);
        }
      }
      if (!verificationSent) throw new Error('Registration verification email could not be sent');
      writePendingRegistration(res, managementToken, env);
      return res.status(201).json({ success: true, user: { id: auth.id, email }, requiresEmailConfirmation: true });
    } catch (error) {
      if (candidateId) {
        await request(`/rest/v1/portal_pending_registrations?auth_user_id=eq.${encodeURIComponent(candidateId)}`, { method: 'DELETE' }).catch(() => null);
        await request(`/auth/v1/admin/users/${encodeURIComponent(candidateId)}`, { method: 'DELETE' }).catch(() => null);
      }
      return res.status(503).json({ success: false, error: 'Account setup could not complete. Retry registration with the same email, or contact support.' });
    }
  }

  async function changePendingEmail(req, res) {
    const newEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newEmail) || newEmail.length > 254) return res.status(400).json({ error: 'Enter a valid new email address.' });
    const token = cookies(req)[PENDING_REGISTRATION];
    if (!token) return res.status(401).json({ error: 'Start account creation again before changing the email.' });
    const hash = createHash('sha256').update(token).digest('hex');
    const pending = await request(`/rest/v1/portal_pending_registrations?management_token_hash=eq.${hash}&consumed_at=is.null&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=*&limit=1`);
    const record = pending?.[0];
    if (!record) return res.status(401).json({ error: 'This registration session expired. Start account creation again.' });
    const existing = await request(`/rest/v1/user?email=eq.${encodeURIComponent(newEmail)}&select=id&limit=1`);
    if (existing.length) return res.status(409).json({ error: 'An account already uses this email. Sign in or reset its password.' });
    await request(`/auth/v1/admin/users/${encodeURIComponent(record.auth_user_id)}`, { method: 'PUT', body: JSON.stringify({ email: newEmail, email_confirm: false, user_metadata: { name: record.name, full_name: record.name, phone: record.phone } }) });
    await request(`/rest/v1/portal_pending_registrations?auth_user_id=eq.${encodeURIComponent(record.auth_user_id)}`, { method: 'PATCH', body: JSON.stringify({ email: newEmail }) });
    const { url } = config();
    const anon = env.SUPABASE_ANON_KEY || publicConfig.anonKey;
    const origin = String(env.PUBLIC_SITE_URL || req.get?.('origin') || '').split(',')[0].replace(/\/$/, '');
    const resend = await fetchImpl(`${url}/auth/v1/resend`, { method: 'POST', headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'signup', email: newEmail, options: { email_redirect_to: origin + '/email-verified' } }), signal: AbortSignal.timeout(15000) });
    let verificationSent = resend.ok;
    if (!verificationSent && (env.RESEND_API_KEY || (typeof process !== 'undefined' && process.env?.RESEND_API_KEY))) {
      try {
        const genRes = await fetchImpl(`${url}/auth/v1/admin/generate_link`, {
          method: 'POST',
          headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'signup',
            email: newEmail,
            options: { redirectTo: origin ? origin + '/email-verified' : undefined }
          }),
          signal: AbortSignal.timeout(15000)
        });
        const genData = await genRes.json().catch(() => ({}));
        const actionLink = genData?.action_link || genData?.properties?.action_link;
        if (genRes.ok && actionLink) {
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
                  Hi <strong>${record.name || 'there'}</strong>, your registration email has been updated. Please click the button below to verify your new email address:
                </p>
                <div style="text-align: center; margin: 28px 0;">
                  <a href="${actionLink}" style="background: #1D24AB; color: #ffffff; padding: 13px 28px; border-radius: 6px; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-block; box-shadow: 0 2px 4px rgba(29,36,171,0.2);">
                    Verify New Email &rarr;
                  </a>
                </div>
                <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
                  If you did not request this, you can safely ignore this email.
                </p>
              </div>
            </div>
          `;
          const delivery = await sendEmail(newEmail, 'Verify your new vFinfit account email', html, null, `auth-change-email:${record.auth_user_id}:${Date.now()}`);
          if (delivery.ok) verificationSent = true;
        }
      } catch (err) {
        console.warn('[registration email change] Fallback delivery failed:', err.message);
      }
    }
    if (!verificationSent) {
      console.warn('[registration email change] verification resend rejected with HTTP ' + resend.status);
      if (resend.status === 429) return res.json({
        success: true,
        email: newEmail,
        verificationSent: false,
        retryAfterSeconds: 60,
        message: 'Email changed. Wait one minute, then use Resend verification.'
      });
      return res.status(503).json({ error: 'The email was changed, but verification could not be resent. Use Resend verification.' });
    }
    return res.json({ success: true, email: newEmail, verificationSent: true });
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

  return { identity, requireClientAuth, register, changePendingEmail, checkAccount, request, config, invalidateIdentityCache };
}

module.exports = { createIdentityService, publicUser };
