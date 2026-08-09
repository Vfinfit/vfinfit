import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

void showQrPaymentModal(BuildContext context, {required String clientName, required String serviceName, required double amount}) {
  final colors = context.colors;
  const upiId = "mrfinfit@payu";
  final upiUrl = "upi://pay?pa=$upiId&pn=${Uri.encodeComponent('Mr Finfit Finance')}&am=$amount&cu=INR&tn=${Uri.encodeComponent('$serviceName - $clientName')}";
  final qrApiUrl = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${Uri.encodeComponent(upiUrl)}";

  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Instant UPI QR Checkout', style: TextStyle(color: colors.text, fontSize: 16, fontWeight: FontWeight.bold)),
              IconButton(icon: Icon(Icons.close, color: colors.muted), onPressed: () => Navigator.pop(ctx)),
            ],
          ),
          const SizedBox(height: 8),
          Text('$serviceName for $clientName', style: TextStyle(color: colors.muted, fontSize: 13)),
          const SizedBox(height: 4),
          Text('₹${amount.toStringAsFixed(0)}', style: TextStyle(color: colors.success, fontSize: 24, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: colors.border),
            ),
            child: Image.network(
              qrApiUrl,
              width: 180,
              height: 180,
              fit: BoxFit.contain,
              errorBuilder: (context, error, stackTrace) => Container(
                width: 180,
                height: 180,
                alignment: Alignment.center,
                child: Text('Scan UPI:\n$upiId', textAlign: TextAlign.center, style: const TextStyle(color: Colors.black87, fontSize: 12)),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Text('Scan with GPay, PhonePe, Paytm, or BHIM', style: TextStyle(color: colors.muted, fontSize: 11)),
          Text('UPI ID: $upiId', style: TextStyle(color: colors.text, fontSize: 11, fontWeight: FontWeight.bold)),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Payment of ₹${amount.toStringAsFixed(0)} for $clientName confirmed via UPI!'), backgroundColor: colors.success),
                    );
                  },
                  icon: const Icon(Icons.check_circle_outline, color: Colors.white, size: 18),
                  label: const Text('Confirm Paid', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: colors.success,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}
