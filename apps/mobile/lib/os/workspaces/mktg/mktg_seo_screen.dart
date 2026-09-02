import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';

class MktgSEOScreen extends StatelessWidget {
  const MktgSEOScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('SEO & Search Console', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          automaticallyImplyLeading: false,
          actions: [
            IconButton(icon: const Icon(Icons.search, color: Colors.white), onPressed: () {}),
            IconButton(icon: const Icon(Icons.refresh, color: Colors.white), onPressed: () {}),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(
              color: Colors.white,
              child: const TabBar(
                isScrollable: false,
                labelColor: OSTheme.navyPrimary,
                unselectedLabelColor: Colors.grey,
                indicatorColor: OSTheme.navyPrimary,
                labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                tabs: [
                  Tab(text: 'Overview'),
                  Tab(text: 'Keywords'),
                  Tab(text: 'Content'),
                  Tab(text: 'Reviews'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildOverview(os),
            _buildKeywords(os),
            _buildContent(),
            _buildReviews(os),
          ],
        ),
      ),
    );
  }

  Widget _buildOverview(OSProvider os) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: OSTheme.slateBg,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: OSTheme.slateBorder),
            ),
            child: const Row(
              children: [
                Icon(Icons.language, size: 18, color: OSTheme.blueAccent),
                SizedBox(width: 8),
                Text('vfinfit.com', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                Spacer(),
                Text('Domain Authority: 34', style: TextStyle(fontSize: 11, color: Colors.grey)),
              ],
            ),
          ),
          const SizedBox(height: 16),

          Row(
            children: [
              _metricBox('Organic Traffic', '8,456', '↑ 16.6%', OSTheme.emeraldGreen),
              const SizedBox(width: 8),
              _metricBox('Keywords', '1,245', '↑ 12.3%', OSTheme.blueAccent),
              const SizedBox(width: 8),
              _metricBox('Avg. Position', '23.6', '↑ 3.2', OSTheme.purpleAccent),
            ],
          ),
          const SizedBox(height: 20),

          const Text('Performance Trend', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          const MiniLineChart(
            data: [4200, 5600, 6800, 7500, 8456],
            lineColor: OSTheme.emeraldGreen,
            height: 160,
            labels: ['May 1', 'May 8', 'May 15', 'May 22', 'May 29'],
          ),

          const SizedBox(height: 24),

          // Top Keywords
          const Text('Top Performing Keywords', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.keywords.take(4).map((kw) => _kwRow(kw.keyword, '#${kw.currentPosition}', '${kw.searchVolume}/mo', kw.currentPosition <= 3)),
        ],
      ),
    );
  }

  Widget _metricBox(String label, String val, String change, Color color) {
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
            Text(val, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: color)),
            Text(change, style: const TextStyle(fontSize: 10, color: Colors.green, fontWeight: FontWeight.bold)),
          ],
        ),
      ),
    );
  }

  Widget _kwRow(String kw, String rank, String vol, bool topRank) {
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
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(kw, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                Text('Vol: $vol', style: TextStyle(fontSize: 10, color: Colors.grey[500])),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: (topRank ? OSTheme.emeraldGreen : OSTheme.blueAccent).withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(
              'Rank $rank',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 12,
                color: topRank ? OSTheme.emeraldGreen : OSTheme.blueAccent,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildKeywords(OSProvider os) {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: os.keywords.length,
      itemBuilder: (_, i) {
        final kw = os.keywords[i];
        return _kwRow(kw.keyword, '#${kw.currentPosition}', '${kw.searchVolume}/mo', kw.currentPosition <= 3);
      },
    );
  }

  Widget _buildContent() {
    final posts = [
      {'title': 'How to File ITR for FY 2024-25', 'views': '1,245', 'status': 'Published'},
      {'title': 'GST Registration Process in 2025', 'views': '987', 'status': 'Published'},
      {'title': 'Documents Required for Company Registration', 'views': '845', 'status': 'Published'},
      {'title': 'PAN Card Apply Online - Step by Step', 'views': '512', 'status': 'Draft'},
    ];
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: posts.length,
      itemBuilder: (_, i) {
        final p = posts[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: ListTile(
            leading: const Icon(Icons.article, color: OSTheme.blueAccent),
            title: Text(p['title']!, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
            subtitle: Text('Status: ${p['status']}', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
            trailing: Text('${p['views']} views', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
          ),
        );
      },
    );
  }

  Widget _buildReviews(OSProvider os) {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: os.reviews.length,
      itemBuilder: (_, i) {
        final rev = os.reviews[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(rev.author, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                    Row(
                      children: List.generate(5, (s) => Icon(Icons.star, color: s < rev.rating ? Colors.amber : Colors.grey[300], size: 16)),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text('"${rev.comment}"', style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic)),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: OSTheme.purpleAccent.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.auto_awesome, color: OSTheme.purpleAccent, size: 14),
                          SizedBox(width: 4),
                          Text('FinBot AI Draft Response', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.purpleAccent)),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(rev.aiDraftResponse, style: const TextStyle(fontSize: 11)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
