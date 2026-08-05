import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../data/api_client.dart';
import '../../data/supabase_client.dart';
import '../../state/auth_provider.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';
import '../../widgets/horizontal_card_row.dart';
import '../../widgets/list_row.dart';
import '../../widgets/pill_button.dart';

const _statusCycle = ['todo', 'in_progress', 'done'];

Color _statusIconColor(BuildContext context, String status) {
  final colors = context.colors;
  switch (status) {
    case 'done':
      return colors.success;
    case 'in_progress':
      return roleColor(AppRole.kiosk, Theme.of(context).brightness);
    default:
      return colors.warning;
  }
}

String _statusLabel(String status) {
  switch (status) {
    case 'done':
      return 'Done';
    case 'in_progress':
      return 'In Progress';
    default:
      return 'To Do';
  }
}

/// Ports app/(kiosk)/tasks.tsx — tap a task row to cycle todo -> in_progress
/// -> done; "Submit Today's Progress Report" opens an attachment + task-link
/// picker. The original had a bug (used `supabase.storage` without an
/// import, would throw at runtime on attachment upload) — fixed here by
/// properly importing the Supabase client.
class KioskTasksScreen extends StatefulWidget {
  const KioskTasksScreen({super.key});

  @override
  State<KioskTasksScreen> createState() => _KioskTasksScreenState();
}

class _KioskTasksScreenState extends State<KioskTasksScreen> {
  List<Map<String, dynamic>> _tasks = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    final profile = context.read<AuthProvider>().profile;
    if (profile == null) return;
    setState(() => _loading = true);
    final res = await BackendAPI.fetchTasks(profile.id);
    if (!mounted) return;
    setState(() {
      _tasks = res;
      _loading = false;
    });
  }

  Future<void> _cycleStatus(Map<String, dynamic> task) async {
    final current = task['status']?.toString() ?? 'todo';
    final next = _statusCycle[(_statusCycle.indexOf(current) + 1) % _statusCycle.length];
    setState(() => task['status'] = next);
    await BackendAPI.updateTaskStatus(task['id'].toString(), next);
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.kiosk, Theme.of(context).brightness);
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            const DetailHeader(title: 'My Tasks'),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: PillButton(
                label: "Submit Today's Progress Report",
                accentColor: accent,
                onPressed: () => showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (ctx) => _ReportSheet(tasks: _tasks, accentColor: accent),
                ),
              ),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: _tasks.length,
                        itemBuilder: (context, i) {
                          final t = _tasks[i];
                          final status = t['status']?.toString() ?? 'todo';
                          return ListRow(
                            icon: status == 'done' ? Icons.check_circle_outline : (status == 'in_progress' ? Icons.autorenew : Icons.radio_button_unchecked),
                            iconColor: _statusIconColor(context, status),
                            title: t['title']?.toString() ?? '',
                            subtitle: t['description']?.toString(),
                            statusPill: StatusPill(label: _statusLabel(status), color: _statusIconColor(context, status)),
                            chevron: false,
                            onPress: () => _cycleStatus(t),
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

class _ReportSheet extends StatefulWidget {
  final List<Map<String, dynamic>> tasks;
  final Color accentColor;
  const _ReportSheet({required this.tasks, required this.accentColor});

  @override
  State<_ReportSheet> createState() => _ReportSheetState();
}

class _ReportSheetState extends State<_ReportSheet> {
  final _summary = TextEditingController();
  String? _linkedTaskId;
  PlatformFile? _attachment;
  bool _busy = false;

  Future<void> _pickAttachment() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['jpg', 'jpeg', 'png', 'pdf'],
      withData: true,
    );
    if (result != null && result.files.isNotEmpty) setState(() => _attachment = result.files.first);
  }

  Future<void> _submit() async {
    if (_summary.text.trim().isEmpty) return;
    final profile = context.read<AuthProvider>().profile;
    if (profile == null) return;
    setState(() => _busy = true);

    String? attachmentUrl;
    if (_attachment != null && _attachment!.bytes != null) {
      final path = '${profile.id}/${DateTime.now().millisecondsSinceEpoch}_${_attachment!.name}';
      try {
        await supabase.storage.from('progress-reports').uploadBinary(path, _attachment!.bytes!);
        attachmentUrl = path;
      } catch (_) {
        // non-fatal — report still submits without the attachment
      }
    }

    await BackendAPI.submitDailyReport({
      'employeeUserId': profile.id,
      'taskId': _linkedTaskId,
      'reportDate': DateTime.now().toIso8601String().split('T').first,
      'summary': _summary.text.trim(),
      'attachmentUrl': attachmentUrl,
      'updatedAt': DateTime.now().toIso8601String(),
    });

    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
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
              Text("Submit Today's Progress Report", style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              Text('Summary', style: TextStyle(color: colors.subtle, fontSize: 12)),
              const SizedBox(height: 4),
              TextField(
                controller: _summary,
                maxLines: 4,
                style: TextStyle(color: colors.text, fontSize: 14),
                decoration: InputDecoration(
                  filled: true,
                  fillColor: colors.surface2,
                  contentPadding: const EdgeInsets.all(12),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
                ),
              ),
              const SizedBox(height: 12),
              Text('Link to a task (optional)', style: TextStyle(color: colors.subtle, fontSize: 12)),
              const SizedBox(height: 8),
              HorizontalCardRow(
                children: [
                  GestureDetector(
                    onTap: () => setState(() => _linkedTaskId = null),
                    child: _chip(colors, 'General', _linkedTaskId == null),
                  ),
                  for (final t in widget.tasks)
                    GestureDetector(
                      onTap: () => setState(() => _linkedTaskId = t['id'].toString()),
                      child: _chip(colors, t['title']?.toString() ?? '', _linkedTaskId == t['id'].toString()),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              GestureDetector(
                onTap: _pickAttachment,
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: colors.surface2, borderRadius: BorderRadius.circular(12), border: Border.all(color: colors.border)),
                  child: Row(
                    children: [
                      Icon(Icons.attach_file, color: widget.accentColor, size: 18),
                      const SizedBox(width: 8),
                      Expanded(child: Text(_attachment?.name ?? 'No attachment', style: TextStyle(color: colors.muted, fontSize: 12), overflow: TextOverflow.ellipsis)),
                      Text(_attachment != null ? 'Change' : 'Attach', style: TextStyle(color: widget.accentColor, fontSize: 12, fontWeight: FontWeight.bold)),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              PillButton(label: 'Submit Report', onPressed: _submit, busy: _busy, accentColor: widget.accentColor),
            ],
          ),
        ),
      ),
    );
  }

  Widget _chip(AppColors colors, String label, bool selected) {
    return Container(
      margin: const EdgeInsets.only(right: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: selected ? widget.accentColor : colors.surface2,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: colors.border),
      ),
      child: Text(label, style: TextStyle(color: selected ? colors.onAccent : colors.text, fontSize: 12, fontWeight: FontWeight.w600)),
    );
  }
}
