import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import 'ceo_home_tab.dart';
import 'ceo_tasks_screen.dart';
import 'ceo_alerts_screen.dart';
import 'ceo_more_screen.dart';

class CEOShellScreen extends StatefulWidget {
  const CEOShellScreen({super.key});

  @override
  State<CEOShellScreen> createState() => _CEOShellScreenState();
}

class _CEOShellScreenState extends State<CEOShellScreen> {
  int _currentIndex = 0;

  final _pages = const [
    CEOHomeTab(),
    CEOTasksScreen(),
    SizedBox(), // placeholder for FAB
    CEOAlertsScreen(),
    CEOMoreScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _currentIndex == 2 ? 0 : _currentIndex,
        children: _pages,
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: OSTheme.slateBorder, width: 0.5)),
        ),
        child: BottomNavigationBar(
          currentIndex: _currentIndex,
          onTap: (i) {
            if (i == 2) {
              // Center FAB action — show task creation or quick action
              _showQuickActions(context);
              return;
            }
            setState(() => _currentIndex = i);
          },
          type: BottomNavigationBarType.fixed,
          backgroundColor: Colors.white,
          selectedItemColor: OSTheme.navyPrimary,
          unselectedItemColor: Colors.grey,
          selectedFontSize: 11,
          unselectedFontSize: 11,
          items: [
            const BottomNavigationBarItem(icon: Icon(Icons.home_rounded), label: 'Home'),
            const BottomNavigationBarItem(icon: Icon(Icons.task_alt), label: 'Tasks'),
            BottomNavigationBarItem(
              icon: Container(
                width: 44, height: 44,
                decoration: BoxDecoration(
                  color: OSTheme.navyPrimary,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: const Icon(Icons.add, color: Colors.white, size: 28),
              ),
              label: '',
            ),
            BottomNavigationBarItem(
              icon: Stack(
                children: [
                  const Icon(Icons.notifications_outlined),
                  Positioned(
                    right: 0, top: 0,
                    child: Container(
                      width: 14, height: 14,
                      decoration: const BoxDecoration(color: OSTheme.roseDanger, shape: BoxShape.circle),
                      alignment: Alignment.center,
                      child: Consumer<OSProvider>(
                        builder: (_, os, __) => Text(
                          '${os.notifications.where((n) => !n.isRead).length}',
                          style: const TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              label: 'Alerts',
            ),
            const BottomNavigationBarItem(icon: Icon(Icons.more_horiz), label: 'More'),
          ],
        ),
      ),
    );
  }

  void _showQuickActions(BuildContext context) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('Quick Actions', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
            const SizedBox(height: 16),
            _actionTile(ctx, Icons.add_task, 'Create New Task', OSTheme.blueAccent, () {
              Navigator.pop(ctx);
              // Will navigate to task creation
            }),
            _actionTile(ctx, Icons.rate_review, 'Review Approvals', OSTheme.purpleAccent, () {
              Navigator.pop(ctx);
            }),
            _actionTile(ctx, Icons.analytics, 'View Reports', OSTheme.emeraldGreen, () {
              Navigator.pop(ctx);
            }),
            _actionTile(ctx, Icons.people, 'View Clients', OSTheme.navyPrimary, () {
              Navigator.pop(ctx);
            }),
          ],
        ),
      ),
    );
  }

  Widget _actionTile(BuildContext ctx, IconData icon, String label, Color color, VoidCallback onTap) {
    return ListTile(
      leading: CircleAvatar(
        backgroundColor: color.withValues(alpha: 0.1),
        child: Icon(icon, color: color, size: 20),
      ),
      title: Text(label, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
      trailing: const Icon(Icons.chevron_right, size: 18),
      onTap: onTap,
    );
  }
}
