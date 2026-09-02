import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';

class MktgCampaignsScreen extends StatelessWidget {
  const MktgCampaignsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Campaigns', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          automaticallyImplyLeading: false,
          actions: [
            IconButton(icon: const Icon(Icons.search, color: Colors.white), onPressed: () {}),
            IconButton(icon: const Icon(Icons.filter_list, color: Colors.white), onPressed: () {}),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(
              color: Colors.white,
              child: const TabBar(
                labelColor: OSTheme.navyPrimary,
                unselectedLabelColor: Colors.grey,
                indicatorColor: OSTheme.navyPrimary,
                labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                tabs: [
                  Tab(text: 'All'),
                  Tab(text: 'Active'),
                  Tab(text: 'Paused'),
                  Tab(text: 'Completed'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildCampaignList(context, os, null),
            _buildCampaignList(context, os, 'ACTIVE'),
            _buildCampaignList(context, os, 'PAUSED'),
            _buildCampaignList(context, os, 'COMPLETED'),
          ],
        ),
      ),
    );
  }

  Widget _buildCampaignList(BuildContext context, OSProvider os, String? statusFilter) {
    var list = os.campaigns;
    if (statusFilter != null) {
      list = list.where((c) => c.status == statusFilter).toList();
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: list.length,
      itemBuilder: (ctx, i) {
        final cmp = list[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (_) => MktgCampaignDetailScreen(campaign: cmp)));
            },
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: OSTheme.purpleAccent.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Icon(Icons.campaign, color: OSTheme.purpleAccent, size: 20),
                          ),
                          const SizedBox(width: 10),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(cmp.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                              Text('${cmp.platform} • Leads Campaign', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
                            ],
                          ),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: (cmp.status == 'ACTIVE' ? OSTheme.emeraldGreen : Colors.grey).withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          cmp.status,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: cmp.status == 'ACTIVE' ? OSTheme.emeraldGreen : Colors.grey,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _colMetric('₹${cmp.spend.toStringAsFixed(0)}', 'Spend'),
                      _colMetric('${cmp.leads}', 'Leads'),
                      _colMetric('₹${cmp.cpl.toStringAsFixed(0)}', 'CPL'),
                      _colMetric('${cmp.roas}x', 'ROAS'),
                    ],
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _colMetric(String val, String label) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(val, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
        Text(label, style: TextStyle(fontSize: 10, color: Colors.grey[500])),
      ],
    );
  }
}

class MktgCampaignDetailScreen extends StatelessWidget {
  final dynamic campaign;
  const MktgCampaignDetailScreen({super.key, required this.campaign});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: Text(campaign.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          actions: [
            IconButton(icon: const Icon(Icons.more_vert, color: Colors.white), onPressed: () {}),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(
              color: Colors.white,
              child: const TabBar(
                labelColor: OSTheme.navyPrimary,
                unselectedLabelColor: Colors.grey,
                indicatorColor: OSTheme.navyPrimary,
                labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                tabs: [
                  Tab(text: 'Overview'),
                  Tab(text: 'Ad Sets'),
                  Tab(text: 'Ads'),
                  Tab(text: 'Performance'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildOverview(),
            _buildAdSets(),
            _buildAds(),
            _buildPerformance(),
          ],
        ),
      ),
    );
  }

  Widget _buildOverview() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Performance Overview', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: OSTheme.slateBg, borderRadius: BorderRadius.circular(6)),
                child: const Text('This Month ▼', style: TextStyle(fontSize: 11)),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _detailStat('Spend', '₹${campaign.spend.toStringAsFixed(0)}', '↑ 12.6%', OSTheme.blueAccent),
              const SizedBox(width: 8),
              _detailStat('Leads', '${campaign.leads}', '↑ 15.3%', OSTheme.emeraldGreen),
              const SizedBox(width: 8),
              _detailStat('CPL', '₹${campaign.cpl.toStringAsFixed(0)}', '↓ 3.2%', OSTheme.purpleAccent),
            ],
          ),
          const SizedBox(height: 20),

          const Text('Performance Trend', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          const MiniLineChart(
            data: [2500, 4800, 7200, 8900, 11200],
            lineColor: OSTheme.purpleAccent,
            height: 160,
            labels: ['May 1', 'May 8', 'May 15', 'May 22', 'May 29'],
          ),

          const SizedBox(height: 24),
          const Text('Top Placements', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 12),
          _placementRow('Facebook Feed', '₹18,400', '40%', OSTheme.blueAccent),
          _placementRow('Instagram Feed', '₹12,300', '27%', OSTheme.purpleAccent),
          _placementRow('Audience Network', '₹7,900', '17%', OSTheme.amberWarning),
          _placementRow('Messenger Stories', '₹7,000', '16%', OSTheme.emeraldGreen),
        ],
      ),
    );
  }

  Widget _detailStat(String label, String val, String change, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: OSTheme.slateBorder),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: TextStyle(fontSize: 10, color: Colors.grey[600])),
            const SizedBox(height: 4),
            Text(val, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: OSTheme.navyPrimary)),
            Text(change, style: TextStyle(fontSize: 10, color: color, fontWeight: FontWeight.bold)),
          ],
        ),
      ),
    );
  }

  Widget _placementRow(String name, String spend, String share, Color color) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: OSTheme.slateBorder),
      ),
      child: Row(
        children: [
          Container(width: 8, height: 8, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
          const SizedBox(width: 10),
          Expanded(child: Text(name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13))),
          Text(spend, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
          const SizedBox(width: 12),
          Text(share, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
        ],
      ),
    );
  }

  Widget _buildAdSets() => const Center(child: Text('Ad Sets (3 Active)'));
  Widget _buildAds() => const Center(child: Text('Creatives & Copy (6 Live)'));
  Widget _buildPerformance() => const Center(child: Text('Conversion Funnel & Analytics'));
}
