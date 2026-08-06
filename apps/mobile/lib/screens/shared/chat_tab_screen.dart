import 'package:flutter/material.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/chat_screen.dart';

/// Ports app/(admin)/chat.tsx and app/(kiosk)/chat.tsx — both were trivial
/// wrappers around ChatScreen differing only by role accent color.
class ChatTabScreen extends StatelessWidget {
  final AppRole role;
  const ChatTabScreen({super.key, required this.role});

  @override
  Widget build(BuildContext context) {
    final accent = roleColor(role, Theme.of(context).brightness);
    return Scaffold(
      backgroundColor: context.colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text('FinBot', style: TextStyle(color: context.colors.text, fontSize: 20, fontWeight: FontWeight.bold)),
              ),
            ),
            Expanded(child: ChatScreen(title: 'FinBot', accentColor: accent)),
          ],
        ),
      ),
    );
  }
}
