import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../data/api_client.dart';
import '../../state/auth_provider.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';
import '../../widgets/horizontal_card_row.dart';
import '../../widgets/list_row.dart';
import '../../widgets/pill_button.dart';

Color _taskIconColor(BuildContext context, String status) {
  final colors = context.colors;
  switch (status) {
    case 'DONE':
      return colors.success;
    case 'IN_PROGRESS':
      return colors.accent;
    default:
      return colors.warning;
  }
}

String _taskStatusLabel(String status) {
  switch (status) {
    case 'DONE':
      return 'Done';
    case 'IN_PROGRESS':
      return 'In Progress';
    default:
      return 'To Do';
  }
}

/// Ports app/(admin)/tasks.tsx — admin sees every task, no per-item status
/// toggle (unlike the kiosk task list).
class AdminTasksScreen extends StatefulWidget {
  const AdminTasksScreen({super.key});

  @override
  State<AdminTasksScreen> createState() => _AdminTasksScreenState();
}

class _AdminTasksScreenState extends State<AdminTasksScreen> {
  List<Map<String, dynamic>> _tasks = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchTasks();
    if (!mounted) return;
    setState(() {
      _tasks = res;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            const DetailHeader(title: 'Task Management'),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: PillButton(
                label: '+ Assign New Task',
                onPressed: () => showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (ctx) => _AssignTaskSheet(onCreated: _load, accentColor: colors.accent),
                ),
                accentColor: colors.accent,
              ),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: colors.accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: _tasks.length,
                        itemBuilder: (context, i) {
                          final t = _tasks[i];
                          final status = t['status']?.toString() ?? 'PENDING';
                          return ListRow(
                            icon: status == 'DONE' ? Icons.check_circle_outline : (status == 'IN_PROGRESS' ? Icons.autorenew : Icons.radio_button_unchecked),
                            iconColor: _taskIconColor(context, status),
                            title: t['title']?.toString() ?? '',
                            subtitle: t['description']?.toString(),
                            statusPill: StatusPill(label: _taskStatusLabel(status), color: _taskIconColor(context, status)),
                            chevron: false,
                          );
                        },
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AssignTaskSheet extends StatefulWidget {
  final VoidCallback onCreated;
  final Color accentColor;
  const _AssignTaskSheet({required this.onCreated, required this.accentColor});

  @override
  State<_AssignTaskSheet> createState() => _AssignTaskSheetState();
}

class _AssignTaskSheetState extends State<_AssignTaskSheet> {
  final _title = TextEditingController();
  final _description = TextEditingController();
  List<Map<String, dynamic>> _agents = [];
  String? _selectedAgentId;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _loadAgents();
  }

  Future<void> _loadAgents() async {
    final res = await BackendAPI.fetchUsers(role: 'AGENT');
    if (!mounted) return;
    setState(() {
      _agents = List<Map<String, dynamic>>.from(res['items'] ?? []);
      if (_agents.isNotEmpty) _selectedAgentId = _agents.first['id'].toString();
    });
  }

  Future<void> _submit() async {
    final profile = context.read<AuthProvider>().profile;
    if (_title.text.trim().isEmpty || _selectedAgentId == null || profile == null) return;
    setState(() => _busy = true);
    await BackendAPI.createTask({
      'title': _title.text.trim(),
      'description': _description.text.trim(),
      'assignedToUserId': _selectedAgentId,
      'assignedByUserId': profile.id,
    });
    widget.onCreated();
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final canAssign = _title.text.trim().isNotEmpty && _selectedAgentId != null;
    return StatefulBuilder(
      builder: (context, setModalState) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
        child: Container(
          constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.85),
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
          decoration: BoxDecoration(color: colors.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(24))),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Assign New Task', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 16),
                Text('Title', style: TextStyle(color: colors.subtle, fontSize: 12)),
                const SizedBox(height: 4),
                TextField(
                  controller: _title,
                  onChanged: (_) => setModalState(() {}),
                  style: TextStyle(color: colors.text, fontSize: 14),
                  decoration: InputDecoration(
                    filled: true,
                    fillColor: colors.surface2,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
                  ),
                ),
                const SizedBox(height: 10),
                Text('Description', style: TextStyle(color: colors.subtle, fontSize: 12)),
                const SizedBox(height: 4),
                TextField(
                  controller: _description,
                  maxLines: 3,
                  style: TextStyle(color: colors.text, fontSize: 14),
                  decoration: InputDecoration(
                    filled: true,
                    fillColor: colors.surface2,
                    contentPadding: const EdgeInsets.all(12),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
                  ),
                ),
                const SizedBox(height: 12),
                Text('Assign To', style: TextStyle(color: colors.subtle, fontSize: 12)),
                const SizedBox(height: 8),
                HorizontalCardRow(
                  children: [
                    for (final a in _agents)
                      GestureDetector(
                        onTap: () => setModalState(() => _selectedAgentId = a['id'].toString()),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                          decoration: BoxDecoration(
                            color: _selectedAgentId == a['id'].toString() ? widget.accentColor : colors.surface2,
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: colors.border),
                          ),
                          child: Text(
                            a['name']?.toString() ?? '',
                            style: TextStyle(color: _selectedAgentId == a['id'].toString() ? colors.onAccent : colors.text, fontSize: 12, fontWeight: FontWeight.w600),
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 20),
                PillButton(label: 'Assign Task', onPressed: canAssign ? _submit : null, busy: _busy, disabled: !canAssign, accentColor: widget.accentColor),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
