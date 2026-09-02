import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/live_bell_icon.dart';

class KioskHomeTab extends StatelessWidget {
  const KioskHomeTab({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    return Scaffold(
      appBar: AppBar(
        title: Row(children: [
          Container(width: 28, height: 28, decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(6)),
            child: const Icon(Icons.store, color: Colors.white, size: 16)),
          const SizedBox(width: 8),
          const Text('VFinFit Kiosk', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const Spacer(),
          const LiveBellIcon(),
        ]),
        automaticallyImplyLeading: false,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Hello, Kiosk Executive', style: TextStyle(fontSize: 13, color: Colors.grey)),
          Row(children: [
            const Text('Rajouri Garden Branch', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            const SizedBox(width: 4),
            Icon(Icons.keyboard_arrow_down, size: 18, color: Colors.grey[600]),
          ]),
          const SizedBox(height: 16),

          // Today Overview
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            const Text('Today Overview', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            TextButton(onPressed: () {}, child: const Text('View All', style: TextStyle(fontSize: 12))),
          ]),
          const SizedBox(height: 8),
          Row(children: [
            _overviewCard('12', 'New Customers', OSTheme.blueAccent),
            const SizedBox(width: 8),
            _overviewCard('8', 'Applications', OSTheme.emeraldGreen),
            const SizedBox(width: 8),
            _overviewCard('5', 'Payments', OSTheme.purpleAccent),
            const SizedBox(width: 8),
            _overviewCard('₹45,600', 'Collection', OSTheme.amberWarning),
          ]),
          const SizedBox(height: 20),

          // Quick Actions Grid
          const Text('Quick Actions', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 12),
          Row(children: [
            _quickBtn(Icons.person_add, 'New\nCustomer', OSTheme.blueAccent, () {}),
            const SizedBox(width: 10),
            _quickBtn(Icons.add_circle, 'New\nApplication', OSTheme.emeraldGreen, () {}),
          ]),
          const SizedBox(height: 10),
          Row(children: [
            _quickBtn(Icons.upload_file, 'Upload\nDocument', OSTheme.purpleAccent, () {}),
            const SizedBox(width: 10),
            _quickBtn(Icons.qr_code, 'Collect\nPayment', OSTheme.amberWarning, () {}),
          ]),
          const SizedBox(height: 10),
          Row(children: [
            _quickBtn(Icons.search, 'Check\nStatus', Colors.indigo, () {}),
            const SizedBox(width: 10),
            _quickBtn(Icons.monetization_on, 'My\nCommission', OSTheme.emeraldGreen, () {}),
          ]),
          const SizedBox(height: 20),

          // Recent Customers
          const Text('Recent Walk-ins', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.customers.take(4).map((c) => Card(
            margin: const EdgeInsets.only(bottom: 8),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            child: ListTile(
              leading: CircleAvatar(backgroundColor: OSTheme.emeraldGreen.withValues(alpha: 0.1),
                child: Text(c.name.substring(0, 2).toUpperCase(), style: const TextStyle(fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen, fontSize: 12))),
              title: Text(c.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              subtitle: Text(c.phone, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
              trailing: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(color: OSTheme.emeraldGreen.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                child: const Text('Active', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen))),
            ),
          )),
        ]),
      ),
    );
  }

  Widget _overviewCard(String value, String label, Color color) => Expanded(child: Container(
    padding: const EdgeInsets.symmetric(vertical: 14),
    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: OSTheme.slateBorder)),
    child: Column(children: [
      Text(value, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: color)),
      const SizedBox(height: 2),
      Text(label, style: TextStyle(fontSize: 9, color: Colors.grey[500]), textAlign: TextAlign.center),
    ]),
  ));

  Widget _quickBtn(IconData icon, String label, Color color, VoidCallback onTap) => Expanded(child: InkWell(
    onTap: onTap, borderRadius: BorderRadius.circular(14),
    child: Container(
      padding: const EdgeInsets.symmetric(vertical: 20),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(14), border: Border.all(color: color.withValues(alpha: 0.2))),
      child: Column(children: [
        Icon(icon, color: color, size: 28),
        const SizedBox(height: 6),
        Text(label, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 11, color: color), textAlign: TextAlign.center),
      ]),
    ),
  ));
}
