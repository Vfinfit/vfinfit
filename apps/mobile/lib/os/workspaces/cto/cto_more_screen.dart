import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import 'cto_health_screen.dart';

class CTOMoreScreen extends StatelessWidget {
  const CTOMoreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final user = os.currentUser;

    return Scaffold(
      appBar: AppBar(
        title: const Text('More', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        automaticallyImplyLeading: false,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Profile Card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: OSTheme.slateBorder),
            ),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: Colors.indigo,
                  child: Text(user.name.substring(0, 1),
                      style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold)),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(user.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                      const Text('CTO', style: TextStyle(fontSize: 12, color: Colors.indigo, fontWeight: FontWeight.w600)),
                      Text(user.email, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
                    ],
                  ),
                ),
                const Icon(Icons.chevron_right, color: Colors.grey),
              ],
            ),
          ),
          const SizedBox(height: 16),

          _menuCard(Icons.source, 'Repositories & Git Sync', badge: '5 Repos'),
          _menuCard(Icons.integration_instructions, 'Integrations & API Keys', badge: '7 Active'),
          _menuCard(Icons.health_and_safety, 'System Health & SLA', onTap: () {
            Navigator.push(context, MaterialPageRoute(builder: (_) => const CTOHealthScreen()));
          }),
          _menuCard(Icons.people, 'Team Directory'),
          _menuCard(Icons.analytics, 'Engineering Reports & Velocity'),
          _menuCard(Icons.settings, 'Settings'),
          _menuCard(Icons.notifications, 'Notifications', badge: '8'),
          _menuCard(Icons.help_outline, 'Help & Support'),

          const SizedBox(height: 16),
          ListTile(
            leading: const Icon(Icons.logout, color: OSTheme.roseDanger),
            title: const Text('Logout', style: TextStyle(color: OSTheme.roseDanger, fontWeight: FontWeight.bold)),
            onTap: () {},
          ),
        ],
      ),
    );
  }

  Widget _menuCard(IconData icon, String title, {String? badge, VoidCallback? onTap}) {
    return Card(
      margin: const EdgeInsets.only(bottom: 6),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ListTile(
        leading: Icon(icon, color: Colors.indigo, size: 22),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 14)),
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (badge != null)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(color: Colors.indigo.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
                child: Text(badge, style: const TextStyle(color: Colors.indigo, fontSize: 10, fontWeight: FontWeight.bold)),
              ),
            const SizedBox(width: 4),
            const Icon(Icons.chevron_right, color: Colors.grey, size: 18),
          ],
        ),
        onTap: onTap ?? () {},
      ),
    );
  }
}
