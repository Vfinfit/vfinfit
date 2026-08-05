import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'tokens.dart';
export 'tokens.dart';

enum ThemePreference { light, dark, system }

/// Mirrors lib/theme-context.tsx: persisted light/dark/system preference,
/// defaults to dark (not system) so first-run visuals match the app's
/// original look until a user opts into light mode.
class ThemeProvider extends ChangeNotifier {
  static const _storageKey = 'finfit.themePreference';

  ThemePreference _preference = ThemePreference.dark;
  ThemePreference get preference => _preference;

  ThemeProvider() {
    _load();
  }

  Future<void> _load() async {
    final prefs = await SharedPreferences.getInstance();
    final stored = prefs.getString(_storageKey);
    if (stored != null) {
      _preference = ThemePreference.values.firstWhere(
        (p) => p.name == stored,
        orElse: () => ThemePreference.dark,
      );
      notifyListeners();
    }
  }

  Future<void> setPreference(ThemePreference p) async {
    _preference = p;
    notifyListeners();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_storageKey, p.name);
  }

  ThemeMode get themeMode {
    switch (_preference) {
      case ThemePreference.light:
        return ThemeMode.light;
      case ThemePreference.dark:
        return ThemeMode.dark;
      case ThemePreference.system:
        return ThemeMode.system;
    }
  }
}

/// Resolves the active AppColors palette for the current BuildContext,
/// equivalent to lib/useThemeColors.ts's useThemeColors().
extension ThemeColorsX on BuildContext {
  AppColors get colors =>
      Theme.of(this).brightness == Brightness.dark ? AppColors.dark : AppColors.light;
  bool get isDarkMode => Theme.of(this).brightness == Brightness.dark;
}
