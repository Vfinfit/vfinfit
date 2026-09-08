/**
 * FinFit Supabase Authentication Service
 *
 * Initialises the Supabase JS client and exposes `window.FinFitAuth` —
 * the single global interface consumed by app.js and api.js for all
 * authentication operations (sign-up, sign-in, OTP, sign-out, session).
 */

const SUPABASE_URL = "https://soxsxeubcnmkmilgkhus.supabase.co";
const PROJECT_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNveHN4ZXViY25ta21pbGdraHVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxMTQwNjQsImV4cCI6MjA5OTY5MDA2NH0.2iK9x25v9gs-AGEXSEdVlthZAXTUMdVE_ZaoUQ9T4xk";

let _supabaseClient = null;

function getSupabase() {
  if (_supabaseClient) return _supabaseClient;
  if (!window.supabase) {
    console.error("[FinFitAuth] @supabase/supabase-js not loaded. Include the CDN script before supabase-auth.js");
    return null;
  }
  const keyToUse = window.SUPABASE_ANON_KEY || localStorage.getItem("finfit_supabase_anon_key") || PROJECT_SUPABASE_KEY;
  _supabaseClient = window.supabase.createClient(SUPABASE_URL, keyToUse, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
  });
  return _supabaseClient;
}

window.FinFitAuth = {
  getClient() {
    return getSupabase();
  },

  /**
   * Check if an account exists in VFinFit for the given email
   */
  async checkAccountEligibility(email) {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail) return { exists: false, error: "Email required" };
    try {
      const res = await fetch("/api/auth/check-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      return data;
    } catch (err) {
      console.warn("[FinFitAuth] checkAccountEligibility error:", err);
      return { exists: true };
    }
  },

  /**
   * One-Click Sign In with Google (OAuth 2.0)
   */
  async signInWithGoogle() {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };
    const redirectUrl = window.location.origin + '/dashboard.html';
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
   * Check Google OAuth eligibility after redirect
   */
  async validateGoogleSession() {
    const sb = getSupabase();
    if (!sb) return { eligible: false, message: "Supabase client uninitialized" };

    const { data: { session } } = await sb.auth.getSession();
    if (!session) return { eligible: false, message: "No active session" };

    try {
      const res = await fetch("/api/auth/resolve-google", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
      });
      const resData = await res.json();
      if (!resData.eligible) {
        await sb.auth.signOut();
        localStorage.removeItem("finfit_auth_session");
        return {
          eligible: false,
          notFound: true,
          message: resData.message || "We couldn't find a VFinFit account associated with this email. Create an account to continue."
        };
      }

      // Store resolved session
      const meRes = await fetch("/api/auth/me", {
        headers: { "Authorization": `Bearer ${session.access_token}` }
      });
      const me = await meRes.json();
      if (me.user && me.customer) {
        const sessObj = {
          authenticated: true,
          role: me.user.role || "CUSTOMER",
          user: {
            id: me.user.id,
            email: me.user.email,
            name: me.customer.name || me.user.name || me.user.email.split("@")[0],
            phone: me.customer.phone || me.user.phone || "",
            role: me.user.role || "CUSTOMER",
            client_id: me.customer.id,
            customer_id: me.customer.id
          }
        };
        localStorage.setItem("finfit_auth_session", JSON.stringify(sessObj));
        return { eligible: true, user: me.user, customer: me.customer };
      } else {
        await sb.auth.signOut();
        localStorage.removeItem("finfit_auth_session");
        return {
          eligible: false,
          notFound: true,
          message: "We couldn't find a VFinFit account associated with this email. Create an account to continue."
        };
      }
    } catch (err) {
      console.error("[FinFitAuth] validateGoogleSession error:", err);
      return { eligible: false, message: err.message };
    }
  },

  /**
   * Sign up a new user with email + password.
   */
  async signUp({ email, password, name, phone }) {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };

    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPhone = (phone || "").trim();
    const cleanName = (name || "").trim();

    if (!cleanEmail || !password) {
      return { error: "Email and password are required" };
    }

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

    try {
      if (window.FinfitOTP && typeof window.FinfitOTP.sendAccountCreatedEmail === "function") {
        window.FinfitOTP.sendAccountCreatedEmail({
          to: cleanEmail,
          name: cleanName,
          phone: cleanPhone
        });
      }
    } catch (e) {
      console.warn("Account welcome email notice:", e);
    }

    return { data, user: data?.user, session: data?.session };
  },

  /**
   * Sign in with email + password.
   */
  async signInWithPassword(email, password) {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };

    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { error: "Email and password are required" };
    }

    const check = await this.checkAccountEligibility(cleanEmail);
    if (check && check.exists === false) {
      return {
        error: "We couldn't find a VFinFit account associated with this email. Create an account to continue.",
        notFound: true
      };
    }

    try {
      const res = await sb.auth.signInWithPassword({ email: cleanEmail, password });
      if (res.error) {
        return { error: res.error.message };
      }

      if (res.data?.session) {
        try {
          const meRes = await fetch("/api/auth/me", {
            headers: { "Authorization": `Bearer ${res.data.session.access_token}` }
          });
          const me = await meRes.json();
          if (meRes.ok && me.user && me.customer) {
            const sessObj = {
              authenticated: true,
              role: me.user.role || "CUSTOMER",
              user: {
                id: me.user.id,
                email: me.user.email,
                name: me.customer.name || me.user.name || cleanEmail.split("@")[0],
                phone: me.customer.phone || me.user.phone || "",
                role: me.user.role || "CUSTOMER",
                client_id: me.customer.id,
                customer_id: me.customer.id
              }
            };
            localStorage.setItem("finfit_auth_session", JSON.stringify(sessObj));
            return { data: res.data, user: res.data.user, session: res.data.session, me };
          } else {
            await sb.auth.signOut();
            localStorage.removeItem("finfit_auth_session");
            return {
              error: "We couldn't find a VFinFit account associated with this email. Create an account to continue.",
              notFound: true
            };
          }
        } catch (meErr) {
          console.error("Error calling /api/auth/me:", meErr);
        }
      }
      return { data: res.data, user: res.data?.user, session: res.data?.session };
    } catch (err) {
      return { error: err.message || "Authentication failed" };
    }
  },

  /**
   * Request a 6-digit OTP for email sign-in.
   * Enforces shouldCreateUser: false so unknown users cannot create auth accounts via OTP.
   */
  async sendOTP(destination) {
    const sb = getSupabase();
    if (!sb) return { error: "Supabase not initialised" };

    const clean = (destination || "").trim().toLowerCase();
    if (!clean) return { error: "Destination email required" };

    const check = await this.checkAccountEligibility(clean);
    if (check && check.exists === false) {
      return {
        error: "We couldn't find a VFinFit account associated with this email. Create an account to continue.",
        notFound: true
      };
    }

    try {
      const { data, error } = await sb.auth.signInWithOtp({
        email: clean,
        options: { shouldCreateUser: false }
      });

      if (error) {
        if (error.message.includes("User not found") || error.message.includes("Signups not allowed")) {
          return {
            error: "We couldn't find a VFinFit account associated with this email. Create an account to continue.",
            notFound: true
          };
        }
        return { error: error.message };
      }

      if (window.FinfitOTP && typeof window.FinfitOTP.sendOTP === "function") {
        window.FinfitOTP.sendOTP(clean, { type: "login" });
      }

      return { data, success: true, message: `OTP sent to ${clean}` };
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

    const cleanEmail = (destination || "").trim().toLowerCase();
    const cleanToken = (token || "").trim();

    const res = await sb.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: "email",
    });

    if (res.error) return { error: res.error.message };

    if (res.data?.session) {
      try {
        const meRes = await fetch("/api/auth/me", {
          headers: { "Authorization": `Bearer ${res.data.session.access_token}` }
        });
        const me = await meRes.json();
        if (meRes.ok && me.user && me.customer) {
          const sessObj = {
            authenticated: true,
            role: me.user.role || "CUSTOMER",
            user: {
              id: me.user.id,
              email: me.user.email,
              name: me.customer.name || me.user.name || cleanEmail.split("@")[0],
              phone: me.customer.phone || me.user.phone || "",
              role: me.user.role || "CUSTOMER",
              client_id: me.customer.id,
              customer_id: me.customer.id
            }
          };
          localStorage.setItem("finfit_auth_session", JSON.stringify(sessObj));
          return { data: res.data, user: res.data.user, session: res.data.session, me };
        } else {
          await sb.auth.signOut();
          localStorage.removeItem("finfit_auth_session");
          return {
            error: "We couldn't find a VFinFit account associated with this email. Create an account to continue.",
            notFound: true
          };
        }
      } catch (meErr) {
        console.error("Error calling /api/auth/me after verifyOTP:", meErr);
      }
    }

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

    try {
      const usr = data?.user || (await this.getUser());
      const email = usr?.email;
      const name = usr?.user_metadata?.name || usr?.user_metadata?.full_name;
      if (email && window.FinfitOTP && typeof window.FinfitOTP.sendPasswordChangedEmail === "function") {
        window.FinfitOTP.sendPasswordChangedEmail({ to: email, name });
      }
    } catch (e) {
      console.warn("Password changed confirmation email notice:", e);
    }

    return { data, user: data?.user };
  },

  /**
   * Sign out the current user. Clears the Supabase session.
   */
  async signOut() {
    const sb = getSupabase();
    if (sb) {
      try {
        await sb.auth.signOut();
      } catch (e) {}
    }
    localStorage.removeItem("finfit_auth_session");
    sessionStorage.clear();
  },

  /**
   * Get the current session (null if not logged in).
   */
  async getSession() {
    const sb = getSupabase();
    if (!sb) return null;
    try {
      const { data } = await sb.auth.getSession();
      if (data?.session) {
        return data.session;
      }
    } catch (e) {}
    return null;
  },

  /**
   * Get the current user (null if not logged in).
   */
  async getUser() {
    const sb = getSupabase();
    if (!sb) return null;
    try {
      const { data } = await sb.auth.getUser();
      if (data?.user) return data.user;
    } catch (e) {}
    return null;
  },

  /**
   * Get the access token (JWT) for the current session.
   */
  async getAccessToken() {
    const session = await this.getSession();
    return session?.access_token ?? null;
  },

  /**
   * Extract display metadata into the shape the dashboard expects.
   */
  async getCurrentUserProfile() {
    const user = await this.getUser();
    if (!user) return null;

    const meta = user.user_metadata ?? {};
    const email = (user.email || "").toLowerCase().trim();

    return {
      id: user.id,
      name: meta.name || meta.full_name || (email ? email.split('@')[0] : "User"),
      email: user.email || "",
      phone: user.phone || meta.phone || "",
      role: meta.role || "CUSTOMER",
      emailVerified: !!user.email_confirmed_at,
      phoneNumberVerified: !!user.phone_confirmed_at,
    };
  },

  /**
   * Listen for auth state changes.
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
