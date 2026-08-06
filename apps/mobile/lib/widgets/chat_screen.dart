import 'package:flutter/material.dart';
import '../data/api_client.dart';
import '../theme/theme_provider.dart';

class _ChatMessage {
  final bool isUser;
  final String content;
  _ChatMessage({required this.isUser, required this.content});
}

const _quickReplies = ['Monthly Revenue', 'Pending Requests', 'Active Kiosks', 'Client Dues'];

/// Ports components/ChatScreen.tsx — single-turn FinBot Q&A used by both
/// admin and kiosk "Chat" tabs (customer role has no chat tab).
class ChatScreen extends StatefulWidget {
  final String title;
  final Color? accentColor;
  const ChatScreen({super.key, required this.title, this.accentColor});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _controller = TextEditingController();
  final _scrollController = ScrollController();
  final List<_ChatMessage> _messages = [
    _ChatMessage(isUser: false, content: "Hi! I'm FinBot, your CRM assistant. Ask me about revenue, requests, or kiosks."),
  ];
  bool _busy = false;

  Future<void> _send(String text) async {
    if (text.trim().isEmpty || _busy) return;
    setState(() {
      _messages.add(_ChatMessage(isUser: true, content: text));
      _busy = true;
      _controller.clear();
    });
    _scrollToEnd();
    try {
      final reply = await BackendAPI.queryFinBot(text);
      setState(() => _messages.add(_ChatMessage(isUser: false, content: reply)));
    } catch (_) {
      setState(() => _messages.add(_ChatMessage(isUser: false, content: '⚠️ Unable to query FinBot right now.')));
    }
    setState(() => _busy = false);
    _scrollToEnd();
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(_scrollController.position.maxScrollExtent, duration: const Duration(milliseconds: 200), curve: Curves.easeOut);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = widget.accentColor ?? colors.accent;

    return Column(
      children: [
        SizedBox(
          height: 40,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            children: [
              for (final q in _quickReplies)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ActionChip(
                    label: Text(q, style: TextStyle(fontSize: 12, color: colors.text)),
                    backgroundColor: colors.surface2,
                    side: BorderSide(color: colors.border),
                    onPressed: _busy ? null : () => _send(q),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Expanded(
          child: ListView.builder(
            controller: _scrollController,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            itemCount: _messages.length,
            itemBuilder: (context, i) {
              final m = _messages[i];
              return Align(
                alignment: m.isUser ? Alignment.centerRight : Alignment.centerLeft,
                child: Container(
                  constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.78),
                  margin: const EdgeInsets.symmetric(vertical: 4),
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: m.isUser ? accent : colors.surface,
                    border: m.isUser ? null : Border.all(color: colors.border),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Text(m.content, style: TextStyle(color: m.isUser ? colors.onAccent : colors.text, fontSize: 13)),
                ),
              );
            },
          ),
        ),
        if (_busy)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Text('FinBot is analyzing CRM metrics...', style: TextStyle(color: colors.muted, fontSize: 11)),
          ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _controller,
                    enabled: !_busy,
                    onSubmitted: _send,
                    style: TextStyle(color: colors.text, fontSize: 13),
                    decoration: InputDecoration(
                      hintText: 'Ask FinBot...',
                      hintStyle: TextStyle(color: colors.muted),
                      filled: true,
                      fillColor: colors.surface2,
                      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide(color: colors.border)),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton(
                  icon: Icon(Icons.send, color: _busy ? colors.muted : accent),
                  onPressed: _busy ? null : () => _send(_controller.text),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
