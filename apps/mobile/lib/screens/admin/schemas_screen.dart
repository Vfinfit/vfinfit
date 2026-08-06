import 'package:flutter/material.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';
import '../../widgets/pill_button.dart';

/// Ports app/(admin)/schemas.tsx.
class AdminSchemasScreen extends StatefulWidget {
  const AdminSchemasScreen({super.key});

  @override
  State<AdminSchemasScreen> createState() => _AdminSchemasScreenState();
}

class _AdminSchemasScreenState extends State<AdminSchemasScreen> {
  List<Map<String, dynamic>> _schemas = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchSchemas();
    if (!mounted) return;
    setState(() {
      _schemas = res;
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
            Row(
              children: [
                const DetailHeader(title: 'Document Schemas'),
                const Spacer(),
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: IconButton(
                    icon: Icon(Icons.add_circle_outline, color: colors.accent),
                    onPressed: () => showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      backgroundColor: Colors.transparent,
                      builder: (ctx) => _SchemaFormSheet(onCreated: _load, accentColor: colors.accent),
                    ),
                  ),
                ),
              ],
            ),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: colors.accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _schemas.length,
                        itemBuilder: (context, i) {
                          final s = _schemas[i];
                          final fields = List<Map<String, dynamic>>.from(s['fields'] ?? []);
                          return Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: colors.border)),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(s['name']?.toString() ?? '', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14)),
                                Text(s['documentType']?.toString() ?? '', style: TextStyle(color: colors.subtle, fontSize: 12)),
                                const SizedBox(height: 10),
                                Container(
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(color: colors.surface2, borderRadius: BorderRadius.circular(10)),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text('FORM FIELDS & INPUT TYPES', style: TextStyle(color: colors.muted, fontSize: 9, fontWeight: FontWeight.bold)),
                                      const SizedBox(height: 6),
                                      for (final f in fields)
                                        Padding(
                                          padding: const EdgeInsets.symmetric(vertical: 2),
                                          child: Row(
                                            children: [
                                              Expanded(child: Text(f['name']?.toString() ?? '', style: TextStyle(color: colors.text, fontSize: 12))),
                                              Container(
                                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                decoration: BoxDecoration(color: colors.accentSoft, borderRadius: BorderRadius.circular(6)),
                                                child: Text(f['type']?.toString() ?? '', style: TextStyle(color: colors.accent, fontSize: 9, fontWeight: FontWeight.bold)),
                                              ),
                                              if (f['required'] == true) ...[
                                                const SizedBox(width: 6),
                                                Text('(Required)', style: TextStyle(color: colors.danger, fontSize: 9)),
                                              ],
                                            ],
                                          ),
                                        ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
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

class _SchemaFormSheet extends StatefulWidget {
  final VoidCallback onCreated;
  final Color accentColor;
  const _SchemaFormSheet({required this.onCreated, required this.accentColor});

  @override
  State<_SchemaFormSheet> createState() => _SchemaFormSheetState();
}

class _SchemaFormSheetState extends State<_SchemaFormSheet> {
  final _name = TextEditingController();
  final _docType = TextEditingController();
  final _fieldName = TextEditingController();
  bool _busy = false;

  Future<void> _submit() async {
    if (_name.text.trim().isEmpty || _docType.text.trim().isEmpty || _fieldName.text.trim().isEmpty) return;
    setState(() => _busy = true);
    await BackendAPI.createSchema({
      'name': _name.text.trim(),
      'documentType': _docType.text.trim(),
      'fields': [
        {'name': _fieldName.text.trim(), 'type': 'FILE', 'required': true}
      ],
    });
    widget.onCreated();
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
        decoration: BoxDecoration(color: colors.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(24))),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('New Document Schema', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            _field(colors, 'Schema Name', _name),
            const SizedBox(height: 10),
            _field(colors, 'Document Type Enum', _docType),
            const SizedBox(height: 10),
            _field(colors, 'Primary Field Name', _fieldName),
            const SizedBox(height: 20),
            PillButton(label: 'Create Schema', onPressed: _submit, busy: _busy, accentColor: widget.accentColor),
          ],
        ),
      ),
    );
  }

  Widget _field(AppColors colors, String label, TextEditingController controller) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(color: colors.subtle, fontSize: 12)),
        const SizedBox(height: 4),
        TextField(
          controller: controller,
          style: TextStyle(color: colors.text, fontSize: 14),
          decoration: InputDecoration(
            filled: true,
            fillColor: colors.surface2,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
          ),
        ),
      ],
    );
  }
}
