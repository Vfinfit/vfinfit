import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

void showMarketingFlyerModal(BuildContext context, {required String agentName, required String kioskId}) {
  final colors = context.colors;

  showDialog(
    context: context,
    builder: (ctx) => AlertDialog(
      backgroundColor: colors.surface,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      contentPadding: const EdgeInsets.all(16),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF13294B), Color(0xFF0D1C34)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFF85B6FF).withValues(alpha: 0.3)),
              ),
              child: Column(
                children: [
                  const Text('AUTHORIZED FINANCIAL CENTER', style: TextStyle(color: Color(0xFF85B6FF), fontSize: 9, fontWeight: FontWeight.bold, letterSpacing: 1.2)),
                  const SizedBox(height: 2),
                  const Text('MR FINFIT KIOSK', style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.extrabold)),
                  Text('$agentName · Patna, Bihar ($kioskId)', style: const TextStyle(color: Color(0xFFD3E3FD), fontSize: 11)),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: const [
                        Text('SERVICES OFFERED AT THIS DESK:', style: TextStyle(color: Color(0xFF60A5FA), fontSize: 10, fontWeight: FontWeight.bold)),
                        SizedBox(height: 4),
                        Text('• ITR 1 / 4 Income Tax Filing\n• GST Registration & Returns\n• CA Audit & Certification\n• PAN & Aadhaar Corrections', style: TextStyle(color: Colors.white70, fontSize: 10, height: 1.4)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Image.network(
                    'https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=upi://pay?pa=mrfinfit@payu%26pn=MrFinfit',
                    width: 90,
                    height: 90,
                  ),
                  const SizedBox(height: 4),
                  const Text('Scan to Pay via UPI', style: TextStyle(color: Color(0xFF93C5FD), fontSize: 9)),
                ],
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton.icon(
              onPressed: () {
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Marketing flyer generated! Direct printing available on Desktop portal.')),
                );
              },
              icon: const Icon(Icons.print_outlined, size: 18),
              label: const Text('Close'),
              style: ElevatedButton.styleFrom(
                backgroundColor: roleColor(AppRole.kiosk, Theme.of(context).brightness),
                foregroundColor: Colors.white,
                minimumSize: const Size(double.infinity, 42),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
