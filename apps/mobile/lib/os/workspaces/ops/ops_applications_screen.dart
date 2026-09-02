import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';

class OpsApplicationsScreen extends StatelessWidget {
  const OpsApplicationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    return DefaultTabController(
      length: 5,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Applications', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          automaticallyImplyLeading: false,
          actions: [
            IconButton(icon: const Icon(Icons.search, color: Colors.white), onPressed: () {}),
            IconButton(icon: const Icon(Icons.filter_list, color: Colors.white), onPressed: () {}),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(color: Colors.white, child: const TabBar(
              isScrollable: true,
              labelColor: OSTheme.navyPrimary, unselectedLabelColor: Colors.grey, indicatorColor: OSTheme.navyPrimary,
              labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold), unselectedLabelStyle: TextStyle(fontSize: 12),
              tabs: [Tab(text: 'All'), Tab(text: 'New'), Tab(text: 'In Progress'), Tab(text: 'Pending Docs'), Tab(text: 'Completed')],
            )),
          ),
        ),
        body: TabBarView(children: [
          _list(os, null),
          _list(os, 'INTAKE'),
          _list(os, 'IN_PROGRESS'),
          _list(os, 'PENDING_DOCS'),
          _list(os, 'COMPLETED'),
        ]),
      ),
    );
  }

  Widget _list(OSProvider os, String? filter) {
    var apps = os.applications.toList();
    if (filter != null) apps = apps.where((a) => a.status == filter).toList();

    return Column(children: [
      // Search & Filter bar
      Padding(
        padding: const EdgeInsets.all(12),
        child: TextField(
          decoration: InputDecoration(
            hintText: 'Search applications...',
            hintStyle: TextStyle(fontSize: 13, color: Colors.grey[400]),
            prefixIcon: const Icon(Icons.search, size: 20),
            contentPadding: const EdgeInsets.symmetric(vertical: 8),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: OSTheme.slateBorder)),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: OSTheme.slateBorder)),
          ),
        ),
      ),
      // Filter chips
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Row(children: [
          _filterChip('Status ▼'), const SizedBox(width: 6),
          _filterChip('Service ▼'), const SizedBox(width: 6),
          _filterChip('Assignee ▼'), const SizedBox(width: 6),
          _filterChip('Sort ▼'),
        ]),
      ),
      const SizedBox(height: 8),
      Expanded(
        child: apps.isEmpty
          ? const Center(child: Text('No applications', style: TextStyle(color: Colors.grey)))
          : ListView.builder(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              itemCount: apps.length,
              itemBuilder: (ctx, i) => _appCard(ctx, apps[i]),
            ),
      ),
    ]);
  }

  Widget _filterChip(String label) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(color: OSTheme.slateBg, borderRadius: BorderRadius.circular(8), border: Border.all(color: OSTheme.slateBorder)),
    child: Text(label, style: const TextStyle(fontSize: 11)),
  );

  Widget _appCard(BuildContext context, dynamic app) {
    final slaColor = app.slaStatus == 'AT_RISK' ? OSTheme.amberWarning
        : (app.slaStatus == 'OVERDUE' ? OSTheme.roseDanger : OSTheme.emeraldGreen);
    final slaLabel = app.slaStatus == 'AT_RISK' ? 'SLA: At Risk'
        : (app.slaStatus == 'OVERDUE' ? 'SLA: Overdue' : 'SLA: On Time');
    final statusLabel = app.status == 'COMPLETED' ? 'Completed'
        : (app.status == 'IN_PROGRESS' ? 'In Progress'
        : (app.status == 'INTAKE' ? 'Pending Docs' : 'Payment Pending'));

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => _AppDetailScreen(app: app))),
        child: Padding(padding: const EdgeInsets.all(14), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text(app.id, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: OSTheme.blueAccent)),
            Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
              decoration: BoxDecoration(color: slaColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
              child: Text(slaLabel, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: slaColor))),
          ]),
          const SizedBox(height: 4),
          Text(app.customerName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
          Text(app.serviceName, style: TextStyle(fontSize: 12, color: Colors.grey[500])),
          Text('Due: ${app.slaDeadline}', style: TextStyle(fontSize: 11, color: Colors.grey[400])),
          const SizedBox(height: 6),
          Row(mainAxisAlignment: MainAxisAlignment.end, children: [
            Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: OSTheme.blueAccent.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
              child: Text(statusLabel, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.blueAccent))),
          ]),
        ])),
      ),
    );
  }
}

