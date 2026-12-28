/**
 * FinFit Supabase Authentication Service
 *
 * Initialises the Supabase JS client and exposes `window.FinFitAuth` —
 * the single global interface consumed by app.js and api.js for all
 * authentication operations (sign-up, sign-in, OTP, sign-out, session).
 */

const SUPABASE_URL = "https://nocxlxybigfmbztpldjd.supabase.co";
const PROJECT_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5vY3hseHliaWdmbWJ6dHBsZGpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0MjcxMTYsImV4cCI6MjExNDAwMzExNn0.bsbAi2XlsO1M4mpkqG-kGiodY1DbVTQPNRhYMKgRD7I";

let _supabaseClient = null;

function getSupabase() {
  if (_supabaseClient) return _supabaseClient;
  if (!window.supabase) {
    console.error("[FinFitAuth] @supabase/supabase-js not loaded. Include the CDN script before supabase-auth.js");
    return null;
  }
  const keyToUse = PROJECT_SUPABASE_KEY;
  _supabaseClient = window.supabase.createClient(SUPABASE_URL, keyToUse, {
    auth: { autoRefreshToken: true, persistSession: false, detectSessionInUrl: true },
  });
  return _supabaseClient;
}

window.FinFitAuth = globalThis.createFinFitAuth(getSupabase);
