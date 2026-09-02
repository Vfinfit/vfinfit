import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';

class KioskTasksScreen extends StatelessWidget {
  const KioskTasksScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    return Scaffold(
      appBar: AppBar(title: const Text('Tasks', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)), automaticallyImplyLeading: false),
      body: ListView.builder(
        padding: const EdgeInsets.all(16), itemCount: os.tasks.length,
        itemBuilder: (_, i) {
          final t = os.tasks[i];
          final pColor = t.priority == 'HIGH' ? OSTheme.roseDanger : (t.priority == 'MEDIUM' ? OSTheme.amberWarning : OSTheme.emeraldGreen);
          return Card(margin: const EdgeInsets.only(bottom: 8), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            child: ListTile(
              leading: Container(width: 32, height: 32, decoration: BoxDecoration(color: pColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                child: Icon(Icons.task, color: pColor, size: 18)),
              title: Text(t.title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
              subtitle: Text('Due: ${t.dueDate}', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
              trailing: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(color: pColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                child: Text(t.priority, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: pColor))),
            ));
        },
      ),
    );
  }
}
