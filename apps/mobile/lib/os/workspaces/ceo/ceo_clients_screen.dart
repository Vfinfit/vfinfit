import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';

class CEOClientsScreen extends StatelessWidget {
  const CEOClientsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Clients', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        actions: [
          IconButton(icon: const Icon(Icons.search, color: Colors.white), onPressed: () {}),
          IconButton(icon: const Icon(Icons.filter_list, color: Colors.white), onPressed: () {}),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Stats Row
            Row(
              children: [
                _statCard('Total Clients', '2,456', '↑ 10.7%', OSTheme.blueAccent),
                const SizedBox(width: 10),
                _statCard('New This Month', '342', '↑ 16.8%', OSTheme.emeraldGreen),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                _statCard('Active Clients', '1,842', '75% of total', OSTheme.purpleAccent),
                const SizedBox(width: 10),
                _statCard('High Value', '186', '↑ 12.3%', OSTheme.amberWarning),
              ],
            ),

            const SizedBox(height: 20),

            // Top Clients by Revenue
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Top Clients by Revenue', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(color: OSTheme.slateBg, borderRadius: BorderRadius.circular(6)),
                  child: const Text('This Month ▼', style: TextStyle(fontSize: 11)),
                ),
              ],
            ),
            const SizedBox(height: 12),
            _clientRow('Rohit Verma', '₹1,85,000', 1),
            _clientRow('Sharma & Co.', '₹1,42,000', 2),
            _clientRow('Kumar Enterprises', '₹1,18,000', 3),
            _clientRow('Gupta Solutions', '₹98,000', 4),
            _clientRow('Singh Traders', '₹86,500', 5),

            const SizedBox(height: 20),

            // Recent Customers from state
            const Text('Recent Registrations', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            const SizedBox(height: 12),
            ...os.customers.take(5).map((c) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              child: ListTile(
                leading: CircleAvatar(
                  backgroundColor: OSTheme.blueAccent.withValues(alpha: 0.1),
                  child: Text(c.name.substring(0, 1).toUpperCase(), style: const TextStyle(fontWeight: FontWeight.bold, color: OSTheme.blueAccent)),
                ),
                title: Text(c.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                subtitle: Text('${c.phone} • ${c.kycStatus}', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
                trailing: Text('₹${c.totalSpent.toStringAsFixed(0)}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              ),
            )),

            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                ),
                icon: const Icon(Icons.arrow_forward),
                label: const Text('View All Clients'),
                onPressed: () {},
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _statCard(String label, String value, String change, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: OSTheme.slateBorder),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: TextStyle(fontSize: 11, color: Colors.grey[600])),
            const SizedBox(height: 4),
            Text(value, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: color)),
            const SizedBox(height: 2),
            Text(change, style: TextStyle(fontSize: 10, color: Colors.green[600])),
          ],
        ),
      ),
    );
  }

  Widget _clientRow(String name, String revenue, int rank) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: OSTheme.slateBorder),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 16,
            backgroundColor: OSTheme.navyPrimary.withValues(alpha: 0.1),
            child: Text('$rank', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: OSTheme.navyPrimary)),
          ),
          const SizedBox(width: 12),
          Expanded(child: Text(name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13))),
          Text(revenue, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: OSTheme.navyPrimary)),
        ],
      ),
    );
  }
}
