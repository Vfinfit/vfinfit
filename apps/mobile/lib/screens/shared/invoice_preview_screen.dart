import 'package:flutter/material.dart';

/// Simple Bill of Supply preview screen used from Client Invoice tab.
/// Mirrors the desktop `downloadInvoicePDF()` function's output visually.
class InvoicePreviewScreen extends StatelessWidget {
  final Map<String, dynamic> invoice;
  final String customerName;

  const InvoicePreviewScreen({
    super.key,
    required this.invoice,
    required this.customerName,
  });

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const brand = Color(0xFF0F6B5C);

    final invId = invoice['id']?.toString() ?? 'INV-001';
    final srv = invoice['serviceName'] ?? 'Professional Service';
    final total = double.tryParse(invoice['totalAmount']?.toString() ?? '0') ?? 0;
    final subtotal = double.tryParse(invoice['subtotal']?.toString() ?? '0') ?? (total * 0.847);
    final tax = double.tryParse(invoice['taxAmount']?.toString() ?? '0') ?? (total - subtotal);
    final issuedDate = invoice['issuedDate']?.toString() ?? '';
    final status = invoice['status']?.toString() ?? 'PAID';
    final isPaid = status.toUpperCase() == 'PAID';

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      appBar: AppBar(
        backgroundColor: brand,
        foregroundColor: Colors.white,
        title: Text('Bill of Supply – $invId', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
        actions: [
          TextButton.icon(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Preparing PDF for print / save...'), backgroundColor: Color(0xFF00B774)),
              );
            },
            icon: const Icon(Icons.print, color: Colors.white, size: 16),
            label: const Text('Print / PDF', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: brand, width: 2),
            boxShadow: [
              BoxShadow(color: Colors.black.withValues(alpha: 0.08), blurRadius: 16),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Header
              Container(
                padding: const EdgeInsets.all(20),
                decoration: const BoxDecoration(
                  borderRadius: BorderRadius.vertical(top: Radius.circular(10)),
                ),
                child: Column(
                  children: [
                    const Text(
                      'BILL OF SUPPLY',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: brand, letterSpacing: 0.5),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Company Info
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    width: 44,
                                    height: 44,
                                    decoration: BoxDecoration(color: brand, borderRadius: BorderRadius.circular(8)),
                                    child: const Center(
                                      child: Text('VFF', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  const Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text('FINT FIT TAXEX TAX SOLUTION OPC PVT LTD', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: brand)),
                                        Text('54/Bhub 5th Floor, Maurya Lok Complex', style: TextStyle(fontSize: 9.5, color: Color(0xFF475569))),
                                        Text('Bihar, Code: 10 · 9155790632', style: TextStyle(fontSize: 9.5, color: Color(0xFF475569))),
                                        Text('finfitmr@gmail.com', style: TextStyle(fontSize: 9.5, color: Color(0xFF2563EB))),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        // Invoice Details
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            _labelValue('Invoice No.', invId),
                            const SizedBox(height: 4),
                            _labelValue('Invoice Date', issuedDate.isNotEmpty ? issuedDate : 'Online / Instant'),
                            const SizedBox(height: 4),
                            _labelValue('Payment Terms', 'UPI / Online'),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              const Divider(height: 1, color: Color(0xFFE2E8F0)),

              // Buyer / Consignee section
              Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Buyer (Bill to)', style: TextStyle(fontSize: 9.5, color: Color(0xFF6B7686), fontWeight: FontWeight.w700)),
                          const SizedBox(height: 4),
                          Text(customerName, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: navy)),
                          const Text('State: As per KYC on record', style: TextStyle(fontSize: 10, color: Color(0xFF475569))),
                        ],
                      ),
                    ),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          const Text('Dispatch Method', style: TextStyle(fontSize: 9.5, color: Color(0xFF6B7686), fontWeight: FontWeight.w700)),
                          const SizedBox(height: 4),
                          const Text('Digital Delivery', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: navy)),
                          const Text('Destination: Client Portal Vault', style: TextStyle(fontSize: 10, color: Color(0xFF475569))),
                        ],
                      ),
                    ),
                  ],
                ),
              ),

              const Divider(height: 1, color: Color(0xFFE2E8F0)),

              // Items table
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEEF3F1),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: const Row(
                        children: [
                          Expanded(child: Text('Description of Services', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: brand))),
                          SizedBox(width: 8),
                          Text('Qty', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: brand)),
                          SizedBox(width: 16),
                          Text('Amount', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: brand)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(srv, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: navy)),
                          ),
                          const SizedBox(width: 8),
                          const Text('1', style: TextStyle(fontSize: 12, color: navy)),
                          const SizedBox(width: 16),
                          Text('₹${subtotal.toStringAsFixed(2)}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: navy, fontFamily: 'monospace')),
                        ],
                      ),
                    ),
                  ],
                ),
              ),

              const Divider(height: 1, color: Color(0xFFE2E8F0)),

              // Totals
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    _totalRow('Subtotal', '₹${subtotal.toStringAsFixed(2)}', false),
                    const SizedBox(height: 6),
                    _totalRow('GST / Tax (18%)', '₹${tax.toStringAsFixed(2)}', false),
                    const Divider(height: 14, color: Color(0xFFE2E8F0)),
                    _totalRow('GRAND TOTAL', '₹${total.toStringAsFixed(2)}', true),
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: isPaid ? const Color(0xFFECFDF5) : const Color(0xFFFEF3C7),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        isPaid ? '✓ PAYMENT RECEIVED & SETTLED' : 'PAYMENT PENDING',
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: isPaid ? brand : const Color(0xFFB45309)),
                      ),
                    ),
                  ],
                ),
              ),

              const Divider(height: 1, color: Color(0xFFE2E8F0)),

              // Footer
              Container(
                padding: const EdgeInsets.all(14),
                decoration: const BoxDecoration(
                  borderRadius: BorderRadius.vertical(bottom: Radius.circular(10)),
                  color: Color(0xFFF8FAFC),
                ),
                child: const Column(
                  children: [
                    Text(
                      'This is a computer-generated Bill of Supply. No physical signature is required under the IT Act, 2000.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 9.5, color: Color(0xFF6B7686)),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'FINT FIT TAXEX TAX SOLUTION OPC PVT LTD · CIN: PENDING · GST: 10AAACF7890M1ZP',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 9.5, color: Color(0xFF8A94A3)),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _labelValue(String label, String value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('$label: ', style: const TextStyle(fontSize: 9.5, color: Color(0xFF6B7686))),
        Text(value, style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w700, color: Color(0xFF0B192C))),
      ],
    );
  }

  Widget _totalRow(String label, String value, bool isGrand) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: isGrand ? 13 : 11.5, fontWeight: isGrand ? FontWeight.w800 : FontWeight.w500, color: isGrand ? const Color(0xFF0F6B5C) : const Color(0xFF475569))),
        Text(value, style: TextStyle(fontSize: isGrand ? 14 : 11.5, fontWeight: FontWeight.w800, color: isGrand ? const Color(0xFF0F6B5C) : const Color(0xFF0B192C), fontFamily: 'monospace')),
      ],
    );
  }
}