// Application Detail Screen
class _AppDetailScreen extends StatelessWidget {
  final dynamic app;
  const _AppDetailScreen({required this.app});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 5,
      child: Scaffold(
        appBar: AppBar(
          title: Text('Application ${app.id}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          actions: [IconButton(icon: const Icon(Icons.more_vert, color: Colors.white), onPressed: () {})],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(color: Colors.white, child: const TabBar(
              isScrollable: true,
              labelColor: OSTheme.navyPrimary, unselectedLabelColor: Colors.grey, indicatorColor: OSTheme.navyPrimary,
              labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
              tabs: [Tab(text: 'Timeline'), Tab(text: 'Details'), Tab(text: 'Documents'), Tab(text: 'Payments'), Tab(text: 'Tasks')],
            )),
          ),
        ),
        body: TabBarView(children: [
          _timeline(),
          _details(),
          _documents(),
          _payments(),
          _tasks(),
        ]),
      ),
    );
  }

  Widget _timeline() {
    final steps = [
      {'title': 'Application Created', 'date': 'May 12, 2025 10:15 AM', 'by': 'Kiosk Employee', 'done': true},
      {'title': 'Documents Uploaded', 'date': 'May 12, 2025 11:05 AM', 'by': 'Rohit Verma', 'done': true},
      {'title': 'Payment Received', 'date': 'May 13, 2025 02:30 PM', 'by': 'UPI/Verma', 'done': true, 'amount': '₹25,000'},
      {'title': 'Under Review', 'date': 'May 14, 2025 09:45 AM', 'by': 'Neha Sharma', 'done': true},
      {'title': 'Next Step: Document Verification', 'date': 'May 15, 2025 10:15 AM', 'by': 'Neha Sharma', 'done': false},
    ];

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        // Status badges
        Row(children: [
          Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(color: OSTheme.blueAccent.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
            child: const Text('In Progress', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: OSTheme.blueAccent))),
          const SizedBox(width: 8),
          Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(color: OSTheme.emeraldGreen.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
            child: const Text('SLA: On Time', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen))),
        ]),
        const SizedBox(height: 16),
        // Customer info card
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: OSTheme.slateBorder)),
          child: Row(children: [
            CircleAvatar(radius: 20, backgroundColor: OSTheme.blueAccent.withValues(alpha: 0.1),
              child: Text(app.customerName.substring(0, 2).toUpperCase(), style: const TextStyle(fontWeight: FontWeight.bold, color: OSTheme.blueAccent, fontSize: 12))),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(app.customerName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              Text(app.customerPhone, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
            ])),
            Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
              Text('Service', style: TextStyle(fontSize: 10, color: Colors.grey[400])),
              Text(app.serviceName, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
            ]),
          ]),
        ),
        const SizedBox(height: 20),
        // Timeline
        ...steps.map((s) => _timelineStep(s)),
        const SizedBox(height: 16),
        // Progress stepper
        const Text('Application Progress', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
        const SizedBox(height: 12),
        _progressStepper(),
      ]),
    );
  }

  Widget _timelineStep(Map<String, dynamic> step) {
    final done = step['done'] as bool;
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Column(children: [
        Container(width: 22, height: 22, decoration: BoxDecoration(
          color: done ? OSTheme.emeraldGreen : Colors.grey[300], shape: BoxShape.circle),
          child: Icon(done ? Icons.check : Icons.circle, color: Colors.white, size: 14)),
        Container(width: 2, height: 40, color: OSTheme.slateBorder),
      ]),
      const SizedBox(width: 12),
      Expanded(child: Padding(padding: const EdgeInsets.only(bottom: 12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(step['title'] as String, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: done ? OSTheme.navyPrimary : Colors.grey)),
        Row(children: [
          Text(step['date'] as String, style: TextStyle(fontSize: 10, color: Colors.grey[400])),
          if (step['amount'] != null) ...[const SizedBox(width: 8), Text(step['amount'] as String, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen))],
        ]),
        Text('by ${step['by']}', style: TextStyle(fontSize: 10, color: Colors.grey[400])),
      ]))),
    ]);
  }

  Widget _progressStepper() {
    final stages = ['Intake', 'Documents', 'Payment', 'Verification', 'Processing', 'Submission', 'Completion'];
    final current = app.currentStageNumber.clamp(0, stages.length - 1);
    return SingleChildScrollView(scrollDirection: Axis.horizontal, child: Row(
      children: List.generate(stages.length, (i) {
        final done = i < current;
        final active = i == current;
        return Row(children: [
          Column(children: [
            Container(width: 28, height: 28, decoration: BoxDecoration(
              color: done ? OSTheme.emeraldGreen : (active ? OSTheme.blueAccent : Colors.grey[300]), shape: BoxShape.circle),
              child: Icon(done ? Icons.check : (active ? Icons.play_arrow : Icons.circle), color: Colors.white, size: 14)),
            const SizedBox(height: 4),
            Text(stages[i], style: TextStyle(fontSize: 8, color: done ? OSTheme.emeraldGreen : Colors.grey)),
          ]),
          if (i < stages.length - 1) Container(width: 20, height: 2, color: done ? OSTheme.emeraldGreen : OSTheme.slateBorder),
        ]);
      }),
    ));
  }

  Widget _details() => const Center(child: Text('Details tab'));
  Widget _documents() => ListView(padding: const EdgeInsets.all(16), children: [
    _docRow('Passport Copy', 'Approved', OSTheme.emeraldGreen),
    _docRow('Photograph', 'Approved', OSTheme.emeraldGreen),
    _docRow('Address Proof', 'Pending Review', OSTheme.amberWarning),
    _docRow('Bank Statement', 'Pending Review', OSTheme.amberWarning),
    _docRow('Form 16 (Optional)', 'Approved', OSTheme.emeraldGreen),
    const SizedBox(height: 16),
    SizedBox(width: double.infinity, child: ElevatedButton(
      style: ElevatedButton.styleFrom(backgroundColor: OSTheme.emeraldGreen, foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
      onPressed: () {}, child: const Text('Upload Document', style: TextStyle(fontWeight: FontWeight.bold)))),
  ]);

  Widget _docRow(String name, String status, Color color) => Card(
    margin: const EdgeInsets.only(bottom: 8),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    child: ListTile(
      leading: Icon(Icons.insert_drive_file, color: color),
      title: Text(name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
      subtitle: Text('Uploaded: May 12, 2025', style: TextStyle(fontSize: 10, color: Colors.grey[400])),
      trailing: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
        child: Text(status, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: color))),
    ),
  );

  Widget _payments() => ListView(padding: const EdgeInsets.all(16), children: [
    _payRow('INV-2025-0523', '₹25,000', 'Paid', 'May 13, 2025', OSTheme.emeraldGreen),
    _payRow('INV-2025-0511', '₹10,000', 'Paid', 'May 12, 2025', OSTheme.emeraldGreen),
  ]);

  Widget _payRow(String inv, String amount, String status, String date, Color color) => Card(
    margin: const EdgeInsets.only(bottom: 8),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    child: ListTile(
      title: Text(inv, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
      subtitle: Text('$status\n$date', style: TextStyle(fontSize: 10, color: Colors.grey[400])),
      trailing: Text(amount, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: color)),
    ),
  );

  Widget _tasks() => ListView(padding: const EdgeInsets.all(16), children: [
    _taskRow('Verify documents for #VF1024', 'High', 'Due Today', OSTheme.roseDanger),
    _taskRow('Review application #VF1023', 'Medium', 'Due Tomorrow', OSTheme.amberWarning),
    _taskRow('Follow up payment #VF1022', 'Medium', 'Due May 20', OSTheme.amberWarning),
  ]);

  Widget _taskRow(String title, String priority, String due, Color color) => Card(
    margin: const EdgeInsets.only(bottom: 8),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    child: ListTile(
      leading: Container(width: 32, height: 32, decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
        child: Icon(Icons.task, color: color, size: 18)),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
      subtitle: Text(due, style: TextStyle(fontSize: 10, color: Colors.grey[400])),
      trailing: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
        child: Text(priority, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: color))),
    ),
  );
}
