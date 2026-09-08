import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://soxsxeubcnmkmilgkhus.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNveHN4ZXViY25ta21pbGdraHVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxMTQwNjQsImV4cCI6MjA5OTY5MDA2NH0.2iK9x25v9gs-AGEXSEdVlthZAXTUMdVE_ZaoUQ9T4xk";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export const authService = {
  /**
   * Check if an account exists in VFinFit for the given email
   */
  async checkAccountEligibility(email) {
    const cleanEmail = (email || '').toLowerCase().trim();
    if (!cleanEmail) return { exists: false, error: 'Email required' };
    try {
      const res = await fetch('/api/auth/check-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      return data;
    } catch (err) {
      console.warn('[authService] checkAccountEligibility error:', err);
      return { exists: true };
    }
  },

  /**
   * Secure Sign In with Backend Verification
   */
  async signIn({ email, password }) {
    try {
      const emailLower = (email || '').toLowerCase().trim();
      if (!emailLower || !password) {
        return { success: false, error: 'Please enter both email and password.' };
      }

      // Check account eligibility
      const check = await this.checkAccountEligibility(emailLower);
      if (check && check.exists === false) {
        return {
          success: false,
          notFound: true,
          error: "We couldn't find a VFinFit account associated with this email. Create an account to continue."
        };
      }

      const res = await supabase.auth.signInWithPassword({
        email: emailLower,
        password: password,
      });

      if (res.error) {
        return { success: false, error: res.error.message };
      }

      if (res.data?.session) {
        try {
          const meRes = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${res.data.session.access_token}` }
          });
          const me = await meRes.json();
          if (meRes.ok && me.user && me.customer) {
            const userObj = {
              id: me.user.id,
              name: me.customer.name || me.user.name || emailLower.split('@')[0],
              email: me.user.email,
              phone: me.customer.phone || me.user.phone || '',
              role: me.user.role || 'CUSTOMER',
              client_id: me.customer.id,
              customer_id: me.customer.id,
            };

            localStorage.setItem('finfit_auth_session', JSON.stringify({
              authenticated: true,
              role: me.user.role || 'CUSTOMER',
              user: userObj,
            }));

            return { success: true, user: userObj, session: res.data.session, me };
          } else {
            await supabase.auth.signOut();
            localStorage.removeItem('finfit_auth_session');
            return {
              success: false,
              notFound: true,
              error: "We couldn't find a VFinFit account associated with this email. Create an account to continue."
            };
          }
        } catch (meErr) {
          console.error('[authService] Error resolving identity:', meErr);
        }
      }

      return { success: false, error: 'Authentication failed' };
    } catch (err) {
      return { success: false, error: err.message || 'Authentication error' };
    }
  },

  /**
   * Secure Customer Account Creation
   */
  async signUp({ email, password, name, phone }) {
    try {
      const emailClean = (email || '').toLowerCase().trim();
      if (!emailClean || !password) {
        return { success: false, error: 'Email and password are required.' };
      }
      if (password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters long.' };
      }

      const { data, error } = await supabase.auth.signUp({
        email: emailClean,
        password: password,
        options: {
          data: {
            name: name || '',
            full_name: name || '',
            phone: phone || '',
          },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      // Dispatch Welcome Email
      try {
        fetch('/api/send-account-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: emailClean,
            name: name || emailClean.split('@')[0],
            phone: phone || '',
          })
        }).catch(err => console.warn('Welcome email background send notice:', err));
      } catch (e) {}

      return { success: true, user: data?.user, session: data?.session };
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed' };
    }
  },

  /**
   * Send 6-Digit Email OTP for passwordless login
   * Enforces shouldCreateUser: false
   */
  async sendOTP(email) {
    try {
      const emailClean = (email || '').toLowerCase().trim();
      if (!emailClean || !emailClean.includes('@')) {
        return { success: false, error: 'Please enter a valid email address.' };
      }

      const check = await this.checkAccountEligibility(emailClean);
      if (check && check.exists === false) {
        return {
          success: false,
          notFound: true,
          error: "We couldn't find a VFinFit account associated with this email. Create an account to continue."
        };
      }

      const { data, error } = await supabase.auth.signInWithOtp({
        email: emailClean,
        options: { shouldCreateUser: false }
      });

      if (error) {
        if (error.message.includes("User not found") || error.message.includes("Signups not allowed")) {
          return {
            success: false,
            notFound: true,
            error: "We couldn't find a VFinFit account associated with this email. Create an account to continue."
          };
        }
        return { success: false, error: error.message };
      }

      return { success: true, message: `Verification code sent to ${emailClean}`, data };
    } catch (err) {
      return { success: false, error: err.message || 'Failed to send OTP.' };
    }
  },

  /**
   * Verify OTP and establish authenticated Customer Portal session
   */
  async verifyOTP(email, token) {
    try {
      const emailClean = (email || '').toLowerCase().trim();
      const cleanToken = (token || '').trim();

      if (!emailClean || !cleanToken) {
        return { success: false, error: 'Email and verification code are required.' };
      }

      const { data, error } = await supabase.auth.verifyOtp({
        email: emailClean,
        token: cleanToken,
        type: 'email'
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data?.session) {
        try {
          const meRes = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${data.session.access_token}` }
          });
          const me = await meRes.json();
          if (meRes.ok && me.user && me.customer) {
            const userObj = {
              id: me.user.id,
              name: me.customer.name || me.user.name || emailClean.split('@')[0],
              email: me.user.email,
              phone: me.customer.phone || me.user.phone || '',
              role: me.user.role || 'CUSTOMER',
              client_id: me.customer.id,
              customer_id: me.customer.id,
            };

            localStorage.setItem('finfit_auth_session', JSON.stringify({
              authenticated: true,
              role: me.user.role || 'CUSTOMER',
              user: userObj
            }));

            return { success: true, user: userObj, session: data.session, me };
          } else {
            await supabase.auth.signOut();
            localStorage.removeItem('finfit_auth_session');
            return {
              success: false,
              notFound: true,
              error: "We couldn't find a VFinFit account associated with this email. Create an account to continue."
            };
          }
        } catch (meErr) {
          console.error('[authService] verifyOTP me call failed:', meErr);
        }
      }

      return { success: false, error: 'Verification failed.' };
    } catch (err) {
      return { success: false, error: err.message || 'Verification failed.' };
    }
  },

  async resetPasswordForEmail(email) {
    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (error) return { success: false, error: error.message };
      return { success: true, data };
    } catch (err) {
      return { success: false, error: err.message || 'Password reset request failed.' };
    }
  },

  async updatePassword(newPassword) {
    try {
      const { data, error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { success: false, error: error.message };
      return { success: true, user: data?.user };
    } catch (err) {
      return { success: false, error: err.message || 'Password update failed.' };
    }
  },

  /**
   * One-Click Sign In with Google (OAuth 2.0)
   */
  async signInWithGoogle() {
    try {
      const redirectUrl = window.location.origin + '/dashboard.html';
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (error) return { success: false, error: error.message };
      return { success: true, data };
    } catch (err) {
      return { success: false, error: err.message || 'Google authentication error.' };
    }
  },

  async getSession() {
    const { data } = await supabase.auth.getSession();
    return data?.session || null;
  },

  async signOut() {
    try {
      await supabase.auth.signOut();
    } catch (e) {}
    localStorage.removeItem('finfit_auth_session');
    sessionStorage.clear();
  },
};
