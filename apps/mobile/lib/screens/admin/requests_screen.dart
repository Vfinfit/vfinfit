import 'package:flutter/material.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/list_row.dart';
import '../../widgets/screen_header.dart';

const _statusFilters = ['ALL', 'PENDING', 'PROCESSING', 'COMPLETED', 'REJECTED'];
const _updateStatuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'REJECTED'];

/// Ports app/(admin)/requests.tsx.
class AdminRequestsScreen extends StatefulWidget {
  const AdminRequestsScreen({super.key});

  @override
  State<AdminRequestsScreen> createState() => _AdminRequestsScreenState();
}

class _AdminRequestsScreenState extends State<AdminRequestsScreen> {
  String _filter = 'ALL';
  List<Map<String, dynamic>> _requests = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchRequests(_filter == 'ALL' ? null : _filter);
    if (!mounted) return;
    setState(() {
      _requests = res;
      _loading = false;
    });
  }

  void _openDetail(Map<String, dynamic> req) {
    final accent = roleColor(AppRole.admin, Theme.of(context).brightness);
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _RequestDetailSheet(request: req, accentColor: accent, onChanged: _load),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.admin, Theme.of(context).brightness);
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(title: 'Service Requests', accentColor: accent),
            SizedBox(
              height: 40,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                children: [
                  for (final f in _statusFilters)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(f, style: const TextStyle(fontSize: 11)),
                        selected: _filter == f,
                        selectedColor: accent,
                        labelStyle: TextStyle(color: _filter == f ? colors.onAccent : colors.text),
                        backgroundColor: colors.surface2,
                        onSelected: (_) {
                          setState(() => _filter = f);
                          _load();
                        },
                      ),
                    ),
                ],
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
                        itemCount: _requests.length,
                        itemBuilder: (context, i) {
                          final r = _requests[i];
                          return ListRow(
                            icon: Icons.description_outlined,
                            iconColor: accent,
                            title: r['serviceName']?.toString() ?? '',
                            subtitle: '${r['customerName']} · ${r['submittedByKiosk'] ?? 'Direct'}',
                            statusPill: StatusPill(label: statusLabel(r['status']?.toString() ?? ''), color: statusColor(context, r['status']?.toString() ?? '')),
                            onPress: () => _openDetail(r),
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

class _RequestDetailSheet extends StatefulWidget {
  final Map<String, dynamic> request;
  final Color accentColor;
  final VoidCallback onChanged;
  const _RequestDetailSheet({required this.request, required this.accentColor, required this.onChanged});

  @override
  State<_RequestDetailSheet> createState() => _RequestDetailSheetState();
}

class _RequestDetailSheetState extends State<_RequestDetailSheet> {
  final _note = TextEditingController();
  bool _busy = false;

  Future<void> _updateStatus(String status) async {
    setState(() => _busy = true);
    await BackendAPI.updateRequestStatus(widget.request['id'].toString(), status, notes: _note.text.trim());
    widget.onChanged();
    if (mounted) Navigator.of(context).pop();
  }

  Future<void> _reviewDoc(String docId, String status) async {
    await BackendAPI.reviewDocument(docId, status);
    widget.onChanged();
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final req = widget.request;
    final documents = List<Map<String, dynamic>>.from(req['documents'] ?? []);

    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.85),
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
        decoration: BoxDecoration(color: colors.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(24))),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('#${req['id']}', style: TextStyle(color: colors.muted, fontSize: 11)),
              Text(req['serviceName']?.toString() ?? '', style: TextStyle(color: colors.text, fontSize: 17, fontWeight: FontWeight.bold)),
              Text(req['createdAt']?.toString() ?? '', style: TextStyle(color: colors.subtle, fontSize: 12)),
              const SizedBox(height: 16),
              Text('Submitted Documents', style: TextStyle(color: colors.text, fontSize: 14, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              for (final d in documents)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Row(
                    children: [
                      Expanded(
                        child: ListRow(
                          icon: Icons.insert_drive_file_outlined,
                          iconColor: widget.accentColor,
                          title: d['name']?.toString() ?? '',
                          statusPill: StatusPill(label: statusLabel(d['status']?.toString() ?? ''), color: statusColor(context, d['status']?.toString() ?? '')),
                          chevron: false,
                        ),
                      ),
                      IconButton(icon: Icon(Icons.check_circle_outline, color: colors.success, size: 20), onPressed: () => _reviewDoc(d['id'].toString(), 'APPROVED')),
                      IconButton(icon: Icon(Icons.cancel_outlined, color: colors.danger, size: 20), onPressed: () => _reviewDoc(d['id'].toString(), 'REJECTED')),
                    ],
                  ),
                ),
              const SizedBox(height: 16),
              Text('Update Workflow Status', style: TextStyle(color: colors.text, fontSize: 14, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final s in _updateStatuses)
                    GestureDetector(
                      onTap: _busy ? null : () => _updateStatus(s),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                        decoration: BoxDecoration(color: statusColor(context, s).withValues(alpha: 0.15), borderRadius: BorderRadius.circular(999)),
                        child: Text(s, style: TextStyle(color: statusColor(context, s), fontSize: 12, fontWeight: FontWeight.bold)),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 16),
              Text('Add Internal Processing Note', style: TextStyle(color: colors.text, fontSize: 14, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              TextField(
                controller: _note,
                maxLines: 3,
                style: TextStyle(color: colors.text, fontSize: 13),
                decoration: InputDecoration(
                  filled: true,
                  fillColor: colors.surface2,
                  contentPadding: const EdgeInsets.all(12),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
                  hintText: 'Attach a note along with the next status change…',
                  hintStyle: TextStyle(color: colors.muted, fontSize: 12),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
