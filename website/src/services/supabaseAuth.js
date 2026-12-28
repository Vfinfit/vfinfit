import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://nocxlxybigfmbztpldjd.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5vY3hseHliaWdmbWJ6dHBsZGpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0MjcxMTYsImV4cCI6MjExNDAwMzExNn0.bsbAi2XlsO1M4mpkqG-kGiodY1DbVTQPNRhYMKgRD7I";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: false,
    detectSessionInUrl: true,
  },
});

import '../../../js/auth-core.js';

export const authService = globalThis.createFinFitAuth(() => supabase);
