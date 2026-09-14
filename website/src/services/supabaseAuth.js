import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://soxsxeubcnmkmilgkhus.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_whEirQFJ1Zd7okK-B2A1NA_cGmaVSu3";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: false,
    detectSessionInUrl: true,
  },
});

import '../../../js/auth-core.js';

export const authService = globalThis.createFinFitAuth(() => supabase);
