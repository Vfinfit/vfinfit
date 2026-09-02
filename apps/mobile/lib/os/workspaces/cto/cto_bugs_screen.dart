import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';

class CTOBugsScreen extends StatelessWidget {
  const CTOBugsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return DefaultTabController(
      length: 3,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Bugs & Issues', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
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
                labelColor: Colors.indigo,
                unselectedLabelColor: Colors.grey,
                indicatorColor: Colors.indigo,
                labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                tabs: [
                  Tab(text: 'Open (23)'),
                  Tab(text: 'In Progress (7)'),
                  Tab(text: 'Resolved'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildBugList(os, 'OPEN'),
            _buildBugList(os, 'IN_PROGRESS'),
            _buildBugList(os, 'RESOLVED'),
          ],
        ),
      ),
    );
  }

  Widget _buildBugList(OSProvider os, String status) {
    final bugs = [
      {'title': 'Login fails randomly on cold boot', 'project': 'VFinFit Mobile', 'tag': '#BUG-1023', 'sev': 'Critical', 'time': '2h ago'},
      {'title': 'Invoice total mismatch in PDF generator', 'project': 'Platform API', 'tag': '#BUG-1021', 'sev': 'High', 'time': '5h ago'},
      {'title': 'File upload stuck at 99% on poor 3G networks', 'project': 'Client Portal', 'tag': '#BUG-1020', 'sev': 'High', 'time': '1d ago'},
      {'title': 'Mobile bottom drawer not closing on ESC', 'project': 'Kiosk Terminal', 'tag': '#BUG-1018', 'sev': 'Medium', 'time': '1d ago'},
      {'title': 'Payment gateway webhook timeout after 30s', 'project': 'Core Engine', 'tag': '#BUG-1017', 'sev': 'Medium', 'time': '2d ago'},
    ];

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: bugs.length,
      itemBuilder: (_, i) {
        final b = bugs[i];
        final isCrit = b['sev'] == 'Critical';
        final isHigh = b['sev'] == 'High';
        final col = isCrit ? OSTheme.roseDanger : (isHigh ? OSTheme.amberWarning : Colors.indigo);

        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(color: col.withValues(alpha: 0.1), shape: BoxShape.circle),
                  child: Icon(Icons.bug_report, color: col, size: 18),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(b['title']!, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                      const SizedBox(height: 4),
                      Text('${b['project']} • ${b['tag']}', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(color: col.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                      child: Text(b['sev']!, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: col)),
                    ),
                    const SizedBox(height: 4),
                    Text(b['time']!, style: TextStyle(fontSize: 10, color: Colors.grey[400])),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
