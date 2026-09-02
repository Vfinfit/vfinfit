import 'package:flutter/material.dart';
import '../../theme/os_theme.dart';

class CEOAttentionScreen extends StatelessWidget {
  const CEOAttentionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Needs Your Attention', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        leading: IconButton(icon: const Icon(Icons.arrow_back), onPressed: () => Navigator.pop(context)),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _buildSection(Icons.timer_off, '18', 'Applications Delayed', 'SLA at risk', OSTheme.roseDanger),
          _buildSection(Icons.assignment_late, '12', 'Tasks Overdue', 'Need immediate action', OSTheme.amberWarning),
          _buildSection(Icons.rate_review, '3', 'Pending Approvals', 'Awaiting your approval', OSTheme.purpleAccent),
          _buildSection(Icons.monetization_on, '5', 'High Value Payments', 'Pending collections', OSTheme.blueAccent),
          _buildSection(Icons.trending_down, '2', 'Campaigns Underperforming', 'Needs review', OSTheme.roseDanger),

          const SizedBox(height: 20),

          // Detailed alerts list
          const Text('Detailed Alert Feed', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 12),
          _alertCard('VF1024 — Visa Services', 'SLA deadline approaching in 4 hours. Document verification pending.', 'Critical', OSTheme.roseDanger),
          _alertCard('VF1023 — PAN Card', 'Payment pending from client Priya Patel. Follow up required.', 'High', OSTheme.amberWarning),
          _alertCard('Marketing Budget Approval', '₹2,50,000 requested by Neha Sharma for May Promo Campaign.', 'Medium', OSTheme.purpleAccent),
          _alertCard('GST Registration — Amit Kumar', 'At risk: documents incomplete, 2 days past intake.', 'High', OSTheme.amberWarning),
          _alertCard('May Promo Campaign ROI', 'Current ROAS 2.74x — below target of 4.0x.', 'Low', OSTheme.blueAccent),
        ],
      ),
    );
  }

  Widget _buildSection(IconData icon, String count, String title, String subtitle, Color color) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: OSTheme.slateBorder),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 24,
            backgroundColor: color.withValues(alpha: 0.1),
            child: Text(count, style: TextStyle(fontWeight: FontWeight.w900, fontSize: 18, color: color)),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: OSTheme.navyPrimary)),
                Text(subtitle, style: TextStyle(fontSize: 12, color: Colors.grey[500])),
              ],
            ),
          ),
          const Icon(Icons.chevron_right, color: Colors.grey, size: 20),
        ],
      ),
    );
  }

  Widget _alertCard(String title, String description, String priority, Color color) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 4,
              height: 50,
              decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  const SizedBox(height: 4),
                  Text(description, style: TextStyle(fontSize: 12, color: Colors.grey[600])),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
              child: Text(priority, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: color)),
            ),
          ],
        ),
      ),
    );
  }
}
