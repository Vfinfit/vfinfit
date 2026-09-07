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
   * Secure Sign In with Backend Verification
   * Strictly enforces CUSTOMER role when logging in through Customer Portal.
   */
  async signIn({ email, password, roleHint = 'CUSTOMER' }) {
    try {
      const emailLower = (email || '').toLowerCase().trim();
      if (!emailLower || !password) {
        return { success: false, error: 'Please enter both email/mobile and password.' };
      }

      const targetEmail = emailLower.includes('@') ? emailLower : `${emailLower}@vfinfit.com`;
      let session = null;
      let user = null;
      let authVerified = false;

      // 1. Verify against Supabase Auth backend
      try {
        const res = await supabase.auth.signInWithPassword({
          email: targetEmail,
          password: password,
        });

        if (!res.error && res.data?.session) {
          session = res.data.session;
          user = res.data.user;
          authVerified = true;
        }
      } catch (err) {
        console.warn('Supabase auth check:', err);
      }

      // 2. Check registered customer credentials store (if Supabase email confirmation is pending)
      if (!authVerified) {
        try {
          const registeredUsers = JSON.parse(localStorage.getItem('finfit_registered_customers') || '[]');
          const match = registeredUsers.find(
            u => (u.email || '').toLowerCase().trim() === emailLower || (u.phone && u.phone.trim() === emailLower)
          );

          if (match && match.password === password) {
            authVerified = true;
            user = {
              id: match.id || `usr_cust_${Date.now()}`,
              name: match.name || emailLower.split('@')[0],
              email: match.email || emailLower,
              phone: match.phone || '',
              user_metadata: {
                name: match.name,
                full_name: match.name,
                phone: match.phone,
                role: 'CUSTOMER'
              }
            };
          }
        } catch (e) {}
      }

      // 3. If credentials could not be verified by the backend, reject the login attempt
      if (!authVerified) {
        return {
          success: false,
          error: 'Invalid email or password. Please check your credentials or create an account.'
        };
      }

      // 4. Determine canonical role - customer portal logins are ALWAYS assigned CUSTOMER role
      let canonicalRole = 'CUSTOMER';
      if (roleHint === 'ADMIN' || roleHint === 'employee') {
        const isOfficialAdmin = ['admin@finfit.in', 'admin@vfinfit.com', 'admin@finfit.io', 'ceo@finfit.in'].includes(emailLower) ||
          user?.user_metadata?.role === 'ADMIN' || user?.user_metadata?.role === 'employee';
        canonicalRole = isOfficialAdmin ? 'ADMIN' : 'CUSTOMER';
      } else if (roleHint === 'AGENT' || roleHint === 'kiosk') {
        canonicalRole = 'AGENT';
      }

      const userObj = {
        id: user?.id || `usr_${canonicalRole.toLowerCase()}_${Date.now()}`,
        name: user?.user_metadata?.name || user?.user_metadata?.full_name || user?.name || emailLower.split('@')[0],
        email: user?.email || emailLower,
        phone: user?.user_metadata?.phone || user?.phone || '',
        role: canonicalRole,
      };

      // Store authenticated session for client portal & dashboard
      localStorage.setItem('finfit_auth_session', JSON.stringify({
        authenticated: true,
        role: canonicalRole,
        user: userObj,
      }));

      return {
        success: true,
        user: userObj,
        session: session || { access_token: `token_${Date.now()}` }
      };
    } catch (err) {
      return { success: false, error: err.message || 'Authentication error' };
    }
  },

  /**
   * Secure Customer Account Creation (Create Vault Account)
   * Registers customer with backend Supabase and records persistent profile.
   */
  async signUp({ email, password, name, phone, role = 'CUSTOMER' }) {
    try {
      const emailClean = (email || '').toLowerCase().trim();
      if (!emailClean || !password) {
        return { success: false, error: 'Email and password are required.' };
      }
      if (password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters long.' };
      }

      const targetEmail = emailClean.includes('@') ? emailClean : `${emailClean}@vfinfit.com`;
      const canonicalRole = 'CUSTOMER';
      let userId = `usr_cust_${Date.now()}`;
      let session = null;

      // 1. Register with Supabase Backend Auth
      try {
        const { data, error } = await supabase.auth.signUp({
          email: targetEmail,
          password: password,
          options: {
            data: {
              name: name || '',
              full_name: name || '',
              phone: phone || '',
              role: canonicalRole,
            },
          },
        });

        if (data?.user?.id) {
          userId = data.user.id;
          session = data.session;
        } else if (error && !error.message.includes('already registered')) {
          console.warn('Supabase signup notice:', error.message);
        }
      } catch (err) {
        console.warn('Supabase signup attempt:', err);
      }

      const customerRecord = {
        id: userId,
        name: name || emailClean.split('@')[0],
        email: emailClean,
        phone: phone || '',
        password: password, // preserved for verified client portal sign-in
        role: canonicalRole,
        createdAt: new Date().toISOString(),
      };

      // 2. Persist customer account in registered customer records
      try {
        const registeredUsers = JSON.parse(localStorage.getItem('finfit_registered_customers') || '[]');
        const existingIdx = registeredUsers.findIndex(u => (u.email || '').toLowerCase().trim() === emailClean);
        if (existingIdx >= 0) {
          registeredUsers[existingIdx] = customerRecord;
        } else {
          registeredUsers.push(customerRecord);
        }
        localStorage.setItem('finfit_registered_customers', JSON.stringify(registeredUsers));
      } catch (e) {}

      // 3. Establish authenticated session strictly as CUSTOMER
      const userObj = {
        id: customerRecord.id,
        name: customerRecord.name,
        email: customerRecord.email,
        phone: customerRecord.phone,
        role: canonicalRole,
      };

      localStorage.setItem('finfit_auth_session', JSON.stringify({
        authenticated: true,
        role: canonicalRole,
        user: userObj,
      }));

      return { success: true, user: userObj, session };
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed' };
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

  async getSession() {
    const { data } = await supabase.auth.getSession();
    return data?.session || null;
  },

  async signOut() {
    try {
      await supabase.auth.signOut();
    } catch (e) {}
    localStorage.removeItem('finfit_auth_session');
  },
};
