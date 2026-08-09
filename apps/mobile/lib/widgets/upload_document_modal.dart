import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import '../data/storage_service.dart';
import '../theme/theme_provider.dart';
import 'pill_button.dart';

class UploadTarget {
  final String id;
  final String label;
  final String status;
  UploadTarget({required this.id, required this.label, required this.status});
}

const _generalTargetId = '__general__';

/// Ports components/UploadDocumentModal.tsx — file picker restricted to
/// jpg/png/pdf, "attach to" a specific request or the synthetic "General"
/// bucket. Used identically by admin & kiosk customer-detail screens.
Future<void> showUploadDocumentModal(
  BuildContext context, {
  required String customerId,
  required List<UploadTarget> targets,
  required VoidCallback onUploaded,
  Color? accentColor,
}) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _UploadSheet(customerId: customerId, targets: targets, onUploaded: onUploaded, accentColor: accentColor),
  );
}

class _UploadSheet extends StatefulWidget {
  final String customerId;
  final List<UploadTarget> targets;
  final VoidCallback onUploaded;
  final Color? accentColor;
  const _UploadSheet({required this.customerId, required this.targets, required this.onUploaded, this.accentColor});

  @override
  State<_UploadSheet> createState() => _UploadSheetState();
}

class _UploadSheetState extends State<_UploadSheet> {
  String _selectedTargetId = _generalTargetId;
  PlatformFile? _file;
  bool _busy = false;
  String? _error;

  Future<void> _pickFile() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['jpg', 'jpeg', 'png', 'pdf', 'heic', 'heif'],
      withData: true,
    );
    if (result != null && result.files.isNotEmpty) {
      setState(() => _file = result.files.first);
    }
  }

  String _mimeTypeFor(String? ext) {
    switch (ext?.toLowerCase()) {
      case 'png':
        return 'image/png';
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      default:
        return 'application/pdf';
    }
  }

  Future<void> _submit() async {
    if (_file == null || _file!.bytes == null) {
      setState(() => _error = 'Choose a file first.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });

    String? serviceRequestId = _selectedTargetId == _generalTargetId ? null : _selectedTargetId;
    if (serviceRequestId == null) {
      serviceRequestId = await StorageService.getOrCreateGeneralServiceRequest(widget.customerId);
      if (serviceRequestId == null) {
        setState(() {
          _busy = false;
          _error = '"General Document Upload" service type is not set up.';
        });
        return;
      }
    }

    final result = await StorageService.uploadCustomerDocument(
      customerId: widget.customerId,
      serviceRequestId: serviceRequestId,
      bytes: _file!.bytes!,
      fileName: _file!.name,
      mimeType: _mimeTypeFor(_file!.extension),
    );

    if (!mounted) return;
    if (result.ok) {
      widget.onUploaded();
      Navigator.of(context).pop();
    } else {
      setState(() {
        _busy = false;
        _error = result.error ?? 'Upload failed.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = widget.accentColor ?? colors.accent;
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
              Text('Upload Document', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(_error!, style: TextStyle(color: colors.danger, fontSize: 12))),
              GestureDetector(
                onTap: _pickFile,
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: colors.surface2,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: colors.border, style: BorderStyle.solid),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.attach_file, color: accent),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          _file?.name ?? 'Choose a file (jpg, png, pdf)',
                          style: TextStyle(color: _file != null ? colors.text : colors.muted, fontSize: 13),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      Text(_file != null ? 'Change' : 'Attach', style: TextStyle(color: accent, fontSize: 12, fontWeight: FontWeight.bold)),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text('Attach to', style: TextStyle(color: colors.subtle, fontSize: 12)),
              const SizedBox(height: 8),
              _targetRow(colors, accent, _generalTargetId, 'General (no specific request)', ''),
              for (final t in widget.targets) _targetRow(colors, accent, t.id, t.label, t.status),
              const SizedBox(height: 20),
              PillButton(label: 'Upload', onPressed: _submit, busy: _busy, accentColor: accent),
            ],
          ),
        ),
      ),
    );
  }

  Widget _targetRow(AppColors colors, Color accent, String id, String label, String status) {
    final selected = _selectedTargetId == id;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: GestureDetector(
        onTap: () => setState(() => _selectedTargetId = id),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          decoration: BoxDecoration(
            color: colors.surface2,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: selected ? accent : colors.border, width: selected ? 1.5 : 1),
          ),
          child: Row(
            children: [
              Expanded(child: Text(label, style: TextStyle(color: colors.text, fontSize: 13))),
              if (status.isNotEmpty) Text(status, style: TextStyle(color: colors.subtle, fontSize: 11)),
            ],
          ),
        ),
      ),
    );
  }
}
