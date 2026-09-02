import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';

class MarketingWorkspaceView extends StatelessWidget {
  const MarketingWorkspaceView({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Growth Header Card
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF2E1065), Color(0xFF4C1D95)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.purple.withOpacity(0.3),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text('Marketing & Growth Command', style: TextStyle(color: Colors.purpleAccent, fontSize: 10, fontWeight: FontWeight.bold)),
                ),
                const SizedBox(height: 12),
                const Text('Acquisition & SEO Intelligence', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white)),
                const SizedBox(height: 16),
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _MiniMktgStat('Total Spend', '₹70,000'),
                    _MiniMktgStat('Acquired Leads', '1,000'),
                    _MiniMktgStat('Overall ROAS', '6.6x'),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // Paid Campaigns
          const Text('Paid Campaigns & ROAS', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.campaigns.map((cmp) => Card(
            margin: const EdgeInsets.only(bottom: 10),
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
                          color: OSTheme.purpleAccent.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text('${cmp.roas}x ROAS', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.purpleAccent)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Spend: ₹${cmp.spend.toStringAsFixed(0)}', style: const TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
                      Text('Leads: ${cmp.leads} (CPL: ₹${cmp.cpl.toStringAsFixed(0)})', style: const TextStyle(fontSize: 12, color: OSTheme.blueAccent, fontWeight: FontWeight.bold)),
                      Text('Cust: ${cmp.customers}', style: const TextStyle(fontSize: 12, color: OSTheme.emeraldGreen, fontWeight: FontWeight.bold)),
                    ],
                  ),
                ],
              ),
            ),
          )),

          const SizedBox(height: 20),

          // Google Search Console Tracked Keywords
          const Text('Google Search Console (Rank Tracking)', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.keywords.map((kw) => Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              title: Text(kw.keyword, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              subtitle: Text('Search Volume: ${kw.searchVolume}/mo • Difficulty: ${kw.difficulty}', style: const TextStyle(fontSize: 11)),
              trailing: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: OSTheme.emeraldGreen.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text('Rank #${kw.currentPosition}', style: const TextStyle(fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen, fontSize: 12)),
              ),
            ),
          )),

          const SizedBox(height: 20),

          // Google Reviews & FinBot AI draft
          const Text('Google Business Reviews & AI Responses', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.reviews.map((rev) => Card(
            margin: const EdgeInsets.only(bottom: 10),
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
                        children: List.generate(
                          rev.rating,
                          (_) => const Icon(Icons.star, color: Colors.amber, size: 16),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text('"${rev.comment}"', style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: OSTheme.textPrimary)),
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: OSTheme.purpleAccent.withOpacity(0.08),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: OSTheme.purpleAccent.withOpacity(0.2)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.auto_awesome, color: OSTheme.purpleAccent, size: 14),
                            SizedBox(width: 4),
                            Text('FinBot AI Suggested Reply', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: OSTheme.purpleAccent)),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(rev.aiDraftResponse, style: const TextStyle(fontSize: 12)),
                        if (rev.status != 'PUBLISHED') ...[
                          const SizedBox(height: 8),
                          Align(
                            alignment: Alignment.centerRight,
                            child: ElevatedButton(
                              style: ElevatedButton.styleFrom(
                                backgroundColor: OSTheme.purpleAccent,
                                foregroundColor: Colors.white,
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                              ),
                              onPressed: () {
                                os.dispatchEvent('review.approved', {'reviewId': rev.id});
                              },
                              child: const Text('Approve & Publish', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          )),
        ],
      ),
    );
  }
}

class _MiniMktgStat extends StatelessWidget {
  final String label;
  final String value;
  const _MiniMktgStat(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(value, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
        Text(label, style: const TextStyle(color: Colors.white60, fontSize: 10)),
      ],
    );
  }
}
