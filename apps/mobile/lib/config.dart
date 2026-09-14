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
    defaultValue: 'https://dashboard.mrfinfit.in/api/chat',
  );
  static const supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://soxsxeubcnmkmilgkhus.supabase.co',
  );
  static const supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue:
        'sb_publishable_whEirQFJ1Zd7okK-B2A1NA_cGmaVSu3',
  );
}
