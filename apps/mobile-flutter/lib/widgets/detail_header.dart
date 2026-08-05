import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

/// Ports components/DetailHeader.tsx — back-button + title/subtitle header
/// used by pushed detail routes (customer detail screens).
class DetailHeader extends StatelessWidget {
  final String title;
  final String? subtitle;
  const DetailHeader({super.key, required this.title, this.subtitle});

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return SafeArea(
      bottom: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
        child: Row(
          children: [
            IconButton(
              icon: Icon(Icons.arrow_back, color: colors.text),
              onPressed: () => Navigator.of(context).maybePop(),
            ),
            const SizedBox(width: 4),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: colors.text, fontSize: 17, fontWeight: FontWeight.bold)),
                  if (subtitle != null)
                    Text(subtitle!, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: colors.subtle, fontSize: 12)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
