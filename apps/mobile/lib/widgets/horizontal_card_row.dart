import 'package:flutter/material.dart';

/// Ports components/HorizontalCardRow.tsx — thin horizontal-scroll wrapper
/// used for chip pickers (assignee/task-link selectors).
class HorizontalCardRow extends StatelessWidget {
  final List<Widget> children;
  const HorizontalCardRow({super.key, required this.children});

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.only(right: 12),
      child: Row(
        children: [
          for (final c in children) Padding(padding: const EdgeInsets.only(right: 12), child: c),
        ],
      ),
    );
  }
}
