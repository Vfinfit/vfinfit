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
    auth: { autoRefreshToken: true, persistSession: false, detectSessionInUrl: true },
  });
  return _supabaseClient;
}

window.FinFitAuth = globalThis.createFinFitAuth(getSupabase);
