import 'package:flutter/material.dart';

class OSTheme {
  static const Color navyDark = Color(0xFF0A194F);
  static const Color navyPrimary = Color(0xFF13294B);
  static const Color blueAccent = Color(0xFF1D54F7);
  static const Color emeraldGreen = Color(0xFF10B981);
  static const Color amberWarning = Color(0xFFF59E0B);
  static const Color roseDanger = Color(0xFFEF4444);
  static const Color purpleAccent = Color(0xFF8B5CF6);
  static const Color slateBg = Color(0xFFF8FAFC);
  static const Color slateCard = Color(0xFFFFFFFF);
  static const Color slateBorder = Color(0xFFE2E8F0);
  static const Color textPrimary = Color(0xFF0F172A);
  static const Color textSecondary = Color(0xFF64748B);

  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      primaryColor: navyPrimary,
      scaffoldBackgroundColor: slateBg,
      colorScheme: ColorScheme.fromSeed(
        seedColor: navyPrimary,
        primary: navyPrimary,
        secondary: blueAccent,
        surface: slateCard,
        error: roseDanger,
      ),
      cardTheme: CardThemeData(
        color: slateCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: slateBorder),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: navyPrimary,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
      ),
      fontFamily: 'Roboto',
    );
  }
}
