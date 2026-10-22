/* Shared by the React website and HTML clients. Backend identity is authoritative. */
(function (root) {
  root.createFinFitAuth = function (getClient) {
    const clear = () => {
      for (const key of ['finfit_auth_session', 'finfit_user', 'finfit_current_user']) {
        localStorage.removeItem(key);
      }
    };
    const fail = error => ({ success: false, error: error?.message || String(error || 'Authentication failed.') });

    function getImpersonateUserId() {
      try {
        return sessionStorage.getItem('finfit_impersonate_user_id') || null;
      } catch (e) {
        return null;
      }
    }

    async function request(path, options = {}) {
      const headers = { ...options.headers };
      const impersonateId = getImpersonateUserId();
      if (impersonateId) {
        headers['x-impersonate-user-id'] = impersonateId;
      }
      const response = await fetch(path, {
        ...options,
        credentials: 'same-origin',
        headers,
        signal: AbortSignal.timeout(15000),
        cache: 'no-store'
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        const err = new Error(data?.error || 'Account verification is unavailable. Please retry.');
        err.status = response.status;
        throw err;
      }
      return data;
    }

    async function getSession() {
      const { data, error } = await getClient().auth.getSession();
      if (error) throw error;
      return data.session;
    }

    async function signOut() {
      clear();
      try { sessionStorage.removeItem('finfit_impersonate_user_id'); } catch (e) {}
      try {
        await request('/api/auth/logout', { method: 'POST' });
        await getClient().auth.signOut({ scope: 'local' });
        return { success: true };
      } catch (error) { return fail(error); }
    }

    async function resolve(session) {
      let me;
      try { me = await request('/api/auth/me'); }
      catch (error) {
        if (error.status !== 401) { clear(); throw error; }
        try { await request('/api/auth/refresh', { method: 'POST' }); }
        catch (refreshError) {
          if (!session?.access_token || !session?.refresh_token) { clear(); throw refreshError; }
          await request('/api/auth/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access_token: session.access_token, refresh_token: session.refresh_token }) });
        }
        me = await request('/api/auth/me');
      }

      if (!me.user?.id) {
        clear();
        throw new Error('Your account setup is incomplete. Please contact support.');
      }
      if (me.user.role === 'CUSTOMER' && (!me.customer || me.customer.userId !== me.user.id)) {
        clear(); throw new Error('Your customer profile could not be verified. Please contact support.');
      }

      const user = {
        ...me.user,
        customer_id: me.customer?.id || null,
        client_id: me.customer?.id || null,
        kiosk_id: me.kiosk?.id || null
      };

      const role = user.role;
      const impersonating = !!me.impersonating;
      const originalAdmin = me.originalAdmin || null;

      const targetWorkspace = { ADMIN: '/admin', AGENT: '/kiosk', EMPLOYEE: '/employee', CUSTOMER: '/client' }[role];

      const sessionPayload = {
        authenticated: true,
        role,
        user,
        customer: me.customer || null,
        kiosk: me.kiosk || null,
        impersonating,
        originalAdmin,
        targetWorkspace
      };

      // Display state may be cached, but credentials and permissions are never read from it.
      localStorage.setItem('finfit_auth_session', JSON.stringify(sessionPayload));
      return {
        success: true,
        user,
        session,
        me,
        mfaRequired: !!me.mfaRequired,
        role,
        impersonating,
        originalAdmin,
        targetWorkspace
      };
    }

    async function guarded(fn) {
      try {
        return await fn();
      } catch (error) {
        return fail(error);
      }
    }

    const api = {
      getClient,
      getSession,
      signOut,
      getAccessToken: async () => null,
      onAuthStateChange: callback => getClient().auth.onAuthStateChange(callback),
      checkAccountEligibility: email => guarded(() => request('/api/auth/check-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(email).trim().toLowerCase() })
      })),
      getAuthHeaders: async () => {
        await resolve(null);
        const headers = { 'Content-Type': 'application/json' };
        const imp = getImpersonateUserId();
        if (imp) headers['x-impersonate-user-id'] = imp;
        return headers;
      },
      getVerifiedIdentity: () => guarded(async () => resolve(await getSession())),
      getCurrentUserProfile: async () => {
        const result = await api.getVerifiedIdentity();
        return result.success ? result.user : null;
      },
      signIn: ({ email, password }) => guarded(async () => {
        clear();
        if (!email || !password) throw new Error('Enter your email and password.');
        await request('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: String(email).trim().toLowerCase(), password }) });
        try {
          return await resolve(null);
        } catch (e) {
          await signOut();
          throw e;
        }
      }),
      signUp: values => guarded(async () => {
        clear();
        const result = await request('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values)
        });
        if (result.session) {
          const { error } = await getClient().auth.setSession(result.session);
          if (error) throw error;
        }
        return result;
      }),
      sendOTP: email => guarded(async () => {
        return request('/api/auth/otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      }),
      verifyOTP: (email, token) => guarded(async () => {
        await request('/api/auth/verify-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, token: token.trim() }) });
        try {
          return await resolve(null);
        } catch (e) {
          await signOut();
          throw e;
        }
      }),
      setupAdminMfa: (options = {}) => guarded(async () => ({
        success: true,
        ...await request('/api/auth/mfa/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(options)
        })
      })),
      verifyAdminMfa: (factorId, code) => guarded(async () => {
        const response = await request('/api/auth/mfa/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ factorId, code: String(code || '').trim() })
        });
        const resolved = await resolve(null).catch(() => null);
        const role = response?.role || response?.user?.role || resolved?.role || resolved?.user?.role || 'ADMIN';
        const targetWorkspace = response?.targetWorkspace || resolved?.targetWorkspace || '/admin';
        return {
          success: true,
          ...response,
          ...(resolved || {}),
          role,
          targetWorkspace,
          mfaRequired: false
        };
      }),
      resetPasswordForEmail: (email, options = {}) => guarded(async () => {
        return request('/api/auth/recover', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      }),
      updatePassword: password => guarded(async () => {
        if (!password || password.length < 8) throw new Error('Password must be at least 8 characters long.');
        if (password.length > 128) throw new Error('Password cannot exceed 128 characters.');

        const client = getClient();
        let session = null;
        try {
          const { data } = await client?.auth?.getSession?.() || {};
          session = data?.session;
        } catch (e) {}

        const headers = { 'Content-Type': 'application/json' };
        if (session?.access_token) {
          headers['Authorization'] = `Bearer ${session.access_token}`;
        }

        // Primary: Authoritative server-side update via /api/auth/password
        let result = null;
        let serverAttempted = false;
        try {
          result = await request('/api/auth/password', {
            method: 'POST',
            headers,
            body: JSON.stringify({ password })
          });
          serverAttempted = true;
        } catch (err) {
          // If server returned a client/policy error (4xx: invalid length, unauthorized, rate limit),
          // treat as definitive authoritative rejection. Never bypass with client SDK fallback.
          if (err.status && err.status >= 400 && err.status < 500) {
            throw err;
          }
          // Server was unreachable (network error or 5xx)
          serverAttempted = false;
        }

        // Authoritative server outcome succeeded: clean local state and return immediately.
        // DO NOT invoke client.auth.updateUser — prevents duplicate calls and race conditions.
        if (result?.success) {
          clear();
          await client?.auth?.signOut?.({ scope: 'local' })?.catch(() => null);
          return { success: true, ...(result || {}) };
        }

        // Fallback: only if server was unreachable and client has an active recovery session
        if (!serverAttempted && client?.auth?.updateUser) {
          const { data, error } = await client.auth.updateUser({ password });
          if (error) {
            throw new Error(error.message || 'Unable to update password. Please request a new reset link.');
          }
          if (data?.user) {
            clear();
            await client.auth.signOut({ scope: 'local' }).catch(() => null);
            return { success: true, requiresLogin: true };
          }
        }

        throw new Error('Unable to update password. Please request a new reset link.');
      }),
      resendVerification: email => guarded(() => request('/api/auth/resend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })),
      changeRegistrationEmail: email => guarded(() => request('/api/auth/change-registration-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })),
      signInWithGoogle: () => guarded(async () => {
        clear();
        const { error } = await getClient().auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: location.origin + '/?auth=google',
            scopes: 'openid email profile',
            queryParams: { prompt: 'select_account' }
          }
        });
        if (error) throw error;
        return { success: true };
      }),
      validateGoogleSession: async () => {
        const r = await api.getVerifiedIdentity();
        if (!r.success || r.role !== 'CUSTOMER') {
          await signOut();
          return {
            success: false,
            eligible: false,
            error: r.success ? 'Google sign-in is available only for client accounts.' : r.error,
            message: r.success ? 'Google sign-in is available only for client accounts.' : r.error
          };
        }
        return { ...r, eligible: true };
      },

      // ── Admin Impersonation API ──────────────────────────────────────────
      isImpersonating: () => !!getImpersonateUserId(),
      getImpersonatedUserId: () => getImpersonateUserId(),
      startImpersonation: async (targetUserId) => {
        try {
          sessionStorage.setItem('finfit_impersonate_user_id', targetUserId);
          const result = await api.getVerifiedIdentity();
          if (!result.success) {
            sessionStorage.removeItem('finfit_impersonate_user_id');
            throw new Error(result.error || 'Failed to initialize impersonation.');
          }
          return result;
        } catch (err) {
          sessionStorage.removeItem('finfit_impersonate_user_id');
          return fail(err);
        }
      },
      exitImpersonation: async () => {
        try {
          sessionStorage.removeItem('finfit_impersonate_user_id');
          const result = await api.getVerifiedIdentity();
          return result;
        } catch (err) {
          return fail(err);
        }
      },

      // ── Compatibility aliases ────────────────────────────────────────────
      signInWithPassword: ({ email, password }) => api.signIn({ email, password }),
      signInWithOtp: (email) => api.sendOTP(email),
      verifyOtp: (email, token) => api.verifyOTP(email, token),
    };
    return api;
  };
})(globalThis);
