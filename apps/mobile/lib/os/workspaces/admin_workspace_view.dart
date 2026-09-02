import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';

class AdminWorkspaceView extends StatelessWidget {
  const AdminWorkspaceView({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Admin Security Banner
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF881337), Color(0xFF4C0519)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: OSTheme.roseDanger.withOpacity(0.3),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text('System Administration & Governance', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                ),
                const SizedBox(height: 12),
                const Text('Security, Roles & Audit Trail', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white)),
                const SizedBox(height: 12),
                const Text('Strict Server-Side Supabase Row Level Security (RLS) Active.', style: TextStyle(color: Colors.white70, fontSize: 12)),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // User Directory & Role Bindings
          const Text('Staff Directory & Multi-Role Bindings', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.users.map((u) => Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: OSTheme.navyPrimary,
                child: Text(u.name.substring(0, 1), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
              ),
              title: Text(u.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              subtitle: Text('${u.department} • Roles: ${u.roles.join(', ')}', style: const TextStyle(fontSize: 11)),
              trailing: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: OSTheme.emeraldGreen.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(u.status, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen)),
              ),
            ),
          )),

          const SizedBox(height: 20),

          // Security Audit Trail
          const Text('Security Audit Trail (Immutable)', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.auditLogs.map((aud) => Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('${aud.actor} (${aud.actorRole})', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: OSTheme.blueAccent)),
                      Text(aud.timestamp, style: const TextStyle(fontSize: 10, color: OSTheme.textSecondary)),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text('Action: ${aud.action} • Entity: ${aud.entity} #${aud.entityId}', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 2),
                  Text(aud.details, style: const TextStyle(fontSize: 11, color: OSTheme.textSecondary)),
                ],
              ),
            ),
          )),
        ],
      ),
    );
  }
}
