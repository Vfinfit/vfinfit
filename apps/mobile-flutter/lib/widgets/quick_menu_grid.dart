import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

class QuickMenuItem {
  final String key;
  final String label;
  final IconData icon;
  final VoidCallback onPress;
  QuickMenuItem({required this.key, required this.label, required this.icon, required this.onPress});
}

/// Ports components/QuickMenuGrid.tsx.
class QuickMenuGrid extends StatelessWidget {
  final List<QuickMenuItem> items;
  final Color? accentColor;
  const QuickMenuGrid({super.key, required this.items, this.accentColor});

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = accentColor ?? colors.accent;
    return Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [
        for (final item in items)
          SizedBox(
            width: (MediaQuery.of(context).size.width - 32 - 24) / 3,
            child: InkWell(
              onTap: item.onPress,
              borderRadius: BorderRadius.circular(16),
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 8),
                decoration: BoxDecoration(
                  border: Border.all(color: colors.border),
                  borderRadius: BorderRadius.circular(16),
                  color: colors.surface,
                ),
                child: Column(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(color: accent.withValues(alpha: 0.13), shape: BoxShape.circle),
                      alignment: Alignment.center,
                      child: Icon(item.icon, color: accent, size: 20),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      item.label,
                      textAlign: TextAlign.center,
                      maxLines: 2,
                      style: TextStyle(color: colors.text, fontSize: 11, fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}
