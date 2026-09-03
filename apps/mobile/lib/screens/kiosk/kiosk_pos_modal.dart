import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

class KioskPOSModal extends StatefulWidget {
  final double initialAmount;

  const KioskPOSModal({super.key, this.initialAmount = 2499.0});

  @override
  State<KioskPOSModal> createState() => _KioskPOSModalState();
}

class _KioskPOSModalState extends State<KioskPOSModal> {
  late TextEditingController _amountCtrl;
  bool _isUpi = true;

  @override
  void initState() {
    super.initState();
    _amountCtrl = TextEditingController(text: widget.initialAmount.toStringAsFixed(0));
  }

  @override
  void dispose() {
    _amountCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const emerald = Color(0xFF00B774);

    final amountStr = _amountCtrl.text.trim();
    final amount = double.tryParse(amountStr) ?? 0.0;
    final upiPayload = 'upi://pay?pa=finfit.kiosk.chd@icici&pn=VFinFit%20Kiosk&am=${amount.toStringAsFixed(2)}&cu=INR';

    return Dialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 380),
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Row(
                  children: [
                    Icon(Icons.receipt_long, color: navy, size: 20),
                    SizedBox(width: 8),
                    Text(
                      'Kiosk POS Cash & UPI Desk',
                      style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: navy),
                    ),
                  ],
                ),
                IconButton(
                  icon: const Icon(Icons.close, size: 18, color: Color(0xFF8A94A3)),
                  onPressed: () => Navigator.of(context).pop(),
                ),
              ],
            ),
            const SizedBox(height: 12),

            // Amount field
            const Text('AMOUNT TO COLLECT (₹)', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
            const SizedBox(height: 6),
            TextField(
              controller: _amountCtrl,
              keyboardType: TextInputType.number,
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: navy, fontFamily: 'monospace'),
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(
                prefixText: '₹ ',
                filled: true,
                fillColor: const Color(0xFFF8FAFC),
                contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
              ),
            ),
            const SizedBox(height: 14),

            // Mode Selector
            Container(
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: const Color(0xFFEDF1F6),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: GestureDetector(
                      onTap: () => setState(() => _isUpi = true),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        decoration: BoxDecoration(
                          color: _isUpi ? Colors.white : Colors.transparent,
                          borderRadius: BorderRadius.circular(6),
                          boxShadow: _isUpi ? [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 4)] : null,
                        ),
                        child: Text(
                          'UPI QR Code',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 12, fontWeight: _isUpi ? FontWeight.w700 : FontWeight.w500, color: _isUpi ? navy : const Color(0xFF6B7686)),
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: GestureDetector(
                      onTap: () => setState(() => _isUpi = false),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        decoration: BoxDecoration(
                          color: !_isUpi ? Colors.white : Colors.transparent,
                          borderRadius: BorderRadius.circular(6),
                          boxShadow: !_isUpi ? [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 4)] : null,
                        ),
                        child: Text(
                          'Cash POS',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 12, fontWeight: !_isUpi ? FontWeight.w700 : FontWeight.w500, color: !_isUpi ? navy : const Color(0xFF6B7686)),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            if (_isUpi) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    SizedBox(
                      width: 140,
                      height: 140,
                      child: QrImageView(
                        data: upiPayload,
                        version: QrVersions.auto,
                        size: 140,
                      ),
                    ),
                    const SizedBox(height: 10),
                    const Text(
                      'Scan with GooglePay / PhonePe / Paytm / BHIM',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: navy),
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      'UPI ID: finfit.kiosk.chd@icici',
                      style: TextStyle(fontSize: 10, color: Color(0xFF64748B), fontFamily: 'monospace'),
                    ),
                  ],
                ),
              ),
            ] else ...[
              Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    const Icon(Icons.payments_outlined, size: 48, color: emerald),
                    const SizedBox(height: 8),
                    const Text('Cash Collection Mode', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: navy)),
                    const SizedBox(height: 4),
                    Text(
                      'Collect ₹${amount.toStringAsFixed(2)} physical cash from client and deposit into kiosk cash drawer.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 20),

            SizedBox(
              height: 44,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: emerald,
                  foregroundColor: Colors.white,
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
                onPressed: () {
                  Navigator.of(context).pop();
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Payment of ₹${amount.toStringAsFixed(2)} confirmed! Official digital receipt dispatched.'),
                      backgroundColor: emerald,
                    ),
                  );
                },
                icon: const Icon(Icons.check_circle_outline, size: 16),
                label: const Text('Confirm & Issue Receipt', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
