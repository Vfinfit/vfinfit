import 'package:flutter/material.dart';
import 'package:flutter_markdown/flutter_markdown.dart';
import 'package:speech_to_text/speech_to_text.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:url_launcher/url_launcher.dart';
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

  final SpeechToText _speech = SpeechToText();
  final FlutterTts _tts = FlutterTts();
  bool _isListening = false;
  bool _ttsEnabled = true;

  @override
  void initState() {
    super.initState();
    _initSpeech();
  }

  Future<void> _initSpeech() async {
    await _speech.initialize();
  }

  Future<void> _listen() async {
    if (!_isListening) {
      bool available = await _speech.initialize(
        onStatus: (status) {
          if (status == 'notListening' || status == 'done') setState(() => _isListening = false);
        },
        onError: (err) => setState(() => _isListening = false),
      );
      if (available) {
        setState(() => _isListening = true);
        _speech.listen(
          onResult: (val) {
            setState(() {
              _controller.text = val.recognizedWords;
            });
            if (val.finalResult) {
              _isListening = false;
              // Optionally auto-send on final result
              // _send(val.recognizedWords);
            }
          },
        );
      }
    } else {
      setState(() => _isListening = false);
      _speech.stop();
    }
  }

  Future<void> _speak(String text) async {
    if (!_ttsEnabled) return;
    await _tts.speak(text);
  }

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
      _speak(reply);
    } catch (_) {
      setState(() => _messages.add(_ChatMessage(isUser: false, content: '⚠️ Unable to query FinBot right now.')));
    }
    setState(() => _busy = false);
    _scrollToEnd();
  }

  void _showMediaPreview(BuildContext context, String url) {
    showDialog(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        insetPadding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Align(
              alignment: Alignment.centerRight,
              child: IconButton(icon: const Icon(Icons.close, color: Colors.white), onPressed: () => Navigator.pop(ctx)),
            ),
            ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: url.endsWith('.pdf')
                  ? Container(
                      height: 400,
                      color: Colors.white,
                      alignment: Alignment.center,
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(Icons.picture_as_pdf, size: 64, color: Colors.red),
                          const SizedBox(height: 16),
                          const Text('PDF Document', style: TextStyle(color: Colors.black87, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 20),
                          ElevatedButton(
                            onPressed: () => launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication),
                            child: const Text('Open in Browser'),
                          ),
                        ],
                      ),
                    )
                  : Image.network(
                      url,
                      fit: BoxFit.contain,
                      loadingBuilder: (context, child, progress) => progress == null ? child : const Center(child: CircularProgressIndicator(color: Colors.white)),
                    ),
            ),
          ],
        ),
      ),
    );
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
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  mainAxisAlignment: m.isUser ? MainAxisAlignment.end : MainAxisAlignment.start,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    if (!m.isUser) ...[
                      CircleAvatar(
                        radius: 14,
                        backgroundColor: accent.withValues(alpha: 0.2),
                        child: Icon(Icons.smart_toy_rounded, size: 16, color: accent),
                      ),
                      const SizedBox(width: 8),
                    ],
                    Container(
                      constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      decoration: BoxDecoration(
                        color: m.isUser ? accent : colors.surface,
                        border: m.isUser ? null : Border.all(color: colors.border),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: MarkdownBody(
                        data: m.content,
                        selectable: true,
                        imageBuilder: (uri, title, alt) {
                          return GestureDetector(
                            onTap: () => _showMediaPreview(context, uri.toString()),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(12),
                              child: Image.network(
                                uri.toString(),
                                fit: BoxFit.cover,
                                errorBuilder: (ctx, err, stack) => Container(
                                  padding: const EdgeInsets.all(12),
                                  color: colors.surface2,
                                  child: Row(
                                    children: [
                                      Icon(Icons.broken_image_outlined, color: colors.muted, size: 16),
                                      const SizedBox(width: 8),
                                      Text('Image unavailable', style: TextStyle(color: colors.muted, fontSize: 11)),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          );
                        },
                        onTapLink: (text, href, title) {
                          if (href != null) {
                            if (href.endsWith('.pdf') || href.contains('storage')) {
                              _showMediaPreview(context, href);
                            } else {
                              launchUrl(Uri.parse(href), mode: LaunchMode.externalApplication);
                            }
                          }
                        },
                        styleSheet: MarkdownStyleSheet(
                          p: TextStyle(color: m.isUser ? Colors.white : colors.text, fontSize: 13),
                          a: TextStyle(color: m.isUser ? Colors.white : accent, decoration: TextDecoration.underline),
                          img: const TextStyle(fontSize: 10),
                        ),
                      ),
                    ),
                  ],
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
                IconButton(
                  icon: Icon(_ttsEnabled ? Icons.volume_up : Icons.volume_off, color: colors.subtle),
                  onPressed: () => setState(() => _ttsEnabled = !_ttsEnabled),
                ),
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
                      prefixIcon: IconButton(
                        icon: Icon(_isListening ? Icons.mic : Icons.mic_none, color: _isListening ? Colors.red : colors.muted),
                        onPressed: _listen,
                      ),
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
