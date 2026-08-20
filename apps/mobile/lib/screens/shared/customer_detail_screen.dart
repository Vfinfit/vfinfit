import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../data/api_client.dart';
import '../../data/storage_service.dart';
import '../../data/invoice_service.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';
import '../../widgets/list_row.dart';
import '../../widgets/rename_document_modal.dart';
import '../../widgets/upload_document_modal.dart';

/// Ports app/(admin)/customers/[id].tsx and app/(kiosk)/customers/[id].tsx —
/// byte-identical in the original except role accent color, so shared here.
class CustomerDetailScreen extends StatefulWidget {
  final AppRole role;
  final String customerId;
  final String? name;
  const CustomerDetailScreen({super.key, required this.role, required this.customerId, this.name});

  @override
  State<CustomerDetailScreen> createState() => _CustomerDetailScreenState();
}

class _CustomerDetailScreenState extends State<CustomerDetailScreen> {
  Map<String, dynamic>? _customer;
  List<Map<String, dynamic>> _requests = [];
  List<Map<String, dynamic>> _payments = [];
  List<Map<String, dynamic>> _documents = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final detail = await BackendAPI.fetchCustomerDetail(widget.customerId);
    if (!mounted) return;
    setState(() {
      _customer = detail['customer'] as Map<String, dynamic>?;
      _requests = List<Map<String, dynamic>>.from(detail['requests'] ?? []);
      _payments = List<Map<String, dynamic>>.from(detail['payments'] ?? []);
      _documents = List<Map<String, dynamic>>.from(detail['documents'] ?? []);
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(widget.role, Theme.of(context).brightness);
    final name = _customer?['name'] as String? ?? widget.name ?? 'Customer';
    final email = _customer?['email'] as String? ?? '';

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            DetailHeader(title: name, subtitle: email),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
                        children: [
                          _contactCard(colors),
                          const SizedBox(height: 12),
                          ElevatedButton.icon(
                            onPressed: () {
                              final phone = _customer?['phone']?.toString() ?? 'Unknown';
                              context.push(
                                '${GoRouterState.of(context).matchedLocation}/invoice',
                                extra: {
                                  'name': name,
                                  'email': email,
                                  'phone': phone,
                                  'invoiceNo': 'INV-${DateTime.now().millisecondsSinceEpoch}',
                                  'items': _requests
                                      .map((r) => InvoiceItem(r['serviceName']?.toString() ?? 'Service', (r['amount'] as num?)?.toDouble() ?? 0.0))
                                      .toList(),
                                  'paidAmount': _payments
                                      .where((p) => p['status'] == 'COMPLETED')
                                      .fold(0.0, (sum, p) => sum + ((p['amount'] as num?)?.toDouble() ?? 0.0)),
                                },
                              );
                            },
                            icon: const Icon(Icons.receipt_long),
                            label: const Text('Generate Invoice PDF'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: accent,
                              foregroundColor: Colors.white,
                              minimumSize: const Size(double.infinity, 48),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            ),
                          ),
                          const SizedBox(height: 20),
                          _sectionHeader('Service Requests', colors),
                          if (_requests.isEmpty) _empty('No service requests yet.', colors),
                          for (final r in _requests)
                            ListRow(
                              icon: Icons.description_outlined,
                              iconColor: accent,
                              title: r['serviceName']?.toString() ?? 'Service',
                              subtitle: r['createdAt']?.toString(),
                              statusPill: StatusPill(label: statusLabel(r['status']?.toString() ?? ''), color: statusColor(context, r['status']?.toString() ?? '')),
                              chevron: false,
                            ),
                          const SizedBox(height: 20),
                          _sectionHeader('Payments', colors),
                          if (_payments.isEmpty) _empty('No payments recorded.', colors),
                          for (final p in _payments)
                            ListRow(
                              icon: Icons.payments_outlined,
                              iconColor: colors.success,
                              title: '₹${p['amount']}',
                              subtitle: p['method']?.toString(),
                              statusPill: StatusPill(
                                label: statusLabel(p['status']?.toString() ?? ''),
                                color: p['status'] == 'COMPLETED' ? colors.success : colors.warning,
                              ),
                              chevron: false,
                            ),
                          const SizedBox(height: 20),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('Documents', style: TextStyle(color: colors.text, fontSize: 15, fontWeight: FontWeight.bold)),
                              TextButton.icon(
                                onPressed: () => showUploadDocumentModal(
                                  context,
                                  customerId: widget.customerId,
                                  targets: _requests
                                      .map((r) => UploadTarget(id: r['id'].toString(), label: r['serviceName']?.toString() ?? '', status: r['status']?.toString() ?? ''))
                                      .toList(),
                                  onUploaded: _load,
                                  accentColor: accent,
                                ),
                                icon: Icon(Icons.upload_file, size: 16, color: accent),
                                label: Text('Upload', style: TextStyle(color: accent, fontSize: 12, fontWeight: FontWeight.bold)),
                              ),
                            ],
                          ),
                          if (_documents.isEmpty) _empty('No documents uploaded.', colors),
                          for (final d in _documents) _documentRow(d, colors, accent),
                        ],
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _documentRow(Map<String, dynamic> d, AppColors colors, Color accent) {
    final fieldValueId = d['id']?.toString() ?? '';
    final fileName = d['fileName']?.toString() ?? 'Document';
    final docTypeName = d['documentType']?['name']?.toString() ?? '';
    final status = d['status']?.toString() ?? '';
    final fileUrl = d['fileUrl']?.toString();
    final isImage = fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.jpeg') || fileName.toLowerCase().endsWith('.png');

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(
            child: ListRow(
              icon: isImage ? Icons.image_outlined : Icons.insert_drive_file_outlined,
              iconColor: accent,
              title: fileName,
              subtitle: docTypeName,
              statusPill: StatusPill(label: statusLabel(status), color: statusColor(context, status)),
              chevron: false,
              onPress: fileUrl != null
                  ? () async {
                      final signed = await StorageService.signDocumentUrl(fileUrl);
                      if (signed != null) {
                        if (isImage) {
                          _showInAppPreview(signed);
                        } else {
                          await launchUrl(Uri.parse(signed), mode: LaunchMode.externalApplication);
                        }
                      }
                    }
                  : null,
            ),
          ),
          IconButton(
            icon: Icon(Icons.edit_outlined, size: 18, color: colors.muted),
            onPressed: () => showRenameDocumentModal(
              context,
              fieldValueId: fieldValueId,
              currentName: fileName,
              onRenamed: _load,
              accentColor: accent,
            ),
          ),
          IconButton(
            icon: Icon(Icons.download_outlined, size: 18, color: colors.muted),
            onPressed: fileUrl != null
                ? () async {
                    final signed = await StorageService.signDocumentUrl(fileUrl);
                    if (signed != null) await launchUrl(Uri.parse(signed), mode: LaunchMode.externalApplication);
                  }
                : null,
          ),
        ],
      ),
    );
  }

  void _showInAppPreview(String url) {
    showDialog(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Align(
              alignment: Alignment.centerRight,
              child: IconButton(icon: const Icon(Icons.close, color: Colors.white), onPressed: () => Navigator.pop(ctx)),
            ),
            ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: Image.network(url, fit: BoxFit.contain),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionHeader(String text, AppColors colors) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(text, style: TextStyle(color: colors.text, fontSize: 15, fontWeight: FontWeight.bold)),
      );

  Widget _empty(String text, AppColors colors) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Text(text, style: TextStyle(color: colors.muted, fontSize: 12)),
      );

  Widget _contactCard(AppColors colors) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: colors.border)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _kv(colors, 'Phone', _customer?['phone']?.toString() ?? '—'),
          _kv(colors, 'Source', _customer?['referralSource']?.toString() ?? '—'),
          _kv(colors, 'Customer Since', _customer?['createdAt']?.toString() ?? '—'),
        ],
      ),
    );
  }

  Widget _kv(AppColors colors, String k, String v) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(k, style: TextStyle(color: colors.subtle, fontSize: 12)),
            Text(v, style: TextStyle(color: colors.text, fontSize: 12, fontWeight: FontWeight.w600)),
          ],
        ),
      );
}
