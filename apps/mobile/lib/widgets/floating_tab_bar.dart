import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

class TabSpec {
  final IconData icon;
  final String label;
  final bool isCenter;
  const TabSpec({required this.icon, required this.label, this.isCenter = false});
}

/// Ports components/FloatingTabBar.tsx — floating pill-shaped tab bar with an
/// optional raised center "FAB" tab (used for the FinBot chat tab on
/// admin/kiosk shells). Adapted from React Navigation's custom-tab-bar API to
/// go_router's StatefulShellRoute (plain index + onTap instead of
/// state/descriptors/navigation objects).
class FloatingTabBar extends StatelessWidget {
  final List<TabSpec> tabs;
  final int currentIndex;
  final ValueChanged<int> onTap;
  final Color? accentColor;

  const FloatingTabBar({
    super.key,
    required this.tabs,
    required this.currentIndex,
    required this.onTap,
    this.accentColor,
  });

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final fill = accentColor ?? colors.accent;
    final bottomInset = MediaQuery.of(context).padding.bottom;

    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset < 12 ? 12 : bottomInset, left: 20, right: 20, top: 8),
      child: Container(
        decoration: BoxDecoration(
          color: colors.surface,
          border: Border.all(color: colors.border),
          borderRadius: BorderRadius.circular(999),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: context.isDarkMode ? 0.4 : 0.1),
              blurRadius: 16,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceAround,
          children: [
            for (var i = 0; i < tabs.length; i++) _buildTab(context, i, colors, fill),
          ],
        ),
      ),
    );
  }

  Widget _buildTab(BuildContext context, int index, AppColors colors, Color fill) {
    final tab = tabs[index];
    final focused = currentIndex == index;
    final iconColor = tab.isCenter ? colors.onAccent : (focused ? fill : colors.subtle);

    if (tab.isCenter) {
      return GestureDetector(
        onTap: () => onTap(index),
        child: Transform.translate(
          offset: const Offset(0, -20),
          child: Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: fill,
              shape: BoxShape.circle,
              boxShadow: [BoxShadow(color: fill.withValues(alpha: 0.4), blurRadius: 10, offset: const Offset(0, 4))],
            ),
            child: Icon(tab.icon, color: iconColor, size: 22),
          ),
        ),
      );
    }

    return GestureDetector(
      onTap: () => onTap(index),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 8),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(tab.icon, color: iconColor, size: 20),
            const SizedBox(height: 2),
            Text(tab.label, style: TextStyle(color: focused ? fill : colors.subtle, fontSize: 10, fontWeight: FontWeight.w600)),
          ],
        ),
      ),
    );
  }
}
