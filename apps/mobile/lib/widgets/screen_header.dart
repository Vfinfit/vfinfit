import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/profile.dart';
import '../state/auth_provider.dart';
import '../theme/theme_provider.dart';
import 'notification_bell.dart';
import 'theme_toggle.dart';

/// Profile images may come back as either an http(s) URL or a base64 data
/// URI (`data:image/...;base64,...`) — NetworkImage throws on the latter
/// (no host in the URI), so route data URIs through MemoryImage instead.
ImageProvider? _avatarImageProvider(String? source) {
  if (source == null || source.isEmpty) return null;
  if (source.startsWith('data:')) {
    final comma = source.indexOf(',');
    if (comma == -1) return null;
    try {
      return MemoryImage(base64Decode(source.substring(comma + 1)));
    } catch (_) {
      return null;
    }
  }
  return NetworkImage(source);
}

/// Ports the StatTile export from components/ScreenHeader.tsx — simple
/// label+value metric card.
class StatTile extends StatelessWidget {
  final String label;
  final String value;
  final Color? accentColor;
  final IconData? icon;
  const StatTile({super.key, required this.label, required this.value, this.accentColor, this.icon});

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: colors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) Icon(icon, color: accentColor ?? colors.accent, size: 18),
          if (icon != null) const SizedBox(height: 8),
          Text(value, style: TextStyle(color: accentColor ?? colors.text, fontSize: 20, fontWeight: FontWeight.bold)),
          const SizedBox(height: 2),
          Text(label, style: TextStyle(color: colors.subtle, fontSize: 11)),
        ],
      ),
    );
  }
}

/// Ports components/ScreenHeader.tsx — primary header for tab-root screens:
/// title/subtitle left, ThemeToggle + optional NotificationBell + avatar +
/// sign-out on the right.
class ScreenHeader extends StatelessWidget {
  final String title;
  final String? subtitle;
  final bool notifications;
  final Color? accentColor;

  const ScreenHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.notifications = false,
    this.accentColor,
  });

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final auth = context.watch<AuthProvider>();
    final Profile? profile = auth.profile;
    final accent = accentColor ?? colors.accent;

    return SafeArea(
      bottom: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(title, style: TextStyle(color: colors.text, fontSize: 20, fontWeight: FontWeight.bold)),
                  if (subtitle != null)
                    Text(subtitle!, style: TextStyle(color: colors.subtle, fontSize: 12)),
                ],
              ),
            ),
            const ThemeToggle(),
            if (notifications) NotificationBell(accentColor: accent),
            const SizedBox(width: 6),
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: accent.withValues(alpha: 0.3), width: 1.5),
                image: _avatarImageProvider(profile?.image) != null
                    ? DecorationImage(image: _avatarImageProvider(profile?.image)!, fit: BoxFit.cover)
                    : null,
                color: colors.surface2,
              ),
              alignment: Alignment.center,
              child: _avatarImageProvider(profile?.image) == null
                  ? Text(
                      (profile?.name.isNotEmpty ?? false) ? profile!.name.substring(0, 1).toUpperCase() : '?',
                      style: TextStyle(color: accent, fontWeight: FontWeight.bold, fontSize: 13),
                    )
                  : null,
            ),
            IconButton(
              icon: Icon(Icons.logout, color: colors.danger, size: 20),
              onPressed: () => auth.signOut(),
            ),
          ],
        ),
      ),
    );
  }
}
