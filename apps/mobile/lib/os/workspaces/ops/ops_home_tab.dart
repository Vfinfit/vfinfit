import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';
import '../../widgets/live_bell_icon.dart';

class OpsHomeTab extends StatelessWidget {
  const OpsHomeTab({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final user = os.currentUser;

    return Scaffold(
      appBar: AppBar(
        title: Row(children: [
          const Text('Operations Dashboard', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const Spacer(),
          const LiveBellIcon(),
          const SizedBox(width: 4),
          CircleAvatar(radius: 16, backgroundColor: Colors.white24,
            child: Text(user.name.substring(0, 1), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13))),
        ]),
        automaticallyImplyLeading: false,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Good morning,', style: TextStyle(fontSize: 13, color: Colors.grey[600])),
            Text(user.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            Text("Here's what's happening today.", style: TextStyle(fontSize: 12, color: Colors.grey[500])),
            const SizedBox(height: 6),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(color: OSTheme.slateBg, borderRadius: BorderRadius.circular(8), border: Border.all(color: OSTheme.slateBorder)),
              child: const Text('May 1 – May 31, 2025  ▼', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            ),
            const SizedBox(height: 16),

            // Stats row
            Row(children: [
              _stat('New Applications', '43', '↑ 18.6%', OSTheme.blueAccent),
              const SizedBox(width: 8),
              _stat('Docs Pending', '67', '↑ 12.4%', OSTheme.amberWarning),
              const SizedBox(width: 8),
              _stat('Payment Pending', '28', '↑ 6.3%', OSTheme.roseDanger),
            ]),
            const SizedBox(height: 10),
            Row(children: [
              _stat('In Progress', '128', '↑ 16.8%', OSTheme.emeraldGreen),
              const SizedBox(width: 8),
              _stat('Completed', '86', '↑ 21.7%', OSTheme.purpleAccent),
              const SizedBox(width: 8),
              _stat('Overdue', '12', '↑ 14.2%', OSTheme.roseDanger),
            ]),

            const SizedBox(height: 20),

            // SLA Overview
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              const Text('SLA Overview', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
              Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: OSTheme.slateBg, borderRadius: BorderRadius.circular(6)),
                child: const Text('This Month ▼', style: TextStyle(fontSize: 11))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              DonutChartWidget(
                sections: [
                  const DonutSection(label: 'On Time', value: 82, color: OSTheme.emeraldGreen),
                  const DonutSection(label: 'At Risk', value: 11, color: OSTheme.amberWarning),
                  const DonutSection(label: 'Overdue', value: 7, color: OSTheme.roseDanger),
                ],
                centerValue: 82,
                centerLabel: '%',
                size: 130,
              ),
              const SizedBox(width: 16),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                _slaRow('On Time', '82%', OSTheme.emeraldGreen),
                _slaRow('At Risk', '11%', OSTheme.amberWarning),
                _slaRow('Overdue', '7%', OSTheme.roseDanger),
              ])),
            ]),

            const SizedBox(height: 20),

            // Quick Actions
            const Text('Quick Actions', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            const SizedBox(height: 12),
            Row(children: [
              _quickAction(Icons.add_circle, 'New\nApplication', OSTheme.blueAccent),
              const SizedBox(width: 10),
              _quickAction(Icons.upload_file, 'Upload\nDocument', OSTheme.emeraldGreen),
              const SizedBox(width: 10),
              _quickAction(Icons.payment, 'Request\nPayment', OSTheme.purpleAccent),
              const SizedBox(width: 10),
              _quickAction(Icons.person_add, 'Add\nClient', OSTheme.navyPrimary),
              const SizedBox(width: 10),
              _quickAction(Icons.task, 'View\nTasks', OSTheme.amberWarning),
            ]),

            const SizedBox(height: 24),

            // Recent Applications
            const Text('Recent Applications', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            const SizedBox(height: 10),
            ...os.applications.take(3).map((app) => _appCard(app)),
          ],
        ),
      ),
    );
  }

  Widget _stat(String label, String value, String change, Color color) {
    return Expanded(child: Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: OSTheme.slateBorder)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: TextStyle(fontSize: 9, color: Colors.grey[600])),
        const SizedBox(height: 2),
        Text(value, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: color)),
        Text(change, style: TextStyle(fontSize: 9, color: Colors.green[600], fontWeight: FontWeight.bold)),
      ]),
    ));
  }

  Widget _slaRow(String label, String pct, Color color) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 4),
    child: Row(children: [
      Container(width: 10, height: 10, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2))),
      const SizedBox(width: 8),
      Text(label, style: const TextStyle(fontSize: 12)),
      const Spacer(),
      Text(pct, style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: color)),
    ]),
  );

  Widget _quickAction(IconData icon, String label, Color color) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(vertical: 14),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(12)),
      child: Column(children: [
        Icon(icon, color: color, size: 24),
        const SizedBox(height: 4),
        Text(label, style: TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: color), textAlign: TextAlign.center),
      ]),
    ),
  );

  Widget _appCard(dynamic app) {
    final statusColor = app.slaStatus == 'AT_RISK' ? OSTheme.amberWarning : OSTheme.emeraldGreen;
    final statusLabel = app.slaStatus == 'AT_RISK' ? 'SLA: At Risk' : 'SLA: On Time';
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(padding: const EdgeInsets.all(14), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text(app.id, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: OSTheme.blueAccent)),
          Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(color: statusColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
            child: Text(statusLabel, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: statusColor))),
        ]),
        const SizedBox(height: 4),
        Text(app.customerName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
        Text(app.serviceName, style: TextStyle(fontSize: 12, color: Colors.grey[500])),
        Text('Due: May 28, 2025', style: TextStyle(fontSize: 11, color: Colors.grey[400])),
        const SizedBox(height: 8),
        LinearProgressIndicator(value: app.stageProgressPercent / 100, backgroundColor: OSTheme.slateBorder, color: OSTheme.blueAccent, minHeight: 5, borderRadius: BorderRadius.circular(3)),
        const SizedBox(height: 4),
        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text('Stage: ${app.currentStageName}', style: TextStyle(fontSize: 10, color: Colors.grey[500])),
          Text('${app.stageProgressPercent}%', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold)),
        ]),
      ])),
    );
  }
}
