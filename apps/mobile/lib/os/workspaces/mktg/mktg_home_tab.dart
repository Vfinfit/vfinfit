import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';
import '../../widgets/live_bell_icon.dart';
import 'mktg_campaigns_screen.dart';
import 'mktg_seo_screen.dart';

class MktgHomeTab extends StatelessWidget {
  const MktgHomeTab({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final user = os.currentUser;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const Text('Marketing Dashboard', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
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
            Text("Here's your marketing overview.", style: TextStyle(fontSize: 12, color: Colors.grey[500])),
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
            const SizedBox(height: 16),

            // Metrics Row 1
            Row(
              children: [
                _metricCard('Website Sessions', '12,456', '↑ 18.6%', OSTheme.blueAccent),
                const SizedBox(width: 8),
                _metricCard('New Leads', '842', '↑ 14.2%', OSTheme.emeraldGreen),
                const SizedBox(width: 8),
                _metricCard('Qualified Leads', '342', '↑ 11.3%', OSTheme.purpleAccent),
              ],
            ),
            const SizedBox(height: 10),
            // Metrics Row 2
            Row(
              children: [
                _metricCard('Campaign Spend', '₹1,25,400', '↑ 8.9%', OSTheme.amberWarning),
                const SizedBox(width: 8),
                _metricCard('Avg. CPL', '₹148', '↓ 4.6%', OSTheme.emeraldGreen),
                const SizedBox(width: 8),
                _metricCard('Conversion Rate', '2.74%', '↑ 0.6%', OSTheme.blueAccent),
              ],
            ),
            const SizedBox(height: 20),

            // Traffic Overview Chart
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Traffic Overview', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(color: OSTheme.slateBg, borderRadius: BorderRadius.circular(6)),
                  child: const Text('This Month ▼', style: TextStyle(fontSize: 11)),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                _legendDot('Sessions', OSTheme.blueAccent),
                const SizedBox(width: 14),
                _legendDot('Users', OSTheme.purpleAccent),
              ],
            ),
            const SizedBox(height: 12),
            const MiniLineChart(
              data: [8200, 9400, 10800, 11500, 12456],
              lineColor: OSTheme.blueAccent,
              height: 160,
              labels: ['May 1', 'May 8', 'May 15', 'May 22', 'May 29'],
            ),

            const SizedBox(height: 24),

            // Top Campaigns List
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Top Campaigns', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
                TextButton(
                  onPressed: () {
                    Navigator.push(context, MaterialPageRoute(builder: (_) => const MktgCampaignsScreen()));
                  },
                  child: const Text('View All', style: TextStyle(fontSize: 12)),
                ),
              ],
            ),
            const SizedBox(height: 8),
            ...os.campaigns.take(3).map((cmp) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(cmp.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: OSTheme.emeraldGreen.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: const Text('Active',
                              style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        _subStat('Spend', '₹${cmp.spend.toStringAsFixed(0)}'),
                        _subStat('Leads', '${cmp.leads}'),
                        _subStat('CPL', '₹${cmp.cpl.toStringAsFixed(0)}'),
                        _subStat('ROAS', '${cmp.roas}x'),
                      ],
                    ),
                  ],
                ),
              ),
            )),

            const SizedBox(height: 20),

            // Quick SEO & Ads Hub Cards
            Row(
              children: [
                _navCard(context, Icons.trending_up, 'SEO Overview', 'Rank #1 Patna', OSTheme.purpleAccent, () {
                  Navigator.push(context, MaterialPageRoute(builder: (_) => const MktgSEOScreen()));
                }),
                const SizedBox(width: 10),
                _navCard(context, Icons.ads_click, 'Ads Performance', '6.6x Avg ROAS', OSTheme.blueAccent, () {
                  Navigator.push(context, MaterialPageRoute(builder: (_) => const MktgCampaignsScreen()));
                }),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _metricCard(String label, String value, String change, Color color) {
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
            Text(value, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: OSTheme.navyPrimary)),
            Text(change, style: TextStyle(fontSize: 9, color: color, fontWeight: FontWeight.bold)),
          ],
        ),
      ),
    );
  }

  Widget _legendDot(String label, Color color) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 8, height: 8, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 5),
        Text(label, style: TextStyle(fontSize: 11, color: Colors.grey[600])),
      ],
    );
  }

  Widget _subStat(String label, String value) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(fontSize: 10, color: Colors.grey[500])),
        Text(value, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
      ],
    );
  }

  Widget _navCard(BuildContext context, IconData icon, String title, String sub, Color color, VoidCallback onTap) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: color.withValues(alpha: 0.2)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, color: color, size: 24),
              const SizedBox(height: 6),
              Text(title, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: color)),
              Text(sub, style: TextStyle(fontSize: 11, color: Colors.grey[600])),
            ],
          ),
        ),
      ),
    );
  }
}
