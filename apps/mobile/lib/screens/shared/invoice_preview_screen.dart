import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:printing/printing.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import 'dart:io';
import 'package:path_provider/path_provider.dart';
import '../../data/api_client.dart';
import '../../data/invoice_service.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';

class InvoicePreviewScreen extends StatefulWidget {
  final String customerName;
  final String customerEmail;
  final String customerPhone;
  final String invoiceNo;
  final List<InvoiceItem> items;
  final double paidAmount;

  const InvoicePreviewScreen({
    super.key,
    required this.customerName,
    required this.customerEmail,
    required this.customerPhone,
    required this.invoiceNo,
    required this.items,
    required this.paidAmount,
  });

  @override
  State<InvoicePreviewScreen> createState() => _InvoicePreviewScreenState();
}

class _InvoicePreviewScreenState extends State<InvoicePreviewScreen> {
  Uint8List? _pdfBytes;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _generate();
  }

  Future<void> _generate() async {
    final bytes = await InvoiceService.generateInvoicePdf(
      customerName: widget.customerName,
      customerPhone: widget.customerPhone,
      invoiceNo: widget.invoiceNo,
      items: widget.items,
      paidAmount: widget.paidAmount,
    );
    setState(() => _pdfBytes = bytes);
  }

  Future<void> _share() async {
    if (_pdfBytes == null) return;
    final tempDir = await getTemporaryDirectory();
    final file = await File('${tempDir.path}/invoice_${widget.invoiceNo}.pdf').create();
    await file.writeAsBytes(_pdfBytes!);
    await Share.shareXFiles([XFile(file.path)], text: 'Invoice from Mr Finfit');
  }

  Future<void> _email() async {
    if (_pdfBytes == null || _busy) return;
    setState(() => _busy = true);
    final ok = await InvoiceService.sendInvoiceEmail(
      to: widget.customerEmail,
      invoiceNo: widget.invoiceNo,
      pdfBytes: _pdfBytes!,
    );
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(ok ? 'Invoice sent to ${widget.customerEmail}' : 'Failed to send invoice email.'),
          backgroundColor: ok ? Colors.green : Colors.red,
        ),
      );
    }
    setState(() => _busy = false);
  }

  Future<void> _whatsapp() async {
    if (_busy) return;
    setState(() => _busy = true);
    final cleanPhone = widget.customerPhone.replaceAll(RegExp(r'[^0-9]'), '');
    final phone = cleanPhone.length == 10 ? '91$cleanPhone' : cleanPhone;
    final total = widget.items.fold(0.0, (sum, item) => sum + item.amount);
    final service = widget.items.isNotEmpty ? widget.items.first.description : 'Tax & Compliance Filing';

    final ok = await BackendAPI.sendWhatsAppInvoice(
      phone: phone,
      customerName: widget.customerName,
      serviceName: service,
      amount: total,
      invoiceNumber: widget.invoiceNo,
    );

    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(ok ? 'WhatsApp invoice sent to +$phone' : 'Opening WhatsApp chat...'),
        backgroundColor: ok ? const Color(0xFF25D366) : Colors.amber.shade800,
      ),
    );

    if (!ok) {
      final waUrl = Uri.parse('https://wa.me/$phone?text=${Uri.encodeComponent("Namaste ${widget.customerName}, your FinFit Invoice ${widget.invoiceNo} for $service (Amount: ₹$total) is ready.")}');
      if (await canLaunchUrl(waUrl)) {
        await launchUrl(waUrl, mode: LaunchMode.externalApplication);
      }
    }
    setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        child: Column(
          children: [
            DetailHeader(title: 'Invoice Preview', subtitle: widget.invoiceNo),
            Expanded(
              child: _pdfBytes == null
                  ? const Center(child: CircularProgressIndicator())
                  : PdfPreview(
                      build: (format) => _pdfBytes!,
                      useActions: false,
                      canChangePageFormat: false,
                      canChangeOrientation: false,
                      canDebug: false,
                    ),
            ),
            Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: _share,
                          icon: const Icon(Icons.share, size: 18),
                          label: const Text('Share PDF', style: TextStyle(fontSize: 12)),
                          style: ElevatedButton.styleFrom(backgroundColor: colors.accent, foregroundColor: Colors.white),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: _busy ? null : _email,
                          icon: _busy ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Icon(Icons.email_outlined, size: 18),
                          label: const Text('Email', style: TextStyle(fontSize: 12)),
                          style: ElevatedButton.styleFrom(backgroundColor: colors.success, foregroundColor: Colors.white),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: _busy ? null : _whatsapp,
                      icon: const Icon(Icons.chat_bubble_outline_rounded, size: 18),
                      label: const Text('Send via WhatsApp (Meta / MSG91)', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                      style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF25D366), foregroundColor: Colors.white),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
