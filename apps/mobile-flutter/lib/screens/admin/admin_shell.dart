import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/floating_tab_bar.dart';

/// Ports app/(admin)/_layout.tsx — Overview / Requests / Chat (center FAB) /
/// Clients / Admin Hub tabs.
class AdminShell extends StatelessWidget {
  final StatefulNavigationShell shell;
  const AdminShell({super.key, required this.shell});

  @override
  Widget build(BuildContext context) {
    final accent = roleColor(AppRole.admin, Theme.of(context).brightness);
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
          TabSpec(icon: Icons.description_outlined, label: 'Requests'),
          TabSpec(icon: Icons.chat_bubble_outline, label: 'FinBot AI', isCenter: true),
          TabSpec(icon: Icons.people_outline, label: 'Clients'),
          TabSpec(icon: Icons.apps, label: 'Admin Hub'),
        ],
      ),
    );
  }
}
