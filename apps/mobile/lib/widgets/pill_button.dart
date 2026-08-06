import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

enum PillVariant { primary, secondary, danger }

/// Ports components/PillButton.tsx — the standard full-width action button
/// used throughout kiosk/customer/admin task & modal screens.
class PillButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final PillVariant variant;
  final bool busy;
  final bool disabled;
  final Widget? icon;
  final Color? accentColor;

  const PillButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.variant = PillVariant.primary,
    this.busy = false,
    this.disabled = false,
    this.icon,
    this.accentColor,
  });

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = accentColor ?? colors.accent;
    final isDisabled = disabled || busy;

    Color bg;
    Color fg;
    BoxBorder? border;
    switch (variant) {
      case PillVariant.primary:
        bg = accent;
        fg = colors.onAccent;
        border = null;
        break;
      case PillVariant.secondary:
        bg = colors.surface2;
        fg = colors.text;
        border = Border.all(color: colors.border);
        break;
      case PillVariant.danger:
        bg = colors.danger;
        fg = colors.onAccent;
        border = null;
        break;
    }

    return Opacity(
      opacity: isDisabled ? 0.6 : 1,
      child: GestureDetector(
        onTap: isDisabled ? null : onPressed,
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 16),
          decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(999), border: border),
          alignment: Alignment.center,
          child: busy
              ? SizedBox(height: 18, width: 18, child: CircularProgressIndicator(strokeWidth: 2, color: fg))
              : Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (icon != null) ...[icon!, const SizedBox(width: 8)],
                    Text(label, style: TextStyle(color: fg, fontWeight: FontWeight.bold, fontSize: 14)),
                  ],
                ),
        ),
      ),
    );
  }
}
