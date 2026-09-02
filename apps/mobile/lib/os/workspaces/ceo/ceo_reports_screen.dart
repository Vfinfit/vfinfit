import 'package:flutter/material.dart';
import '../../theme/os_theme.dart';

class CEOReportsScreen extends StatelessWidget {
  const CEOReportsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Reports', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        actions: [
          Container(
            margin: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(6)),
            child: const Text('This Month ▼', style: TextStyle(fontSize: 11, color: Colors.white)),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _reportTile(Icons.dashboard, 'Executive Summary', 'Company performance overview', OSTheme.navyPrimary),
          _reportTile(Icons.monetization_on, 'Revenue Report', 'Income, collections and growth', OSTheme.emeraldGreen),
          _reportTile(Icons.settings, 'Operations Report', 'Applications, SLAs and workload', OSTheme.blueAccent),
          _reportTile(Icons.campaign, 'Marketing Report', 'Leads, campaigns and ROI', OSTheme.purpleAccent),
          _reportTile(Icons.people, 'Team Performance', 'Employee & department insights', Colors.indigo),
          _reportTile(Icons.receipt_long, 'Financial Report', 'P&L, invoices and payments', OSTheme.amberWarning),
        ],
      ),
    );
  }

  Widget _reportTile(IconData icon, String title, String subtitle, Color color) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        leading: CircleAvatar(
          radius: 22,
          backgroundColor: color.withValues(alpha: 0.1),
          child: Icon(icon, color: color, size: 22),
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
        subtitle: Text(subtitle, style: TextStyle(fontSize: 12, color: Colors.grey[500])),
        trailing: const Icon(Icons.chevron_right, color: Colors.grey),
        onTap: () {},
      ),
    );
  }
}
