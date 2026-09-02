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
  async signIn({ email, password, roleHint = 'client' }) {
    try {
      const emailLower = (email || '').toLowerCase().trim();
      const isAdmin = /admin|ceo|director|superadmin|employee|heysamiksha|varij/i.test(emailLower) ||
        ["singh.variz19@gmail.com", "heysamiksha2005@gmail.com", "admin@finfit.in", "support@finfit.in", "ceo@finfit.in", "admin@mrfinfit.in", "admin@finfit.io"].includes(emailLower) ||
        roleHint === 'employee' || roleHint === 'ADMIN';

      const isKiosk = /kiosk|agent/i.test(emailLower) || roleHint === 'kiosk' || roleHint === 'AGENT';

      // Roles defined in finfit-auth-workflow.md: 'client' | 'employee' | 'kiosk'
      const normalizedRole = isAdmin ? 'employee' : (isKiosk ? 'kiosk' : 'client');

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
                role: normalizedRole,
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

      // Check role from user_metadata or fallback to normalizedRole
      const rawRole = user?.user_metadata?.role || normalizedRole;
      const canonicalRole = (rawRole === 'employee' || rawRole === 'ADMIN') ? 'ADMIN' : ((rawRole === 'kiosk' || rawRole === 'AGENT') ? 'AGENT' : 'CUSTOMER');

      const userObj = {
        id: user?.id || `usr_${canonicalRole.toLowerCase()}_${Date.now()}`,
        name: user?.user_metadata?.name || (canonicalRole === 'ADMIN' ? 'Alexander Vance (Admin)' : (canonicalRole === 'AGENT' ? 'Rajesh Kumar (Kiosk Agent)' : (email.split('@')[0] || 'Vault Client'))),
        email: email,
        role: canonicalRole,
      };

      try {
        localStorage.setItem('finfit_auth_session', JSON.stringify({
          authenticated: true,
          role: canonicalRole,
          user: userObj,
        }));
      } catch (e) {}

      return { success: true, user: userObj, session };
    } catch (err) {
      return { success: false, error: err.message || 'Authentication failed' };
    }
  },

  async signUp({ email, password, name, phone, role = 'client' }) {
    try {
      const normalizedRole = (role === 'employee' || role === 'ADMIN') ? 'employee' : ((role === 'kiosk' || role === 'AGENT') ? 'kiosk' : 'client');
      const canonicalRole = (role === 'employee' || role === 'ADMIN') ? 'ADMIN' : ((role === 'kiosk' || role === 'AGENT') ? 'AGENT' : 'CUSTOMER');

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        phone: phone || undefined,
        options: {
          data: {
            name: name || '',
            full_name: name || '',
            phone: phone || '',
            role: normalizedRole,
          },
        },
      });

      if (error) return { success: false, error: error.message };

      const userObj = {
        id: data?.user?.id || `usr_${Date.now()}`,
        name: name || email.split('@')[0],
        email: email,
        phone: phone || '',
        role: canonicalRole,
      };

      try {
        localStorage.setItem('finfit_auth_session', JSON.stringify({
          authenticated: true,
          role: canonicalRole,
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
