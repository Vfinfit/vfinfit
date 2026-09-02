import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';

class KioskMoreScreen extends StatelessWidget {
  const KioskMoreScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final user = os.currentUser;
    return Scaffold(
      appBar: AppBar(title: const Text('More', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)), automaticallyImplyLeading: false),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Container(padding: const EdgeInsets.all(16), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: OSTheme.slateBorder)),
          child: Row(children: [
            CircleAvatar(radius: 28, backgroundColor: OSTheme.emeraldGreen,
              child: Text(user.name.substring(0, 1), style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold))),
            const SizedBox(width: 14),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(user.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
              const Text('Kiosk Executive', style: TextStyle(fontSize: 12, color: OSTheme.emeraldGreen, fontWeight: FontWeight.w600)),
              const Text('Rajouri Garden Branch', style: TextStyle(fontSize: 11, color: Colors.grey)),
            ])),
            const Icon(Icons.chevron_right, color: Colors.grey),
          ])),
        const SizedBox(height: 16),
        _item(Icons.queue, 'Service Queue', badge: '6'),
        _item(Icons.task_alt, 'Tasks', badge: '4'),
        _item(Icons.timeline, 'Activity Feed'),
        _item(Icons.assessment, 'Reports'),
        _item(Icons.monetization_on, 'My Commission'),
        _item(Icons.analytics, 'Branch Performance'),
        _item(Icons.settings, 'Settings'),
        _item(Icons.help_outline, 'Help & Support'),
        const SizedBox(height: 16),
        ListTile(leading: const Icon(Icons.logout, color: OSTheme.roseDanger),
          title: const Text('Logout', style: TextStyle(color: OSTheme.roseDanger, fontWeight: FontWeight.bold)), onTap: () {}),
      ]),
    );
  }

  Widget _item(IconData icon, String title, {String? badge}) => Card(
    margin: const EdgeInsets.only(bottom: 6), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    child: ListTile(
      leading: Icon(icon, color: OSTheme.navyPrimary, size: 22),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 14)),
      trailing: Row(mainAxisSize: MainAxisSize.min, children: [
        if (badge != null) Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
          decoration: BoxDecoration(color: OSTheme.roseDanger, borderRadius: BorderRadius.circular(10)),
          child: Text(badge, style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold))),
        const SizedBox(width: 4),
        const Icon(Icons.chevron_right, color: Colors.grey, size: 18),
      ]),
      onTap: () {},
    ),
  );
}
