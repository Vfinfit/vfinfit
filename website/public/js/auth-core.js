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
      const { error } = await getClient().auth.signOut();
      return error ? fail(error) : { success: true };
    }

    async function resolve(session) {
      if (!session?.access_token) {
        clear();
        throw new Error('Please sign in to continue.');
      }
      const me = await request('/api/auth/me', {
        headers: { Authorization: `Bearer ${session.access_token}` }
      });

      if (!me.user?.id) {
        clear();
        throw new Error('Your account setup is incomplete. Please contact support.');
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

      const targetWorkspace = role === 'ADMIN' ? '/admin' : role === 'AGENT' ? '/kiosk' : '/client';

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

      localStorage.setItem('finfit_auth_session', JSON.stringify(sessionPayload));
      return {
        success: true,
        user,
        session,
        me,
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
      getAccessToken: async () => (await getSession())?.access_token || null,
      onAuthStateChange: callback => getClient().auth.onAuthStateChange(callback),
      checkAccountEligibility: email => guarded(() => request('/api/auth/check-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(email).trim().toLowerCase() })
      })),
      getAuthHeaders: async () => {
        const session = await getSession();
        const headers = { 'Content-Type': 'application/json' };
        if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;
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
        const { data, error } = await getClient().auth.signInWithPassword({
          email: String(email).trim().toLowerCase(),
          password
        });
        if (error) throw error;
        try {
          return await resolve(data.session);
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
        const check = await api.checkAccountEligibility(email);
        if (check.exists !== true) throw new Error(check.error || 'Create an account before signing in.');
        const { error } = await getClient().auth.signInWithOtp({
          email: email.trim().toLowerCase(),
          options: {
            shouldCreateUser: false,
            emailRedirectTo: location.origin + '/dashboard.html'
          }
        });
        if (error) throw error;
        return { success: true };
      }),
      verifyOTP: (email, token) => guarded(async () => {
        const { data, error } = await getClient().auth.verifyOtp({
          email: email.trim().toLowerCase(),
          token: token.trim(),
          type: 'email'
        });
        if (error) throw error;
        try {
          return await resolve(data.session);
        } catch (e) {
          await signOut();
          throw e;
        }
      }),
      resetPasswordForEmail: (email, options = {}) => guarded(async () => {
        const redirectTo = options.redirectTo || (location.origin + '/reset-password');
        const { error } = await getClient().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo });
        if (error) throw error;
        return { success: true };
      }),
      updatePassword: password => guarded(async () => {
        if (!password || password.length < 8) throw new Error('Password must be at least 8 characters.');
        const { error } = await getClient().auth.updateUser({ password });
        if (error) throw error;
        return { success: true };
      }),
      signInWithGoogle: () => guarded(async () => {
        const { error } = await getClient().auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: location.origin + '/dashboard.html' }
        });
        if (error) throw error;
        return { success: true };
      }),
      validateGoogleSession: async () => {
        const r = await api.getVerifiedIdentity();
        return { ...r, eligible: r.success === true, message: r.error };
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
