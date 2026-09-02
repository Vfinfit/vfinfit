import 'package:flutter/material.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';

class CEORevenueScreen extends StatelessWidget {
  const CEORevenueScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 5,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Revenue', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(
              color: Colors.white,
              child: const TabBar(
                isScrollable: true,
                labelColor: OSTheme.navyPrimary,
                unselectedLabelColor: Colors.grey,
                indicatorColor: OSTheme.navyPrimary,
                labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                tabs: [Tab(text: '7D'), Tab(text: '30D'), Tab(text: '3M'), Tab(text: '6M'), Tab(text: '1Y')],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: List.generate(5, (_) => _buildRevenueContent()),
        ),
      ),
    );
  }

  Widget _buildRevenueContent() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Total Revenue', style: TextStyle(fontSize: 13, color: Colors.grey)),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              const Text('₹48,75,230', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w900, color: OSTheme.navyPrimary)),
              const SizedBox(width: 10),
              Text('↑ 16.6%', style: TextStyle(fontSize: 12, color: Colors.green[600], fontWeight: FontWeight.bold)),
              Text('  vs Apr 1 – Apr 30', style: TextStyle(fontSize: 10, color: Colors.grey[500])),
            ],
          ),
          const SizedBox(height: 16),
          const MiniLineChart(
            data: [2800000, 3200000, 3800000, 4200000, 4875230],
            lineColor: OSTheme.blueAccent,
            height: 180,
            labels: ['May 1', 'May 8', 'May 15', 'May 22', 'May 29'],
          ),
          const SizedBox(height: 24),
          const Text('Revenue Breakdown', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 12),
          _breakdownRow('Visa Services', '₹18,45,000', '37.8%', OSTheme.blueAccent),
          _breakdownRow('PAN Services', '₹9,80,000', '20.1%', OSTheme.purpleAccent),
          _breakdownRow('GST Services', '₹7,65,000', '15.7%', OSTheme.emeraldGreen),
          _breakdownRow('ITR Filing', '₹6,20,000', '12.7%', OSTheme.amberWarning),
          _breakdownRow('Other Services', '₹6,65,230', '13.7%', Colors.grey),
        ],
      ),
    );
  }

  Widget _breakdownRow(String service, String amount, String pct, Color color) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: OSTheme.slateBorder),
      ),
      child: Row(
        children: [
          Container(width: 4, height: 32, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2))),
          const SizedBox(width: 12),
          Expanded(child: Text(service, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13))),
          Text(amount, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
          const SizedBox(width: 10),
          Text(pct, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
        ],
      ),
    );
  }
}
