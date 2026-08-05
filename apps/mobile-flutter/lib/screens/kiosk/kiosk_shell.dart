import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/floating_tab_bar.dart';

/// Ports app/(kiosk)/_layout.tsx — Overview / My Tasks / Customers / FinBot.
class KioskShell extends StatelessWidget {
  final StatefulNavigationShell shell;
  const KioskShell({super.key, required this.shell});

  @override
  Widget build(BuildContext context) {
    final accent = roleColor(AppRole.kiosk, Theme.of(context).brightness);
    return Scaffold(
      backgroundColor: context.colors.bg,
      body: shell,
      extendBody: true,
      bottomNavigationBar: FloatingTabBar(
        accentColor: accent,
        currentIndex: shell.currentIndex,
        onTap: (i) => shell.goBranch(i, initialLocation: i == shell.currentIndex),
        tabs: const [
          TabSpec(icon: Icons.grid_view_rounded, label: 'Overview'),
          TabSpec(icon: Icons.checklist_rtl, label: 'My Tasks'),
          TabSpec(icon: Icons.people_outline, label: 'Customers'),
          TabSpec(icon: Icons.chat_bubble_outline, label: 'FinBot', isCenter: true),
        ],
      ),
    );
  }
}
