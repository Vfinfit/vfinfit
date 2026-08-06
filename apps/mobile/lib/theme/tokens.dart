import 'package:flutter/widgets.dart';

/// Single source of truth for theme colors — ported 1:1 from the Expo app's
/// theme/tokens.js (FinFit Business CRM palette).
class AppColors {
  final Color bg;
  final Color surface;
  final Color surface2;
  final Color surface3;
  final Color border;
  final Color text;
  final Color subtle;
  final Color muted;
  final Color accent;
  final Color accentStrong;
  final Color accentSoft;
  final Color onAccent;
  final Color success;
  final Color successText;
  final Color danger;
  final Color warning;
  final Color purple;
  final Color purpleSoft;
  final Color gradientFrom;
  final Color gradientTo;

  const AppColors({
    required this.bg,
    required this.surface,
    required this.surface2,
    required this.surface3,
    required this.border,
    required this.text,
    required this.subtle,
    required this.muted,
    required this.accent,
    required this.accentStrong,
    required this.accentSoft,
    required this.onAccent,
    required this.success,
    required this.successText,
    required this.danger,
    required this.warning,
    required this.purple,
    required this.purpleSoft,
    required this.gradientFrom,
    required this.gradientTo,
  });

  static const light = AppColors(
    bg: Color(0xFFF4F7FD),
    surface: Color(0xFFFFFFFF),
    surface2: Color(0xFFEDF2FB),
    surface3: Color(0xFFDDE7F8),
    border: Color(0x140F1729),
    text: Color(0xFF0F1729),
    subtle: Color(0xFF5A6478),
    muted: Color(0xFF8B93A5),
    accent: Color(0xFF3D7AEF),
    accentStrong: Color(0xFF2258D6),
    accentSoft: Color(0x1F3D7AEF),
    onAccent: Color(0xFFFFFFFF),
    success: Color(0xFF0E9E63),
    successText: Color(0xFF0B7F50),
    danger: Color(0xFFC93636),
    warning: Color(0xFFDB6A12),
    purple: Color(0xFF7C5CFC),
    purpleSoft: Color(0x1F7C5CFC),
    gradientFrom: Color(0xFF6DA4F8),
    gradientTo: Color(0xFF2258D6),
  );

  static const dark = AppColors(
    bg: Color(0xFF0A0A0A),
    surface: Color(0xFF111113),
    surface2: Color(0xFF171719),
    surface3: Color(0xFF1E1E20),
    border: Color(0x0FFFFFFF),
    text: Color(0xFFFFFFFF),
    subtle: Color(0xFFA8A8AD),
    muted: Color(0xFF6B6B70),
    accent: Color(0xFF6DA4F8),
    accentStrong: Color(0xFF3D7AEF),
    accentSoft: Color(0x296DA4F8),
    onAccent: Color(0xFFFFFFFF),
    success: Color(0xFF00B774),
    successText: Color(0xFF4BB279),
    danger: Color(0xFFDE4645),
    warning: Color(0xFFFB8222),
    purple: Color(0xFFA78BFA),
    purpleSoft: Color(0x29A78BFA),
    gradientFrom: Color(0xFF3D7AEF),
    gradientTo: Color(0xFF132C63),
  );
}

enum AppRole { admin, kiosk, customer }

/// Per-role accent colors used by tab bars / hero cards for each portal.
Color roleColor(AppRole role, Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  switch (role) {
    case AppRole.admin:
      return isDark ? const Color(0xFF6DA4F8) : const Color(0xFF3D7AEF);
    case AppRole.kiosk:
      return isDark ? const Color(0xFF00B774) : const Color(0xFF0E9E63);
    case AppRole.customer:
      return isDark ? const Color(0xFFFB8222) : const Color(0xFFDB6A12);
  }
}
