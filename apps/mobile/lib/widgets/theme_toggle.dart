import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../theme/theme_provider.dart';

/// Ports components/ThemeToggle.tsx — cycles light -> dark -> system on tap.
class ThemeToggle extends StatelessWidget {
  const ThemeToggle({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.watch<ThemeProvider>();
    final colors = context.colors;
    IconData icon;
    switch (theme.preference) {
      case ThemePreference.light:
        icon = Icons.wb_sunny_outlined;
        break;
      case ThemePreference.dark:
        icon = Icons.nightlight_outlined;
        break;
      case ThemePreference.system:
        icon = Icons.contrast;
        break;
    }
    return IconButton(
      icon: Icon(icon, color: colors.subtle, size: 20),
      onPressed: () {
        const order = [ThemePreference.light, ThemePreference.dark, ThemePreference.system];
        final next = order[(order.indexOf(theme.preference) + 1) % order.length];
        theme.setPreference(next);
      },
    );
  }
}
