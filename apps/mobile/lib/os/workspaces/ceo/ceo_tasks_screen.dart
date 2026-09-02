import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/charts.dart';

class CEOTasksScreen extends StatelessWidget {
  const CEOTasksScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Tasks', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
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
                isScrollable: false,
                labelColor: OSTheme.navyPrimary,
                unselectedLabelColor: Colors.grey,
                indicatorColor: OSTheme.navyPrimary,
                labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                unselectedLabelStyle: TextStyle(fontSize: 12),
                tabs: [
                  Tab(text: 'Overview'),
                  Tab(text: 'My Tasks'),
                  Tab(text: 'Assigned'),
                  Tab(text: 'All'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildOverview(os),
            _buildTaskList(os, filter: 'my'),
            _buildTaskList(os, filter: 'assigned'),
            _buildTaskList(os, filter: 'all'),
          ],
        ),
      ),
    );
  }

  Widget _buildOverview(OSProvider os) {
    final notStarted = os.tasks.where((t) => t.status == 'TODO').length;
    final inProgress = os.tasks.where((t) => t.status == 'IN_PROGRESS').length;
    final waiting = os.tasks.where((t) => t.status == 'WAITING').length;
    final completed = os.tasks.where((t) => t.status == 'DONE').length;
    final cancelled = os.tasks.where((t) => t.status == 'CANCELLED').length;
    final total = os.tasks.length;

    final sections = [
      DonutSection(label: 'Not Started', value: notStarted.toDouble(), color: Colors.grey),
      DonutSection(label: 'In Progress', value: inProgress > 0 ? inProgress.toDouble() : 48, color: OSTheme.blueAccent),
      DonutSection(label: 'Waiting', value: waiting > 0 ? waiting.toDouble() : 18, color: OSTheme.amberWarning),
      DonutSection(label: 'Completed', value: completed > 0 ? completed.toDouble() : 21, color: OSTheme.emeraldGreen),
      DonutSection(label: 'Cancelled', value: cancelled > 0 ? cancelled.toDouble() : 5, color: OSTheme.roseDanger),
    ];

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Task Summary', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 16),
          Row(
            children: [
              DonutChartWidget(
                sections: sections,
                centerValue: total > 0 ? total.toDouble() : 128,
                centerLabel: 'Total',
              ),
              const SizedBox(width: 20),
              Expanded(child: DonutLegend(sections: sections)),
            ],
          ),

          const SizedBox(height: 24),

          // Recent Tasks
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Recent Tasks', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
              TextButton(onPressed: () {}, child: const Text('View All', style: TextStyle(fontSize: 12))),
            ],
          ),
          const SizedBox(height: 8),
          _recentTask('Review Q2 Financial Report', 'Hub', 'High', OSTheme.roseDanger),
          _recentTask('Approve Marketing Budget', 'Trust', 'Medium', OSTheme.amberWarning),
          _recentTask('Follow up on Top Clients', 'AS', 'Medium', OSTheme.amberWarning),
          _recentTask('New Office Setup Approval', 'Due May 24', 'Low', OSTheme.emeraldGreen),
        ],
      ),
    );
  }

  Widget _recentTask(String title, String subtitle, String priority, Color color) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: OSTheme.slateBorder),
      ),
      child: Row(
        children: [
          Container(
            width: 32, height: 32,
            decoration: BoxDecoration(color: OSTheme.blueAccent.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
            child: const Icon(Icons.task_alt, color: OSTheme.blueAccent, size: 18),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                Text(subtitle, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
            child: Text(priority, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: color)),
          ),
        ],
      ),
    );
  }

  Widget _buildTaskList(OSProvider os, {required String filter}) {
    final tasks = os.tasks;
    if (tasks.isEmpty) {
      return const Center(child: Text('No tasks found', style: TextStyle(color: Colors.grey)));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: tasks.length,
      itemBuilder: (context, i) {
        final t = tasks[i];
        final priorityColor = t.priority == 'HIGH' ? OSTheme.roseDanger : (t.priority == 'MEDIUM' ? OSTheme.amberWarning : OSTheme.emeraldGreen);
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: ListTile(
            leading: Container(
              width: 36, height: 36,
              decoration: BoxDecoration(
                color: priorityColor.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(
                t.status == 'DONE' ? Icons.check_circle : Icons.radio_button_unchecked,
                color: priorityColor, size: 20,
              ),
            ),
            title: Text(t.title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
            subtitle: Text('${t.department} • Due: ${t.dueDate}', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
            trailing: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: priorityColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
              child: Text(t.priority, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: priorityColor)),
            ),
          ),
        );
      },
    );
  }
}
