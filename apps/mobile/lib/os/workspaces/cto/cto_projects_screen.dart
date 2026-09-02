import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';

class CTOProjectsScreen extends StatelessWidget {
  const CTOProjectsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Projects', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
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
                  Tab(text: 'All'),
                  Tab(text: 'Active'),
                  Tab(text: 'Planning'),
                  Tab(text: 'Completed'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildList(context, os, null),
            _buildList(context, os, 'ACTIVE'),
            _buildList(context, os, 'PLANNING'),
            _buildList(context, os, 'COMPLETED'),
          ],
        ),
      ),
    );
  }

  Widget _buildList(BuildContext context, OSProvider os, String? statusFilter) {
    var projects = os.projects;
    if (statusFilter != null) {
      projects = projects.where((p) => p.status == statusFilter).toList();
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: projects.length,
      itemBuilder: (ctx, i) {
        final p = projects[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (_) => CTOProjectDetailScreen(project: p)));
            },
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(p.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: (p.status == 'ACTIVE' ? OSTheme.emeraldGreen : Colors.indigo).withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          p.status,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: p.status == 'ACTIVE' ? OSTheme.emeraldGreen : Colors.indigo,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(p.description, style: TextStyle(fontSize: 12, color: Colors.grey[600])),
                  const SizedBox(height: 12),
                  LinearProgressIndicator(
                    value: p.progress / 100,
                    backgroundColor: OSTheme.slateBorder,
                    color: Colors.indigo,
                    minHeight: 6,
                    borderRadius: BorderRadius.circular(3),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Due: Jun 30, 2025', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
                      Text('${p.progress}%', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.indigo)),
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
}

class CTOProjectDetailScreen extends StatelessWidget {
  final dynamic project;
  const CTOProjectDetailScreen({super.key, required this.project});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 5,
      child: Scaffold(
        appBar: AppBar(
          title: Text(project.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          actions: [
            IconButton(icon: const Icon(Icons.more_vert, color: Colors.white), onPressed: () {}),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(
              color: Colors.white,
              child: const TabBar(
                isScrollable: true,
                labelColor: Colors.indigo,
                unselectedLabelColor: Colors.grey,
                indicatorColor: Colors.indigo,
                labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                tabs: [
                  Tab(text: 'Overview'),
                  Tab(text: 'Tasks'),
                  Tab(text: 'Milestones'),
                  Tab(text: 'Files'),
                  Tab(text: 'Activity'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildOverview(),
            _buildTasks(),
            _buildMilestones(),
            _buildFiles(),
            _buildActivity(),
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
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: OSTheme.emeraldGreen.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                child: const Text('In Progress', style: TextStyle(color: OSTheme.emeraldGreen, fontWeight: FontWeight.bold, fontSize: 11)),
              ),
              const Spacer(),
              const Text('Due: Jun 30, 2025', style: TextStyle(fontSize: 11, color: Colors.grey)),
            ],
          ),
          const SizedBox(height: 16),
          const Text('Progress', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 6),
          LinearProgressIndicator(
            value: project.progress / 100,
            backgroundColor: OSTheme.slateBorder,
            color: Colors.indigo,
            minHeight: 8,
            borderRadius: BorderRadius.circular(4),
          ),
          const SizedBox(height: 4),
          Align(
            alignment: Alignment.centerRight,
            child: Text('${project.progress}%', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.indigo)),
          ),
          const SizedBox(height: 16),

          Row(
            children: [
              _metricPill('54', 'Total Tasks'),
              const SizedBox(width: 8),
              _metricPill('42', 'Completed'),
              const SizedBox(width: 8),
              _metricPill('12', 'Open'),
              const SizedBox(width: 8),
              _metricPill('3', 'Overdue'),
            ],
          ),

          const SizedBox(height: 24),
          const Text('Milestones', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 12),
          _milestoneItem('Requirements & Spec', 'Completed', 'Apr 5, 2025', true),
          _milestoneItem('Database Schema & RLS', 'Completed', 'Apr 20, 2025', true),
          _milestoneItem('API & Mobile Client Port', 'In Progress', 'May 1 – Jun 10', false),
          _milestoneItem('Automated Testing', 'Pending', 'Jun 11 – Jun 20', false),
          _milestoneItem('Production Deployment', 'Pending', 'Jun 21 – Jun 30', false),
        ],
      ),
    );
  }

  Widget _metricPill(String val, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: OSTheme.slateBorder),
        ),
        child: Column(
          children: [
            Text(val, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16, color: Colors.indigo)),
            const SizedBox(height: 2),
            Text(label, style: TextStyle(fontSize: 9, color: Colors.grey[600])),
          ],
        ),
      ),
    );
  }

  Widget _milestoneItem(String title, String status, String date, bool done) {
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
          Icon(done ? Icons.check_circle : Icons.radio_button_unchecked,
              color: done ? OSTheme.emeraldGreen : Colors.grey, size: 20),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                Text(date, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: (done ? OSTheme.emeraldGreen : Colors.indigo).withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(
              status,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.bold,
                color: done ? OSTheme.emeraldGreen : Colors.indigo,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTasks() => const Center(child: Text('Project Tasks (54 items)'));
  Widget _buildMilestones() => const Center(child: Text('Milestone Gantt View'));
  Widget _buildFiles() => const Center(child: Text('Repository Files & Specs'));
  Widget _buildActivity() => const Center(child: Text('Git Commit Log & PRs'));
}
