import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';
import '../../widgets/live_bell_icon.dart';
import 'ceo_attention_screen.dart';
import 'ceo_applications_screen.dart';
import 'ceo_revenue_screen.dart';
import 'ceo_clients_screen.dart';
import 'ceo_reports_screen.dart';

class CEOHomeTab extends StatelessWidget {
  const CEOHomeTab({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final user = os.currentUser;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const Text('CEO Command Center', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const Spacer(),
            const LiveBellIcon(),
            const SizedBox(width: 4),
            CircleAvatar(
              radius: 16,
              backgroundColor: Colors.white24,
              child: Text(user.name.substring(0, 1), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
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
            // Greeting
            Text('Good morning,', style: TextStyle(fontSize: 13, color: Colors.grey[600])),
            Text(user.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            Text("Let's review your company performance.", style: TextStyle(fontSize: 12, color: Colors.grey[500])),
            const SizedBox(height: 6),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: OSTheme.slateBg,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: OSTheme.slateBorder),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('May 1 – May 31, 2025', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                  const SizedBox(width: 4),
                  Icon(Icons.keyboard_arrow_down, size: 16, color: Colors.grey[600]),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // Key Highlights Header
            const Text('Key Highlights', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            const SizedBox(height: 12),

            // Stats Row 1
            Row(
              children: [
                _buildStatCard('Revenue', '₹48,75,230', '↑ 18.6%', OSTheme.emeraldGreen, true),
                const SizedBox(width: 10),
                _buildStatCard('Total Applications', '1,243', '↑ 12.4%', OSTheme.blueAccent, true),
                const SizedBox(width: 10),
                _buildStatCard('New Clients', '342', '↑ 16.8%', OSTheme.purpleAccent, true),
              ],
            ),
            const SizedBox(height: 10),
            // Stats Row 2
            Row(
              children: [
                _buildStatCard('New Clients', '342', '↑ 16.8%', OSTheme.emeraldGreen, false),
                const SizedBox(width: 10),
                _buildStatCard('Pending Tasks', '128', '↓ 6.3%', OSTheme.amberWarning, false),
                const SizedBox(width: 10),
                _buildStatCard('Overdue Tasks', '23', '↑ 12.5%', OSTheme.roseDanger, false),
              ],
            ),

            const SizedBox(height: 20),

            // Revenue Overview chart
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Revenue Overview', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(color: OSTheme.slateBg, borderRadius: BorderRadius.circular(6)),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Text('This Month', style: TextStyle(fontSize: 11)),
                      const SizedBox(width: 4),
                      Icon(Icons.keyboard_arrow_down, size: 14, color: Colors.grey[600]),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                const Text('₹48,75,230', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: OSTheme.navyPrimary)),
                const SizedBox(width: 8),
                Text('↑ 18.6%', style: TextStyle(fontSize: 12, color: Colors.green[600], fontWeight: FontWeight.bold)),
              ],
            ),
            const SizedBox(height: 12),
            const MiniLineChart(
              data: [320000, 380000, 420000, 460000, 487523],
              lineColor: OSTheme.blueAccent,
              labels: ['May 1', 'May 8', 'May 15', 'May 22', 'May 29'],
            ),

            const SizedBox(height: 24),

            // Needs Your Attention (quick peek with See All)
            InkWell(
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CEOAttentionScreen())),
              child: Row(
                children: [
                  const Icon(Icons.warning_amber_rounded, color: OSTheme.amberWarning, size: 20),
                  const SizedBox(width: 6),
                  const Text('Needs Your Attention', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
                  const Spacer(),
                  Text('View All >', style: TextStyle(fontSize: 12, color: Colors.blue[600], fontWeight: FontWeight.w600)),
                ],
              ),
            ),
            const SizedBox(height: 10),
            _attentionItem(Icons.timer_off, '18', 'Applications Delayed', 'SLA at risk', OSTheme.roseDanger),
            _attentionItem(Icons.assignment_late, '12', 'Tasks Overdue', 'Need immediate action', OSTheme.amberWarning),
            _attentionItem(Icons.rate_review, '3', 'Pending Approvals', 'Awaiting your approval', OSTheme.purpleAccent),

            const SizedBox(height: 20),

            // Quick Navigation Cards
            Row(
              children: [
                _navCard(context, Icons.apps, 'Applications', OSTheme.blueAccent, () {
                  Navigator.push(context, MaterialPageRoute(builder: (_) => const CEOApplicationsScreen()));
                }),
                const SizedBox(width: 10),
                _navCard(context, Icons.monetization_on, 'Revenue', OSTheme.emeraldGreen, () {
                  Navigator.push(context, MaterialPageRoute(builder: (_) => const CEORevenueScreen()));
                }),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                _navCard(context, Icons.people, 'Clients', OSTheme.purpleAccent, () {
                  Navigator.push(context, MaterialPageRoute(builder: (_) => const CEOClientsScreen()));
                }),
                const SizedBox(width: 10),
                _navCard(context, Icons.assessment, 'Reports', OSTheme.navyPrimary, () {
                  Navigator.push(context, MaterialPageRoute(builder: (_) => const CEOReportsScreen()));
                }),
              ],
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _buildStatCard(String label, String value, String change, Color color, bool isMainRow) {
    final isPositive = change.startsWith('↑');
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: OSTheme.slateBorder),
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.03), blurRadius: 4, offset: const Offset(0, 2))],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: TextStyle(fontSize: 10, color: Colors.grey[600])),
            const SizedBox(height: 4),
            Text(value, style: TextStyle(fontSize: isMainRow ? 16 : 14, fontWeight: FontWeight.w800, color: OSTheme.navyPrimary)),
            const SizedBox(height: 2),
            Text(change, style: TextStyle(fontSize: 10, color: isPositive ? Colors.green[600] : Colors.red[600], fontWeight: FontWeight.bold)),
          ],
        ),
      ),
    );
  }

  Widget _attentionItem(IconData icon, String count, String title, String subtitle, Color color) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: OSTheme.slateBorder),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 20,
            backgroundColor: color.withValues(alpha: 0.1),
            child: Text(count, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: color)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                Text(subtitle, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
              ],
            ),
          ),
          const Icon(Icons.chevron_right, size: 18, color: Colors.grey),
        ],
      ),
    );
  }

  Widget _navCard(BuildContext context, IconData icon, String label, Color color, VoidCallback onTap) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 18),
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: color.withValues(alpha: 0.2)),
          ),
          child: Column(
            children: [
              Icon(icon, color: color, size: 28),
              const SizedBox(height: 6),
              Text(label, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: color)),
            ],
          ),
        ),
      ),
    );
  }
}
