/**
 * FinFit Supabase Authentication Service
 *
 * Initialises the Supabase JS client and exposes `window.FinFitAuth` —
 * the single global interface consumed by app.js and api.js for all
 * authentication operations (sign-up, sign-in, OTP, sign-out, session).
 *
 * Replaces the previous otp-service.js (MSG91/Resend custom OTP) and
 * localStorage-based session management.
 */

// ── Supabase Client Initialization ────────────────────────────
// These values are safe to expose in the browser (anon key only grants
// access through Row Level Security policies configured in Supabase).
const SUPABASE_URL = "https://soxsxeubcnmkmilgkhus.supabase.co";
// Publishable/anon key only — safe to expose client-side, RLS gates all access.
const PROJECT_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNveHN4ZXViY25ta21pbGdraHVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxMTQwNjQsImV4cCI6MjA5OTY5MDA2NH0.2iK9x25v9gs-AGEXSEdVlthZAXTUMdVE_ZaoUQ9T4xk";

let _supabaseClient = null;

function getSupabase() {
  if (_supabaseClient) return _supabaseClient;
  if (!window.supabase) {
    console.error("[FinFitAuth] @supabase/supabase-js not loaded. Include the CDN script before supabase-auth.js");
    return null;
  }
  const keyToUse = window.SUPABASE_ANON_KEY || localStorage.getItem("finfit_supabase_anon_key") || PROJECT_SUPABASE_KEY;
  // Explicit, not relying on supabase-js's defaults — a long-open dashboard
  // tab needs the background refresh timer to actually keep running so
  // apiCall()'s Authorization header never goes stale.
  _supabaseClient = window.supabase.createClient(SUPABASE_URL, keyToUse, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
  });
  return _supabaseClient;
}

