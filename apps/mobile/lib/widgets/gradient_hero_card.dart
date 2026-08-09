import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

/// Ports components/GradientHeroCard.tsx.
class GradientHeroCard extends StatelessWidget {
  final String label;
  final String value;
  final VoidCallback? onPress;
  final IconData actionIcon;
  final List<Color>? gradientColors;

  const GradientHeroCard({
    super.key,
    required this.label,
    required this.value,
    this.onPress,
    this.actionIcon = Icons.add,
    this.gradientColors,
  });

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: gradientColors ?? [colors.gradientFrom, colors.gradientTo],
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(label, style: const TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                Text(value, style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.bold)),
              ],
            ),
          ),
          if (onPress != null)
            GestureDetector(
              onTap: onPress,
              child: Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.25), shape: BoxShape.circle),
                child: Icon(actionIcon, color: Colors.white, size: 20),
              ),
            ),
        ],
      ),
    );
  }
}
