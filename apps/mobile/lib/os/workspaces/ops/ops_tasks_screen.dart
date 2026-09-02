import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';

class OpsTasksScreen extends StatelessWidget {
  const OpsTasksScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    return DefaultTabController(
      length: 3,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Tasks', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          automaticallyImplyLeading: false,
          actions: [IconButton(icon: const Icon(Icons.search, color: Colors.white), onPressed: () {}),
            IconButton(icon: const Icon(Icons.filter_list, color: Colors.white), onPressed: () {})],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(color: Colors.white, child: const TabBar(
              labelColor: OSTheme.navyPrimary, unselectedLabelColor: Colors.grey, indicatorColor: OSTheme.navyPrimary,
              labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
              tabs: [Tab(text: 'My Tasks (6)'), Tab(text: 'Assigned (8)'), Tab(text: 'All Tasks (14)')],
            )),
          ),
        ),
        body: TabBarView(children: [_taskList(os, 'my'), _taskList(os, 'assigned'), _taskList(os, 'all')]),
      ),
    );
  }

  Widget _taskList(OSProvider os, String filter) {
    final tasks = os.tasks;
    return Column(children: [
      Padding(padding: const EdgeInsets.all(12), child: TextField(
        decoration: InputDecoration(
          hintText: 'Search tasks...', hintStyle: TextStyle(fontSize: 13, color: Colors.grey[400]),
          prefixIcon: const Icon(Icons.search, size: 20),
          contentPadding: const EdgeInsets.symmetric(vertical: 8),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: OSTheme.slateBorder)),
          enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: OSTheme.slateBorder)),
        ),
      )),
      Expanded(
        child: tasks.isEmpty
          ? const Center(child: Text('No tasks', style: TextStyle(color: Colors.grey)))
          : ListView.builder(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            itemCount: tasks.length,
            itemBuilder: (_, i) {
              final t = tasks[i];
              final pColor = t.priority == 'HIGH' ? OSTheme.roseDanger : (t.priority == 'MEDIUM' ? OSTheme.amberWarning : OSTheme.emeraldGreen);
              return Card(
                margin: const EdgeInsets.only(bottom: 8),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                child: ListTile(
                  leading: Container(width: 32, height: 32, decoration: BoxDecoration(color: pColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                    child: Icon(t.status == 'DONE' ? Icons.check_circle : Icons.radio_button_unchecked, color: pColor, size: 18)),
                  title: Text(t.title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                  subtitle: Text('Due: ${t.dueDate}', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
                  trailing: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: pColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                    child: Text(t.priority, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: pColor)),
                  ),
                ),
              );
            },
          ),
      ),
    ]);
  }
}
