import 'package:flutter/material.dart';
import '../data/supabase_client.dart';
import '../theme/theme_provider.dart';
import 'list_row.dart';

String _relativeTime(DateTime dt) {
  final diff = DateTime.now().difference(dt);
  if (diff.inMinutes < 1) return 'just now';
  if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
  if (diff.inHours < 24) return '${diff.inHours}h ago';
  return '${diff.inDays}d ago';
}

/// Ports components/NotificationBell.tsx — queries Supabase directly (bypasses
/// BackendAPI, same as the original) for pending service applications.
class NotificationBell extends StatefulWidget {
  final Color? accentColor;
  const NotificationBell({super.key, this.accentColor});

  @override
  State<NotificationBell> createState() => _NotificationBellState();
}

class _NotificationBellState extends State<NotificationBell> {
  List<Map<String, dynamic>> _items = [];
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await supabase
          .from('notification')
          .select('id,title,message,type,is_read,updated_at')
          .order('updated_at', ascending: false)
          .limit(20);
      _items = List<Map<String, dynamic>>.from(res);
    } catch (_) {
      _items = [];
    }
    if (mounted) setState(() => _loading = false);
  }

  void _openModal() {
    _load();
    final colors = context.colors;
    showDialog(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: colors.surface,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxHeight: 480, maxWidth: 420),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Notifications', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 16)),
                const SizedBox(height: 12),
                Flexible(
                  child: _loading
                      ? const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()))
                      : _items.isEmpty
                          ? Padding(
                              padding: const EdgeInsets.symmetric(vertical: 24),
                              child: Text('No new notifications.', style: TextStyle(color: colors.muted)))
                          : ListView.builder(
                              shrinkWrap: true,
                              itemCount: _items.length,
                              itemBuilder: (context, i) {
                                final item = _items[i];
                                final title = item['title'] ?? 'Notification';
                                final desc = item['message'] ?? '';
                                final type = item['type'] ?? '';
                                DateTime? created;
                                try {
                                  created = DateTime.parse(item['updated_at']);
                                } catch (_) {}
                                
                                IconData iconData = Icons.notifications_none;
                                if (type == 'CALLBACK_REQUEST') {
                                  iconData = Icons.phone_callback;
                                } else if (type == 'TASK_ASSIGNED') {
                                  iconData = Icons.assignment;
                                }
                                
                                return ListRow(
                                  icon: iconData,
                                  iconColor: type == 'CALLBACK_REQUEST' ? Colors.green : (widget.accentColor ?? colors.accent),
                                  title: title,
                                  subtitle: '$desc\n${created != null ? _relativeTime(created) : ""}',
                                  chevron: false,
                                );
                              },
                            ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Stack(
      clipBehavior: Clip.none,
      children: [
        IconButton(icon: Icon(Icons.notifications_none, color: colors.subtle, size: 22), onPressed: _openModal),
        if (_items.isNotEmpty)
          Positioned(
            right: 4,
            top: 4,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
              decoration: BoxDecoration(color: colors.danger, borderRadius: BorderRadius.circular(999)),
              child: Text(
                _items.length > 9 ? '9+' : '${_items.length}',
                style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold),
              ),
            ),
          ),
      ],
    );
  }
}
