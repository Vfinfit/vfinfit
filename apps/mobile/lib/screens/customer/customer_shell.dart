import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/floating_tab_bar.dart';

/// Ports app/(customer)/_layout.tsx — Services / My Requests, no chat tab,
/// no raised center FAB.
class CustomerShell extends StatelessWidget {
  final StatefulNavigationShell shell;
  const CustomerShell({super.key, required this.shell});

  @override
  Widget build(BuildContext context) {
    final accent = roleColor(AppRole.customer, Theme.of(context).brightness);
    return Scaffold(
      backgroundColor: context.colors.bg,
      body: shell,
      extendBody: true,
      bottomNavigationBar: FloatingTabBar(
        accentColor: accent,
        currentIndex: shell.currentIndex,
        onTap: (i) => shell.goBranch(i, initialLocation: i == shell.currentIndex),
        tabs: const [
          TabSpec(icon: Icons.storefront_outlined, label: 'Services'),
          TabSpec(icon: Icons.description_outlined, label: 'My Requests'),
        ],
      ),
    );
  }
}