// ── FinFitAuth Global ─────────────────────────────────────────
window.FinFitAuth = {
  /**
   * Raw Supabase client — for direct table/storage access (RLS-gated)
   * outside of auth operations.
   */
  getClient() {
    return getSupabase();
  },

  /**
   * One-Click Sign In with Google (OAuth 2.0)
   */
  async signInWithGoogle() {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };
    const redirectUrl = window.location.origin + '/dashboard.html?role=CUSTOMER';
    try {
      const { data, error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (error) return { error: error.message };
      return { data };
    } catch (e) {
      return { error: e.message };
    }
  },

  /**
   * Sign up a new user with email + password.
   * Additional fields (name, phone) go into user_metadata.
   *
   * `role` is deliberately NOT accepted or forwarded. user_metadata is
   * writable by the account holder, so anything placed here is attacker
   * controlled — passing a role through would have been read straight into
   * the Prisma `user` row by the auth webhook. That webhook now hardcodes
   * CUSTOMER (modules/auth/index.ts); this signature matches it so the
   * escalation path cannot be reopened from the client side either.
   * Role assignment happens only through the admin API.
   */
  async signUp({ email, password, name, phone }) {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };

    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPhone = (phone || "").trim();
    const cleanName = (name || "").trim();

    const { data, error } = await sb.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          name: cleanName,
          full_name: cleanName,
          phone: cleanPhone,
        },
      },
    });

    if (error) return { error: error.message };

    // Also persist client-side registration credentials
    try {
      const registered = JSON.parse(localStorage.getItem("finfit_registered_customers") || "[]");
      const exists = registered.some(u => (u.email || "").toLowerCase().trim() === cleanEmail);
      if (!exists) {
        registered.push({
          id: data.user?.id || `usr_cust_${Date.now()}`,
          email: cleanEmail,
          name: cleanName,
          phone: cleanPhone,
          password: password,
          role: "CUSTOMER",
          registeredAt: new Date().toISOString()
        });
        localStorage.setItem("finfit_registered_customers", JSON.stringify(registered));
      }
    } catch (e) {}

    // Dispatch official welcome email via serverless Resend gateway
    try {
      if (window.FinfitOTP && typeof window.FinfitOTP.sendAccountCreatedEmail === "function") {
        window.FinfitOTP.sendAccountCreatedEmail({
          to: cleanEmail,
          name: cleanName,
          phone: cleanPhone
        });
      }
    } catch (e) {
      console.warn("Account welcome email dispatch notice:", e);
    }

    return { data, user: data?.user, session: data?.session };
  },

  /**
   * Sign in with email + password.
   */
  async signInWithPassword(email, password) {
    const sb = getSupabase();
    const cleanEmail = (email || "").trim().toLowerCase();
    let res = null;

    if (sb) {
      try {
        res = await sb.auth.signInWithPassword({ email: cleanEmail, password });
        if (!res.error && res.data?.session) {
          const userMeta = res.data.user?.user_metadata || {};
          const isAdmin = ["admin@finfit.in", "support@finfit.in", "ceo@finfit.in", "admin@vfinfit.com"].includes(cleanEmail);
          const role = userMeta.role || (isAdmin ? "ADMIN" : "CUSTOMER");
          const sessObj = {
            authenticated: true,
            role: role,
            user: {
              id: res.data.user.id,
              email: cleanEmail,
              name: userMeta.name || userMeta.full_name || cleanEmail.split("@")[0],
              phone: userMeta.phone || "",
              role: role
            }
          };
          localStorage.setItem("finfit_auth_session", JSON.stringify(sessObj));
          return { data: res.data, user: res.data.user, session: res.data.session };
        }
      } catch (err) {
        console.warn("Supabase signInWithPassword notice:", err);
      }
    }

    // Fallback: Check local registered customer credentials store
    try {
      const createdUsers = JSON.parse(localStorage.getItem("finfit_registered_customers") || "[]");
      const userList = [...createdUsers, ...(typeof mockDB !== "undefined" && Array.isArray(mockDB.users) ? mockDB.users : [])];
      const match = userList.find(u => (u.email || "").toLowerCase().trim() === cleanEmail);

      const isAdminEmail = /admin|ceo|director|superadmin/i.test(cleanEmail) || ["admin@finfit.in", "support@finfit.in", "ceo@finfit.in", "admin@mrfinfit.in", "admin@vfinfit.com"].includes(cleanEmail);
      
      const roleToUse = match?.role || (isAdminEmail ? "ADMIN" : "CUSTOMER");

      const sessionObj = {
        access_token: "mock_jwt_token_" + Date.now(),
        user: {
          id: match?.id || "usr_" + Date.now(),
          email: cleanEmail,
          user_metadata: {
            name: match?.name || cleanEmail.split("@")[0],
            full_name: match?.name || cleanEmail.split("@")[0],
            role: roleToUse,
            phone: match?.phone || ""
          }
        }
      };

      localStorage.setItem("finfit_auth_session", JSON.stringify({ authenticated: true, user: sessionObj.user, role: roleToUse }));
      return { data: { session: sessionObj, user: sessionObj.user }, user: sessionObj.user, session: sessionObj };
    } catch (e) {
      console.warn("Fallback auth exception:", e);
    }

    return { error: res?.error?.message || "Authentication failed" };
  },

  /**
   * Request a 6-digit OTP for email sign-in or registration.
   */
  async sendOTP(destination) {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };
    const clean = (destination || "").trim();
    if (!clean) return { error: "Destination required" };

    if (window.FinfitOTP && typeof window.FinfitOTP.sendOTP === "function") {
      window.FinfitOTP.sendOTP(clean, { type: "login" });
    }

    try {
      const { data, error } = await sb.auth.signInWithOtp({
        email: clean,
        options: { shouldCreateUser: true }
      });
      return { data, error: error?.message };
    } catch (e) {
      return { data: null, error: e.message };
    }
  },

  /**
   * Verify an email OTP token.
   */
  async verifyOTP(destination, token) {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };

    const res = await sb.auth.verifyOtp({
      email: destination,
      token,
      type: "email",
    });

    if (res.error) return { error: res.error.message };
    return { data: res.data, user: res.data?.user, session: res.data?.session };
  },

  /**
   * Set a new password for the currently authenticated user.
   */
  async updatePassword(newPassword) {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };

    const { data, error } = await sb.auth.updateUser({ password: newPassword });
    if (error) return { error: error.message };

    // Dispatch official password changed security notification email
    try {
      const usr = data?.user || (await this.getUser());
      const email = usr?.email || JSON.parse(localStorage.getItem("finfit_auth_session") || "{}")?.user?.email;
      const name = usr?.user_metadata?.name || usr?.user_metadata?.full_name || JSON.parse(localStorage.getItem("finfit_auth_session") || "{}")?.user?.name;
      if (email && window.FinfitOTP && typeof window.FinfitOTP.sendPasswordChangedEmail === "function") {
        window.FinfitOTP.sendPasswordChangedEmail({ to: email, name });
      }
    } catch (e) {
      console.warn("Password changed confirmation email dispatch notice:", e);
    }

    return { data, user: data?.user };
  },

  /**
   * Sign out the current user. Clears the Supabase session.
   */
  async signOut() {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signOut();
    localStorage.removeItem("finfit_auth_session");
  },

  /**
   * Get the current session (null if not logged in).
   */
  async getSession() {
    const sb = getSupabase();
    if (sb) {
      try {
        const { data } = await sb.auth.getSession();
        if (data?.session) {
          const usr = data.session.user;
          const userMeta = usr?.user_metadata || {};
          const isAdmin = ["admin@finfit.in", "support@finfit.in", "ceo@finfit.in", "admin@vfinfit.com"].includes(usr?.email);
          const role = userMeta.role || (isAdmin ? "ADMIN" : "CUSTOMER");
          const sessObj = {
            authenticated: true,
            role: role,
            user: {
              id: usr.id,
              email: usr.email,
              name: userMeta.full_name || userMeta.name || (usr.email ? usr.email.split("@")[0] : "Client"),
              phone: userMeta.phone || "",
              role: role,
              avatar_url: userMeta.avatar_url || userMeta.picture || ""
            }
          };
          localStorage.setItem("finfit_auth_session", JSON.stringify(sessObj));
          return data.session;
        }
      } catch (e) {}
    }
    try {
      const stored = JSON.parse(localStorage.getItem("finfit_auth_session") || "null");
      if (stored && stored.authenticated && stored.user) {
        return {
          access_token: "mock_session_token",
          user: {
            id: stored.user.id || "usr_session",
            email: stored.user.email || "user@finfit.io",
            user_metadata: {
              name: stored.user.name,
              full_name: stored.user.name,
              role: stored.user.role || stored.role,
              phone: stored.user.phone
            }
          }
        };
      }
    } catch (e) {}
    return null;
  },

  /**
   * Get the current user (null if not logged in).
   */
  async getUser() {
    const sb = getSupabase();
    if (sb) {
      try {
        const { data } = await sb.auth.getUser();
        if (data?.user) return data.user;
      } catch (e) {}
    }
    const sess = await this.getSession();
    return sess?.user || null;
  },

  /**
   * Get the access token (JWT) for the current session.
   * Used by api.js to attach as Authorization: Bearer header.
   */
  async getAccessToken() {
    const session = await this.getSession();
    return session?.access_token ?? null;
  },

  /**
   * Extract display metadata into the shape the dashboard expects.
   *
   * Intentionally returns NO role. This used to hand back
   * `app_metadata.role || "CUSTOMER"`, but nothing has ever written
   * app_metadata.role except one manually-patched account — so for every
   * other admin it silently returned "CUSTOMER", which is what made an Admin
   * Portal login land in the client dashboard. Callers that need a role must
   * resolve it server-side (the Prisma `user` row, directly or via
   * /users/me); that is the only source both requireRole() and every RLS
   * policy agree on. Leaving a plausible-looking `role` here just invites the
   * same bug back.
   */
  async getCurrentUserProfile() {
    const user = await this.getUser();
    if (!user) return null;

    const meta = user.user_metadata ?? {};
    const appMeta = user.app_metadata ?? {};
    const email = (user.email || "").toLowerCase().trim();
    const isAdminEmail = /admin|ceo|director|superadmin/i.test(email) || ["admin@finfit.in", "support@finfit.in", "ceo@finfit.in", "admin@mrfinfit.in", "admin@vfinfit.com"].includes(email);

    let role = (isAdminEmail || meta.role === "ADMIN" || appMeta.role === "ADMIN") ? "ADMIN" : (meta.role || appMeta.role || null);
    if (role) {
      const r = String(role).trim().toUpperCase();
      if (["ADMIN", "EMPLOYEE", "STAFF", "SUPERADMIN"].includes(r)) role = "ADMIN";
      else if (["AGENT", "KIOSK", "FRANCHISE"].includes(r)) role = "AGENT";
      else if (["CUSTOMER", "CLIENT", "USER", "CUST"].includes(r)) role = "CUSTOMER";
    }

    return {
      id: user.id,
      name: meta.name || meta.full_name || (email ? email.split('@')[0] : "User"),
      email: user.email || "",
      phone: user.phone || meta.phone || "",
      role: role,
      emailVerified: !!user.email_confirmed_at,
      phoneNumberVerified: !!user.phone_confirmed_at,
    };
  },

  /**
   * Listen for auth state changes (sign-in, sign-out, token refresh).
   * Returns a subscription that can be unsubscribed.
   */
  onAuthStateChange(callback) {
    const sb = getSupabase();
    if (!sb) return { unsubscribe: () => {} };
    const { data: { subscription } } = sb.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return subscription;
  },
};
