import 'package:flutter/material.dart';
import '../data/storage_service.dart';
import '../theme/theme_provider.dart';
import 'pill_button.dart';

/// Ports components/RenameDocumentModal.tsx.
Future<void> showRenameDocumentModal(
  BuildContext context, {
  required String fieldValueId,
  required String currentName,
  required VoidCallback onRenamed,
  Color? accentColor,
}) {
  return showDialog(
    context: context,
    builder: (ctx) => _RenameDialog(fieldValueId: fieldValueId, currentName: currentName, onRenamed: onRenamed, accentColor: accentColor),
  );
}

class _RenameDialog extends StatefulWidget {
  final String fieldValueId;
  final String currentName;
  final VoidCallback onRenamed;
  final Color? accentColor;
  const _RenameDialog({required this.fieldValueId, required this.currentName, required this.onRenamed, this.accentColor});

  @override
  State<_RenameDialog> createState() => _RenameDialogState();
}

class _RenameDialogState extends State<_RenameDialog> {
  late final _name = TextEditingController(text: widget.currentName);
  bool _busy = false;
  String? _error;

  Future<void> _save() async {
    if (_name.text.trim().isEmpty) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    final ok = await StorageService.renameDocument(widget.fieldValueId, _name.text.trim());
    if (!mounted) return;
    if (ok) {
      widget.onRenamed();
      Navigator.of(context).pop();
    } else {
      setState(() {
        _busy = false;
        _error = 'Could not rename the document.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = widget.accentColor ?? colors.accent;
    return Dialog(
      backgroundColor: colors.surface,
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Rename Document', style: TextStyle(color: colors.text, fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 14),
            TextField(
              controller: _name,
              style: TextStyle(color: colors.text, fontSize: 14),
              decoration: InputDecoration(
                filled: true,
                fillColor: colors.surface2,
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
              ),
            ),
            if (_error != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_error!, style: TextStyle(color: colors.danger, fontSize: 12))),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: PillButton(
                    label: 'Cancel',
                    variant: PillVariant.secondary,
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: PillButton(
                    label: 'Save',
                    onPressed: _name.text.trim().isEmpty ? null : _save,
                    busy: _busy,
                    accentColor: accent,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
