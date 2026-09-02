import 'package:flutter/material.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';

class CTOHealthScreen extends StatelessWidget {
  const CTOHealthScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('System Health', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        actions: [
          Container(
            margin: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(6)),
            child: const Text('This Month ▼', style: TextStyle(fontSize: 11, color: Colors.white)),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Overall Uptime', style: TextStyle(fontSize: 12, color: Colors.grey)),
            Row(
              children: [
                const Text('99.8%', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w900, color: OSTheme.navyPrimary)),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(color: OSTheme.emeraldGreen.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                  child: const Text('Healthy', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen)),
                ),
              ],
            ),
            const SizedBox(height: 12),
            const MiniLineChart(
              data: [99.2, 99.5, 99.9, 99.7, 99.8],
              lineColor: Colors.indigo,
              height: 150,
              labels: ['May 1', 'May 8', 'May 15', 'May 22', 'May 29'],
            ),

            const SizedBox(height: 24),
            const Text('Infrastructure Services', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            const SizedBox(height: 12),

            _serviceTile(Icons.speed, 'API Response Time', '142 ms', 'Good', OSTheme.emeraldGreen),
            _serviceTile(Icons.storage, 'Database (Supabase PostgreSQL)', 'Pool: 42ms', 'Healthy', OSTheme.emeraldGreen),
            _serviceTile(Icons.memory, 'Redis Cache', 'Hit Rate: 94%', 'Healthy', OSTheme.emeraldGreen),
            _serviceTile(Icons.cloud_queue, 'Storage (GCS Buckets)', '99.99%', 'Healthy', OSTheme.emeraldGreen),
            _serviceTile(Icons.work_history, 'Background Jobs & Cron', '3 Failed', '3 Failed', OSTheme.roseDanger),
            _serviceTile(Icons.extension, 'External Integrations', 'Stripe, Razorpay', '2 Issues', OSTheme.amberWarning),
          ],
        ),
      ),
    );
  }

  Widget _serviceTile(IconData icon, String title, String sub, String status, Color color) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: color.withValues(alpha: 0.1),
          child: Icon(icon, color: color, size: 20),
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        subtitle: Text(sub, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
        trailing: Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
          decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
          child: Text(status, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: color)),
        ),
      ),
    );
  }
}
