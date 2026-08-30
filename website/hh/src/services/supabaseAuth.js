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
      const emailLower = (email || '').toLowerCase().trim();
      const isAdmin = /admin|ceo|director|superadmin|heysamiksha|varij/i.test(emailLower) ||
        ["singh.variz19@gmail.com", "heysamiksha2005@gmail.com", "admin@finfit.in", "support@finfit.in", "ceo@finfit.in", "admin@mrfinfit.in", "admin@finfit.io"].includes(emailLower) ||
        roleHint === 'ADMIN';

      const userRole = isAdmin ? 'ADMIN' : (roleHint === 'AGENT' ? 'AGENT' : 'CUSTOMER');

      let session = null;
      let user = null;

      try {
        let res = await supabase.auth.signInWithPassword({ email, password });
        if (res.data?.session) {
          session = res.data.session;
          user = res.data.user;
        } else if (res.error) {
          // Auto-signup if not registered yet
          const signUpRes = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                name: email.split('@')[0],
                role: userRole,
              },
            },
          });
          if (signUpRes.data?.session) {
            session = signUpRes.data.session;
            user = signUpRes.data.user;
          }
        }
      } catch (err) {
        console.warn("Supabase auth check:", err);
      }

      const userObj = {
        id: user?.id || `usr_${userRole.toLowerCase()}_${Date.now()}`,
        name: user?.user_metadata?.name || (isAdmin ? 'Alexander Vance (Admin)' : (userRole === 'AGENT' ? 'Rajesh Kumar (Kiosk Agent)' : (email.split('@')[0] || 'Vault Client'))),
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

      return { success: true, user: userObj, session };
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
