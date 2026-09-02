import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';

class CEOApplicationsScreen extends StatelessWidget {
  const CEOApplicationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Applications', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          actions: [
            IconButton(icon: const Icon(Icons.search, color: Colors.white), onPressed: () {}),
            IconButton(icon: const Icon(Icons.filter_list, color: Colors.white), onPressed: () {}),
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
                unselectedLabelStyle: TextStyle(fontSize: 12),
                tabs: [
                  Tab(text: 'Overview'),
                  Tab(text: 'All'),
                  Tab(text: 'SLA Risk'),
                  Tab(text: 'Delayed'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildOverview(os),
            _buildAppList(os, filter: 'all'),
            _buildAppList(os, filter: 'risk'),
            _buildAppList(os, filter: 'delayed'),
          ],
        ),
      ),
    );
  }

  Widget _buildOverview(OSProvider os) {
    final newCount = os.applications.where((a) => a.status == 'INTAKE').length;
    final reviewCount = os.applications.where((a) => a.status == 'PROCESSING').length;
    final processingCount = os.applications.where((a) => a.status == 'IN_PROGRESS').length;
    final submittedCount = os.applications.where((a) => a.status == 'SUBMITTED').length;
    final completedCount = os.applications.where((a) => a.status == 'COMPLETED').length;

    final sections = [
      DonutSection(label: 'New', value: newCount > 0 ? newCount.toDouble() : 43, color: Colors.grey),
      DonutSection(label: 'Under Review', value: reviewCount > 0 ? reviewCount.toDouble() : 67, color: OSTheme.blueAccent),
      DonutSection(label: 'Processing', value: processingCount > 0 ? processingCount.toDouble() : 98, color: OSTheme.amberWarning),
      DonutSection(label: 'Submitted', value: submittedCount > 0 ? submittedCount.toDouble() : 41, color: OSTheme.purpleAccent),
      DonutSection(label: 'Completed', value: completedCount > 0 ? completedCount.toDouble() : 184, color: OSTheme.emeraldGreen),
    ];

    final total = sections.fold<double>(0, (s, e) => s + e.value);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Application Summary', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 16),
          Row(
            children: [
              DonutChartWidget(sections: sections, centerValue: total, centerLabel: 'Total', size: 150),
              const SizedBox(width: 20),
              Expanded(child: DonutLegend(sections: sections)),
            ],
          ),

          const SizedBox(height: 24),

          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Recent Applications', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
              TextButton(onPressed: () {}, child: const Text('View All', style: TextStyle(fontSize: 12))),
            ],
          ),
          const SizedBox(height: 8),
          ...os.applications.take(5).map((app) => _applicationCard(app)),
        ],
      ),
    );
  }

  Widget _applicationCard(dynamic app) {
    final statusColor = app.status == 'COMPLETED' ? OSTheme.emeraldGreen
        : (app.slaStatus == 'AT_RISK' ? OSTheme.amberWarning : OSTheme.blueAccent);
    final statusLabel = app.status == 'COMPLETED' ? 'Completed'
        : (app.status == 'IN_PROGRESS' ? 'In Progress'
        : (app.status == 'INTAKE' ? 'Processing' : 'Under Review'));

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          children: [
            CircleAvatar(
              radius: 18,
              backgroundColor: statusColor.withValues(alpha: 0.1),
              child: Icon(Icons.description, color: statusColor, size: 18),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(app.id, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: OSTheme.blueAccent)),
                  Text(app.serviceName, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
                  Text('May 20, 2025', style: TextStyle(fontSize: 10, color: Colors.grey[400])),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: statusColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
              child: Text(statusLabel, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: statusColor)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAppList(OSProvider os, {required String filter}) {
    var apps = os.applications.toList();
    if (filter == 'risk') apps = apps.where((a) => a.slaStatus == 'AT_RISK').toList();
    if (filter == 'delayed') apps = apps.where((a) => a.slaStatus == 'OVERDUE').toList();

    if (apps.isEmpty) return const Center(child: Text('No applications found', style: TextStyle(color: Colors.grey)));

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: apps.length,
      itemBuilder: (_, i) => _applicationCard(apps[i]),
    );
  }
}
