/// App configuration — mirrors apps/mobile/.env (EXPO_PUBLIC_* vars).
/// Values are compiled-in defaults, overridable at build time with
/// --dart-define=KEY=VALUE (e.g. for a different Supabase project per env).
class AppConfig {
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://dashboard.mrfinfit.in/api',
  );
  static const finbotUrl = String.fromEnvironment(
    'FINBOT_URL',
    defaultValue: 'https://dashboard.mrfinfit.in/api/finbot',
  );
  static const supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://soxsxeubcnmkmilgkhus.supabase.co',
  );
  static const supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNveHN4ZXViY25ta21pbGdraHVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxMTQwNjQsImV4cCI6MjA5OTY5MDA2NH0.2iK9x25v9gs-AGEXSEdVlthZAXTUMdVE_ZaoUQ9T4xk',
  );
}
