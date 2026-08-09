import 'package:flutter/widgets.dart';

/// Single source of truth for theme colors — Official Portal palette
/// (navy/white, portal status colours), matching apps/web/css/styles.css /
/// the "FinFit Mobile" design canvas.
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
  final Color info;
  final Color infoSoft;
  final Color neutral;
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
    required this.info,
    required this.infoSoft,
    required this.neutral,
    required this.gradientFrom,
    required this.gradientTo,
  });

  static const light = AppColors(
    bg: Color(0xFFE9EDF2),
    surface: Color(0xFFFFFFFF),
    surface2: Color(0xFFF4F6F9),
    surface3: Color(0xFFEDF1F6),
    border: Color(0xFFC9D0DA),
    text: Color(0xFF13294B),
    subtle: Color(0xFF3C4757),
    muted: Color(0xFF8A94A3),
    accent: Color(0xFF13294B),
    accentStrong: Color(0xFF1E3F73),
    accentSoft: Color(0xFFEAF0FB),
    onAccent: Color(0xFFFFFFFF),
    success: Color(0xFF1A6B3D),
    successText: Color(0xFF1A6B3D),
    danger: Color(0xFF992B2B),
    warning: Color(0xFF8A6A0A),
    info: Color(0xFF13294B),
    infoSoft: Color(0xFFEAF0FB),
    neutral: Color(0xFF6B7686),
    gradientFrom: Color(0xFF1E3F73),
    gradientTo: Color(0xFF0B1A33),
  );

  static const dark = AppColors(
    bg: Color(0xFF0B1A33),
    surface: Color(0xFF12233F),
    surface2: Color(0xFF182C4C),
    surface3: Color(0xFF16294A),
    border: Color(0x24FFFFFF),
    text: Color(0xFFF4F6F9),
    subtle: Color(0xFFC3CEDD),
    muted: Color(0xFF8A99AF),
    accent: Color(0xFFAFC4E6),
    accentStrong: Color(0xFF1E3F73),
    accentSoft: Color(0x29AFC4E6),
    onAccent: Color(0xFF0B1A33),
    success: Color(0xFF99CFB2),
    successText: Color(0xFF99CFB2),
    danger: Color(0xFFE0A3A3),
    warning: Color(0xFFE0C77E),
    info: Color(0xFFAFC4E6),
    infoSoft: Color(0x29AFC4E6),
    neutral: Color(0xFFA0AEC0),
    gradientFrom: Color(0xFF1E3F73),
    gradientTo: Color(0xFF0B1A33),
  );
}

enum AppRole { admin, kiosk, customer }

/// Per-role accent colors used by tab bars / hero cards for each portal.
Color roleColor(AppRole role, Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  switch (role) {
    case AppRole.admin:
      return isDark ? const Color(0xFFAFC4E6) : const Color(0xFF13294B);
    case AppRole.kiosk:
      return isDark ? const Color(0xFF99CFB2) : const Color(0xFF1A6B3D);
    case AppRole.customer:
      return isDark ? const Color(0xFFE0C77E) : const Color(0xFF8A6A0A);
  }
}

/// Per-role hero-card gradient (top-left → bottom-right), matching the
/// design canvas's `--grad-a`/`--grad-b` pair for each role/theme.
List<Color> roleGradient(AppRole role, Brightness brightness) {
  final isDark = brightness == Brightness.dark;
  switch (role) {
    case AppRole.admin:
      return const [Color(0xFF1E3F73), Color(0xFF0B1A33)];
    case AppRole.kiosk:
      return isDark ? const [Color(0xFF1A6B3D), Color(0xFF0B2E1C)] : const [Color(0xFF248551), Color(0xFF0F4A29)];
    case AppRole.customer:
      return isDark ? const [Color(0xFF8A6A0A), Color(0xFF3A2C04)] : const [Color(0xFFA98418), Color(0xFF5E4706)];
  }
}
