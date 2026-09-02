import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';
import '../../widgets/live_bell_icon.dart';
import 'cto_projects_screen.dart';
import 'cto_health_screen.dart';

class CTOHomeTab extends StatelessWidget {
  const CTOHomeTab({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final user = os.currentUser;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const Text('CTO Tech & Dev Hub', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const Spacer(),
            const LiveBellIcon(),
            const SizedBox(width: 4),
            CircleAvatar(
              radius: 16,
              backgroundColor: Colors.white24,
              child: Text(user.name.substring(0, 1),
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
            ),
          ],
        ),
        automaticallyImplyLeading: false,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Good morning,', style: TextStyle(fontSize: 13, color: Colors.grey[600])),
            Text(user.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            Text("Here's your technology overview.", style: TextStyle(fontSize: 12, color: Colors.grey[500])),
            const SizedBox(height: 6),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: OSTheme.slateBg,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: OSTheme.slateBorder),
              ),
              child: const Text('May 1 – May 31, 2025  ▼', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            ),
            const SizedBox(height: 16),

            // System Overview
            const Text('System Overview', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            const SizedBox(height: 10),
            Row(
              children: [
                _metricBox('Active Projects', '${os.projects.length}', '↑ 20%', Colors.indigo),
                const SizedBox(width: 8),
                _metricBox('Open Tasks', '${os.tasks.length}', '↑ 8.6%', OSTheme.blueAccent),
                const SizedBox(width: 8),
                _metricBox('Open Bugs', '${os.bugs.length}', '↓ 4.2%', OSTheme.roseDanger),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                _metricBox('Deployments', '18', '↑ 12%', OSTheme.emeraldGreen),
                const SizedBox(width: 8),
                _metricBox('Failed Jobs', '3', '↓ 25%', OSTheme.roseDanger),
                const SizedBox(width: 8),
                _metricBox('PRs Open', '16', '↑ 6%', OSTheme.purpleAccent),
              ],
            ),
            const SizedBox(height: 20),

            // System Health chart
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('System Health', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
                InkWell(
                  onTap: () {
                    Navigator.push(context, MaterialPageRoute(builder: (_) => const CTOHealthScreen()));
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(color: OSTheme.slateBg, borderRadius: BorderRadius.circular(6)),
                    child: const Text('Details >', style: TextStyle(fontSize: 11, color: Colors.indigo, fontWeight: FontWeight.bold)),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                const Text('99.8%', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: OSTheme.navyPrimary)),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: OSTheme.emeraldGreen.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Text('Healthy',
                      style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen)),
                ),
              ],
            ),
            const SizedBox(height: 10),
            const MiniLineChart(
              data: [99.2, 99.5, 99.9, 99.7, 99.8],
              lineColor: Colors.indigo,
              height: 150,
              labels: ['May 1', 'May 8', 'May 15', 'May 22', 'May 29'],
            ),

            const SizedBox(height: 24),

            // Recent Activity / Production Deploys
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Recent Tech Activity', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
                TextButton(
                  onPressed: () {
                    Navigator.push(context, MaterialPageRoute(builder: (_) => const CTOProjectsScreen()));
                  },
                  child: const Text('View All', style: TextStyle(fontSize: 12)),
                ),
              ],
            ),
            const SizedBox(height: 8),
            _activityTile('Production deployment completed', 'v2.4.0 deployed to Vercel production', '2 min ago', OSTheme.emeraldGreen),
            _activityTile('GSTR-2B Batch Sync Failure', 'Worker retry timeout on node-04', '15 min ago', OSTheme.roseDanger),
            _activityTile('Supabase schema migration applied', 'Migration #104 (rls_policies) merged', '1 hour ago', Colors.indigo),
          ],
        ),
      ),
    );
  }

  Widget _metricBox(String label, String value, String change, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: OSTheme.slateBorder),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: TextStyle(fontSize: 9, color: Colors.grey[600]), maxLines: 1, overflow: TextOverflow.ellipsis),
            const SizedBox(height: 3),
            Text(value, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: color)),
            Text(change, style: TextStyle(fontSize: 9, color: change.startsWith('↑') ? Colors.green : Colors.red, fontWeight: FontWeight.bold)),
          ],
        ),
      ),
    );
  }

  Widget _activityTile(String title, String sub, String time, Color color) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ListTile(
        leading: Container(
          width: 32,
          height: 32,
          decoration: BoxDecoration(color: color.withValues(alpha: 0.1), shape: BoxShape.circle),
          child: Icon(Icons.circle, color: color, size: 14),
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        subtitle: Text(sub, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
        trailing: Text(time, style: TextStyle(fontSize: 10, color: Colors.grey[400])),
      ),
    );
  }
}
