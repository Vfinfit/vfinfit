import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import '../widgets/client_360_sheet.dart';

class KioskWorkspaceView extends StatefulWidget {
  const KioskWorkspaceView({super.key});

  @override
  State<KioskWorkspaceView> createState() => _KioskWorkspaceViewState();
}

class _KioskWorkspaceViewState extends State<KioskWorkspaceView> {
  void _showNewCustomerDialog() {
    final nameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final panCtrl = TextEditingController();
    final os = context.read<OSProvider>();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Register Walk-in Customer', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Full Name *')),
            TextField(controller: phoneCtrl, decoration: const InputDecoration(labelText: 'Mobile Number *'), keyboardType: TextInputType.phone),
            TextField(controller: panCtrl, decoration: const InputDecoration(labelText: 'PAN Card Number')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: OSTheme.emeraldGreen, foregroundColor: Colors.white),
            onPressed: () {
              if (nameCtrl.text.isNotEmpty && phoneCtrl.text.isNotEmpty) {
                os.registerCustomer(
                  name: nameCtrl.text.trim(),
                  phone: phoneCtrl.text.trim(),
                  email: '${phoneCtrl.text.trim().substring(phoneCtrl.text.trim().length - 4)}@vfinfit.client',
                  panNumber: panCtrl.text.trim().isNotEmpty ? panCtrl.text.trim() : 'PENDING',
                );
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Customer registered!'), backgroundColor: OSTheme.emeraldGreen),
                );
              }
            },
            child: const Text('Register'),
          ),
        ],
      ),
    );
  }

  void _showCollectPaymentDialog() {
    final os = context.read<OSProvider>();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Scan & Collect Payment', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('UPI Dynamic QR Code (Instant Settle)', style: TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
            const SizedBox(height: 12),
            SizedBox(
              width: 160,
              height: 160,
              child: QrImageView(
                data: 'upi://pay?pa=vfinfit@icici&pn=VFinFit%20Technologies&am=999.00&cu=INR',
                version: QrVersions.auto,
                size: 160,
              ),
            ),
            const SizedBox(height: 8),
            const Text('Amount: ₹999.00', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: OSTheme.navyPrimary)),
            const Text('UPI ID: vfinfit@icici', style: TextStyle(fontSize: 11, color: OSTheme.textSecondary)),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: OSTheme.purpleAccent, foregroundColor: Colors.white),
            onPressed: () {
              os.dispatchEvent('payment.received', {
                'appId': 'VF-APP-1024',
                'amount': 999.0,
                'method': 'UPI_QR',
              });
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Payment confirmed & receipt issued!'), backgroundColor: OSTheme.purpleAccent),
              );
            },
            child: const Text('Confirm Payment'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Kiosk Terminal Banner
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF064E3B), Color(0xFF047857)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: OSTheme.emeraldGreen.withOpacity(0.3),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text('Front-Line Kiosk Counter Terminal', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                ),
                const SizedBox(height: 12),
                const Text('Patna Maurya Lok Hub', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white)),
                const SizedBox(height: 16),
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _MiniKioskStat('Withdrawable Comm.', '₹34,140'),
                    _MiniKioskStat('Today Walk-ins', '4 Assisted'),
                    _MiniKioskStat('Commission Tier', '12% Top Tier'),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          // Rapid Touch Buttons Grid
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: OSTheme.emeraldGreen,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  icon: const Icon(Icons.person_add, size: 18),
                  label: const Text('+ Customer', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                  onPressed: _showNewCustomerDialog,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: OSTheme.purpleAccent,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  icon: const Icon(Icons.qr_code, size: 18),
                  label: const Text('QR Pay', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                  onPressed: _showCollectPaymentDialog,
                ),
              ),
            ],
          ),

          const SizedBox(height: 20),

          // Recent Kiosk Customers
          const Text('Recent Walk-in Customers', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.customers.map((c) => Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: OSTheme.emeraldGreen.withOpacity(0.1),
                child: Text(c.name.substring(0, 1).toUpperCase(), style: const TextStyle(fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen)),
              ),
              title: Text(c.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              subtitle: Text('${c.phone} • PAN: ${c.panNumber}', style: const TextStyle(fontSize: 11)),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Client360Sheet.show(context, c),
            ),
          )),
        ],
      ),
    );
  }
}

class _MiniKioskStat extends StatelessWidget {
  final String label;
  final String value;
  const _MiniKioskStat(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(value, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
        Text(label, style: const TextStyle(color: Colors.white60, fontSize: 10)),
      ],
    );
  }
}
