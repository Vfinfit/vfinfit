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
  async signIn({ email, password, roleHint = 'CUSTOMER' }) {
    try {
      let res = await supabase.auth.signInWithPassword({ email, password });
      
      // Auto-signup fallback for first-time login
      if (res.error && (res.error.message?.includes('Invalid login credentials') || res.error.message?.includes('invalid_credentials') || res.error.status === 400)) {
        const signUpRes = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name: email.split('@')[0],
              role: roleHint,
            },
          },
        });
        if (signUpRes.data?.session) {
          res = signUpRes;
        } else if (!signUpRes.error) {
          res = await supabase.auth.signInWithPassword({ email, password });
        }
      }

      if (res.error) {
        return { success: false, error: res.error.message };
      }

      const user = res.data?.user;
      const emailLower = (email || '').toLowerCase().trim();
      const isAdmin = /admin|ceo|director|superadmin|heysamiksha|varij/i.test(emailLower) ||
        ["singh.variz19@gmail.com", "heysamiksha2005@gmail.com", "admin@finfit.in", "support@finfit.in", "ceo@finfit.in", "admin@mrfinfit.in"].includes(emailLower) ||
        roleHint === 'ADMIN';

      const userRole = isAdmin ? 'ADMIN' : (roleHint === 'AGENT' ? 'AGENT' : 'CUSTOMER');

      const userObj = {
        id: user?.id || `usr_${Date.now()}`,
        name: user?.user_metadata?.name || user?.user_metadata?.full_name || email.split('@')[0],
        email: email,
        role: userRole,
      };

      try {
        localStorage.setItem('finfit_auth_session', JSON.stringify({
          authenticated: true,
          role: userRole,
          user: userObj,
        }));
      } catch (e) {}

      return { success: true, user: userObj, session: res.data?.session };
    } catch (err) {
      return { success: false, error: err.message || 'Authentication failed' };
    }
  },

  async signUp({ email, password, name, phone, role = 'CUSTOMER' }) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        phone: phone || undefined,
        options: {
          data: {
            name: name || '',
            full_name: name || '',
            phone: phone || '',
            role: role,
          },
        },
      });

      if (error) return { success: false, error: error.message };

      const userObj = {
        id: data?.user?.id || `usr_${Date.now()}`,
        name: name || email.split('@')[0],
        email: email,
        phone: phone || '',
        role: role,
      };

      try {
        localStorage.setItem('finfit_auth_session', JSON.stringify({
          authenticated: true,
          role: role,
          user: userObj,
        }));
      } catch (e) {}

      return { success: true, user: userObj, session: data?.session };
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed' };
    }
  },

  async getSession() {
    const { data } = await supabase.auth.getSession();
    return data?.session || null;
  },

  async signOut() {
    await supabase.auth.signOut();
    localStorage.removeItem('finfit_auth_session');
  },
};
