import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

/// Ports the StatusPill export from components/ListRow.tsx — colored dot +
/// label pill, bg = color at ~13% opacity.
class StatusPill extends StatelessWidget {
  final String label;
  final Color color;
  const StatusPill({super.key, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.13), borderRadius: BorderRadius.circular(999)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(width: 6, height: 6, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
          const SizedBox(width: 6),
          Text(label, style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.bold)),
        ],
      ),
    );
  }
}

/// Ports components/ListRow.tsx — the core reusable list item used across
/// almost every list screen (tasks, requests, customers, documents, payments).
class ListRow extends StatelessWidget {
  final IconData? icon;
  final String? initials;
  final Color? iconColor;
  final String title;
  final String? subtitle;
  final String? trailingText;
  final Widget? statusPill;
  final VoidCallback? onPress;
  final bool chevron;

  const ListRow({
    super.key,
    this.icon,
    this.initials,
    this.iconColor,
    required this.title,
    this.subtitle,
    this.trailingText,
    this.statusPill,
    this.onPress,
    this.chevron = true,
  });

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final avatarColor = iconColor ?? colors.accent;

    Widget? trailing;
    if (statusPill != null) {
      trailing = statusPill;
    } else if (trailingText != null) {
      trailing = Text(trailingText!, style: TextStyle(color: colors.text, fontWeight: FontWeight.w600, fontSize: 13));
    } else if (onPress != null && chevron) {
      trailing = Icon(Icons.chevron_right, color: colors.muted, size: 20);
    }

    final content = Padding(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(color: avatarColor.withValues(alpha: 0.12), shape: BoxShape.circle),
            alignment: Alignment.center,
            child: icon != null
                ? Icon(icon, color: avatarColor, size: 20)
                : Text(initials ?? '?', style: TextStyle(color: avatarColor, fontWeight: FontWeight.bold, fontSize: 13)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: colors.text, fontWeight: FontWeight.w600, fontSize: 14)),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(subtitle!, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: colors.subtle, fontSize: 12)),
                ],
              ],
            ),
          ),
          if (trailing != null) ...[const SizedBox(width: 8), trailing],
        ],
      ),
    );

    return onPress != null ? InkWell(onTap: onPress, borderRadius: BorderRadius.circular(12), child: content) : content;
  }
}

/// Status label -> color mapping shared by requests/documents/payments lists.
Color statusColor(BuildContext context, String status) {
  final colors = context.colors;
  switch (status) {
    case 'COMPLETED':
    case 'APPROVED':
    case 'DONE':
    case 'PAID':
      return colors.success;
    case 'PROCESSING':
    case 'IN_REVIEW':
    case 'IN_PROGRESS':
      return colors.info;
    case 'PENDING':
    case 'SUBMITTED':
    case 'TODO':
      return colors.warning;
    case 'DOCUMENTS_REQUIRED':
      return colors.neutral;
    case 'REJECTED':
    case 'CANCELLED':
      return colors.danger;
    default:
      return colors.neutral;
  }
}

String statusLabel(String status) => status.replaceAll('_', ' ');
