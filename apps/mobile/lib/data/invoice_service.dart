import 'dart:convert';
import 'dart:typed_data';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:http/http.dart' as http;
import '../config.dart';
import 'supabase_client.dart';

class InvoiceItem {
  final String description;
  final double amount;
  InvoiceItem(this.description, this.amount);
}

class InvoiceService {
  static Future<Uint8List> generateInvoicePdf({
    required String customerName,
    required String customerPhone,
    required String invoiceNo,
    required List<InvoiceItem> items,
    required double paidAmount,
  }) async {
    final pdf = pw.Document();
    final date = DateTime.now().toIso8601String().split('T').first;

    double subtotal = items.fold(0, (sum, item) => sum + item.amount);
    double gst = subtotal * 0.18;
    double total = subtotal + gst;
    double balance = total - paidAmount;

    final upiUrl = "upi://pay?pa=mrfinfit@payu&pn=MrFinfit&am=$balance&cu=INR";

    pdf.addPage(
      pw.Page(
        build: (pw.Context context) {
          return pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Header(level: 0, child: pw.Text('Mr Finfit - Invoice')),
              pw.SizedBox(height: 20),
              pw.Row(
                mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                children: [
                  pw.Column(
                    crossAxisAlignment: pw.CrossAxisAlignment.start,
                    children: [
                      pw.Text('To: $customerName'),
                      pw.Text('Phone: $customerPhone'),
                    ],
                  ),
                  pw.Column(
                    crossAxisAlignment: pw.CrossAxisAlignment.end,
                    children: [
                      pw.Text('Invoice #: $invoiceNo'),
                      pw.Text('Date: $date'),
                    ],
                  ),
                ],
              ),
              pw.SizedBox(height: 30),
              pw.Table(
                border: pw.TableBorder.all(),
                children: [
                  pw.TableRow(
                    children: [
                      pw.Padding(padding: const pw.EdgeInsets.all(5), child: pw.Text('Description', style: pw.TextStyle(fontWeight: pw.FontWeight.bold))),
                      pw.Padding(padding: const pw.EdgeInsets.all(5), child: pw.Text('Amount', style: pw.TextStyle(fontWeight: pw.FontWeight.bold))),
                    ],
                  ),
                  for (var item in items)
                    pw.TableRow(
                      children: [
                        pw.Padding(padding: const pw.EdgeInsets.all(5), child: pw.Text(item.description)),
                        pw.Padding(padding: const pw.EdgeInsets.all(5), child: pw.Text('Rs. ${item.amount.toStringAsFixed(2)}')),
                      ],
                    ),
                ],
              ),
              pw.SizedBox(height: 20),
              pw.Align(
                alignment: pw.Alignment.centerRight,
                child: pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.end,
                  children: [
                    pw.Text('Subtotal: Rs. ${subtotal.toStringAsFixed(2)}'),
                    pw.Text('GST (18%): Rs. ${gst.toStringAsFixed(2)}'),
                    pw.Divider(),
                    pw.Text('Total: Rs. ${total.toStringAsFixed(2)}', style: pw.TextStyle(fontWeight: pw.FontWeight.bold)),
                    pw.Text('Paid: Rs. ${paidAmount.toStringAsFixed(2)}'),
                    pw.Text('Balance Due: Rs. ${balance.toStringAsFixed(2)}', style: pw.TextStyle(color: PdfColors.red, fontWeight: pw.FontWeight.bold)),
                  ],
                ),
              ),
              pw.SizedBox(height: 40),
              if (balance > 0)
                pw.Column(
                  children: [
                    pw.Text('Scan to Pay Balance via UPI:'),
                    pw.SizedBox(height: 10),
                    pw.BarcodeWidget(
                      barcode: pw.Barcode.qrCode(),
                      data: upiUrl,
                      width: 100,
                      height: 100,
                    ),
                  ],
                ),
            ],
          );
        },
      ),
    );

    return pdf.save();
  }

  static Future<bool> sendInvoiceEmail({
    required String to,
    required String invoiceNo,
    required Uint8List pdfBytes,
  }) async {
    final session = supabase.auth.currentSession;
    try {
      final res = await http.post(
        Uri.parse('${AppConfig.apiBaseUrl}/send-invoice-email'),
        headers: {
          'Content-Type': 'application/json',
          if (session?.accessToken != null) 'Authorization': 'Bearer ${session!.accessToken}',
        },
        body: jsonEncode({
          'to': to,
          'invoiceNo': invoiceNo,
          'pdfBase64': base64Encode(pdfBytes),
        }),
      );
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }
}
