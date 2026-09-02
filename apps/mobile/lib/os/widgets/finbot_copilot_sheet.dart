import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';

class FinBotCopilotSheet extends StatefulWidget {
  const FinBotCopilotSheet({super.key});

  static void show(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => const FinBotCopilotSheet(),
    );
  }

  @override
  State<FinBotCopilotSheet> createState() => _FinBotCopilotSheetState();
}

class _FinBotCopilotSheetState extends State<FinBotCopilotSheet> {
  final _inputController = TextEditingController();
  final List<Map<String, String>> _messages = [
    {
      'sender': 'FinBot',
      'text': 'Hello! I am FinBot, your VFinFit AI Copilot. How can I assist your workflow today?',
    }
  ];

  void _sendMessage(String text) {
    if (text.trim().isEmpty) return;
    final os = context.read<OSProvider>();
    setState(() {
      _messages.add({'sender': 'User', 'text': text});
    });
    _inputController.clear();

    final reply = os.askFinBot(text);
    Future.delayed(const Duration(milliseconds: 300), () {
      if (mounted) {
        setState(() {
          _messages.add({'sender': 'FinBot', 'text': reply});
        });
      }
    });
  }

  @override
  void dispose() {
    _inputController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return SizedBox(
      height: MediaQuery.of(context).size.height * 0.75,
      child: Padding(
        padding: EdgeInsets.only(
          top: 16,
          left: 16,
          right: 16,
          bottom: MediaQuery.of(context).viewInsets.bottom + 16,
        ),
        child: Column(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: OSTheme.navyPrimary,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.smart_toy_outlined, color: Colors.white, size: 20),
                    ),
                    const SizedBox(width: 10),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('FinBot AI Copilot', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                        Text('Role: ${os.activeRole} Assistant', style: const TextStyle(fontSize: 11, color: OSTheme.textSecondary)),
                      ],
                    ),
                  ],
                ),
                IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () => Navigator.pop(context),
                ),
              ],
            ),
            const Divider(height: 24),
            // Quick suggestions
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _buildChip('What needs attention today?'),
                  const SizedBox(width: 8),
                  _buildChip('Show overdue SLAs'),
                  const SizedBox(width: 8),
                  _buildChip('Summarize revenue & ROAS'),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: ListView.builder(
                itemCount: _messages.length,
                itemBuilder: (_, idx) {
                  final msg = _messages[idx];
                  final isBot = msg['sender'] == 'FinBot';
                  return Align(
                    alignment: isBot ? Alignment.centerLeft : Alignment.centerRight,
                    child: Container(
                      margin: const EdgeInsets.symmetric(vertical: 4),
                      padding: const EdgeInsets.all(12),
                      constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.8),
                      decoration: BoxDecoration(
                        color: isBot ? OSTheme.slateBg : OSTheme.blueAccent,
                        borderRadius: BorderRadius.circular(14),
                        border: isBot ? Border.all(color: OSTheme.slateBorder) : null,
                      ),
                      child: Text(
                        msg['text'] ?? '',
                        style: TextStyle(
                          fontSize: 13,
                          color: isBot ? OSTheme.textPrimary : Colors.white,
                          height: 1.35,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _inputController,
                    decoration: InputDecoration(
                      hintText: 'Ask FinBot or request an action...',
                      hintStyle: const TextStyle(fontSize: 13),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(24)),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                    ),
                    onSubmitted: _sendMessage,
                  ),
                ),
                const SizedBox(width: 8),
                CircleAvatar(
                  backgroundColor: OSTheme.navyPrimary,
                  child: IconButton(
                    icon: const Icon(Icons.send, color: Colors.white, size: 18),
                    onPressed: () => _sendMessage(_inputController.text),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildChip(String text) {
    return ActionChip(
      label: Text(text, style: const TextStyle(fontSize: 11, color: OSTheme.navyPrimary)),
      backgroundColor: OSTheme.slateBg,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: OSTheme.slateBorder)),
      onPressed: () => _sendMessage(text),
    );
  }
}
