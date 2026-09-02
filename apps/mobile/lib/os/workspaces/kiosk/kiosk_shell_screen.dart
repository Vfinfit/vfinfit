import 'package:flutter/material.dart';
import '../../theme/os_theme.dart';
import 'kiosk_home_tab.dart';
import 'kiosk_customers_screen.dart';
import 'kiosk_tasks_screen.dart';
import 'kiosk_more_screen.dart';

class KioskShellScreen extends StatefulWidget {
  const KioskShellScreen({super.key});
  @override
  State<KioskShellScreen> createState() => _KioskShellScreenState();
}

class _KioskShellScreenState extends State<KioskShellScreen> {
  int _idx = 0;
  final _pages = const [KioskHomeTab(), KioskCustomersScreen(), SizedBox(), KioskTasksScreen(), KioskMoreScreen()];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _idx == 2 ? 0 : _idx, children: _pages),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(border: Border(top: BorderSide(color: OSTheme.slateBorder, width: 0.5))),
        child: BottomNavigationBar(
          currentIndex: _idx,
          onTap: (i) { if (i == 2) { _showQuick(context); return; } setState(() => _idx = i); },
          type: BottomNavigationBarType.fixed, backgroundColor: Colors.white,
          selectedItemColor: OSTheme.navyPrimary, unselectedItemColor: Colors.grey,
          selectedFontSize: 11, unselectedFontSize: 11,
          items: [
            const BottomNavigationBarItem(icon: Icon(Icons.home_rounded), label: 'Home'),
            const BottomNavigationBarItem(icon: Icon(Icons.people), label: 'Customers'),
            BottomNavigationBarItem(icon: Container(width: 44, height: 44,
              decoration: BoxDecoration(color: OSTheme.emeraldGreen, borderRadius: BorderRadius.circular(14)),
              child: const Icon(Icons.add, color: Colors.white, size: 28)), label: ''),
            const BottomNavigationBarItem(icon: Icon(Icons.task_alt), label: 'Tasks'),
            const BottomNavigationBarItem(icon: Icon(Icons.more_horiz), label: 'More'),
          ],
        ),
      ),
    );
  }

  void _showQuick(BuildContext ctx) {
    showModalBottomSheet(context: ctx, shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (c) => Padding(padding: const EdgeInsets.all(24), child: Column(mainAxisSize: MainAxisSize.min, children: [
        const Text('Quick Actions', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
        const SizedBox(height: 16),
        _act(c, Icons.person_add, 'New Customer', OSTheme.blueAccent),
        _act(c, Icons.add_circle, 'New Application', OSTheme.emeraldGreen),
        _act(c, Icons.upload_file, 'Upload Document', OSTheme.purpleAccent),
        _act(c, Icons.qr_code, 'Collect Payment', OSTheme.amberWarning),
      ])));
  }

  Widget _act(BuildContext c, IconData ic, String l, Color col) => ListTile(
    leading: CircleAvatar(backgroundColor: col.withValues(alpha: 0.1), child: Icon(ic, color: col, size: 20)),
    title: Text(l, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
    trailing: const Icon(Icons.chevron_right, size: 18), onTap: () => Navigator.pop(c));
}
