import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import '../workspaces/ceo_workspace_view.dart';
import '../workspaces/cto_workspace_view.dart';
import '../workspaces/marketing_workspace_view.dart';
import '../workspaces/operations_workspace_view.dart';
import '../workspaces/kiosk_workspace_view.dart';
import '../workspaces/client_workspace_view.dart';
import '../workspaces/admin_workspace_view.dart';
import '../widgets/activity_stream_sheet.dart';
import '../widgets/finbot_copilot_sheet.dart';
import '../widgets/universal_task_sheet.dart';
import '../widgets/global_search_delegate.dart';

class OSShellScreen extends StatelessWidget {
  const OSShellScreen({super.key});

  void _showRoleSelector(BuildContext context) {
    final os = context.read<OSProvider>();
    final roles = [
      {'code': 'CEO', 'name': 'Chief Executive Officer', 'color': OSTheme.blueAccent},
      {'code': 'CTO', 'name': 'Chief Technology Officer', 'color': Colors.indigo},
      {'code': 'MARKETING', 'name': 'Marketing & Growth Lead', 'color': OSTheme.purpleAccent},
      {'code': 'OPERATIONS', 'name': 'Tax Operations & Senior CA', 'color': Colors.lightBlue},
      {'code': 'KIOSK', 'name': 'Kiosk Counter Representative', 'color': OSTheme.emeraldGreen},
      {'code': 'CLIENT', 'name': 'Taxpayer / Client Portal', 'color': OSTheme.navyPrimary},
      {'code': 'SYSTEM_ADMIN', 'name': 'Platform Administrator', 'color': OSTheme.roseDanger},
    ];

    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Switch Workspace Role Viewport',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary),
            ),
            const Text('Single application core with role-tailored viewports', style: TextStyle(fontSize: 11, color: OSTheme.textSecondary)),
            const SizedBox(height: 16),
            ...roles.map((r) {
              final isSelected = os.activeRole == r['code'];
              final color = r['color'] as Color;
              return ListTile(
                leading: CircleAvatar(
                  backgroundColor: color.withOpacity(0.15),
                  child: Text(
                    r['code'].toString().substring(0, 1),
                    style: TextStyle(color: color, fontWeight: FontWeight.bold),
                  ),
                ),
                title: Text(r['name'].toString(), style: TextStyle(fontWeight: isSelected ? FontWeight.bold : FontWeight.normal, fontSize: 13)),
                subtitle: Text('Role: ${r['code']}', style: const TextStyle(fontSize: 11)),
                trailing: isSelected ? Icon(Icons.check_circle, color: color) : null,
                onTap: () {
                  os.setActiveRole(r['code'].toString());
                  Navigator.pop(ctx);
                },
              );
            }),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    Widget activeView;
    switch (os.activeRole) {
      case 'CEO':
        activeView = const CEOWorkspaceView();
        break;
      case 'CTO':
        activeView = const CTOWorkspaceView();
        break;
      case 'MARKETING':
        activeView = const MarketingWorkspaceView();
        break;
      case 'OPERATIONS':
        activeView = const OperationsWorkspaceView();
        break;
      case 'KIOSK':
        activeView = const KioskWorkspaceView();
        break;
      case 'CLIENT':
        activeView = const ClientWorkspaceView();
        break;
      case 'SYSTEM_ADMIN':
        activeView = const AdminWorkspaceView();
        break;
      default:
        activeView = const CEOWorkspaceView();
    }

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                gradient: const LinearGradient(colors: [Color(0xFF2563EB), Color(0xFF4F46E5)]),
                borderRadius: BorderRadius.circular(8),
              ),
              alignment: Alignment.center,
              child: const Text('VF', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
            ),
            const SizedBox(width: 8),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('VFinFit OS', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                Text(os.organization.name, style: const TextStyle(fontSize: 10, color: Colors.white70)),
              ],
            ),
          ],
        ),
        actions: [
          // Active Role Pill
          InkWell(
            onTap: () => _showRoleSelector(context),
            borderRadius: BorderRadius.circular(16),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              margin: const EdgeInsets.symmetric(vertical: 12),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.15),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.white24),
              ),
              child: Row(
                children: [
                  Text(os.activeRole, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                  const SizedBox(width: 4),
                  const Icon(Icons.arrow_drop_down, color: Colors.white, size: 16),
                ],
              ),
            ),
          ),
          IconButton(
            icon: const Icon(Icons.search, color: Colors.white),
            tooltip: 'Search Everything',
            onPressed: () => showSearch(context: context, delegate: GlobalSearchDelegate()),
          ),
          IconButton(
            icon: const Icon(Icons.bolt, color: Colors.white),
            tooltip: 'Activity Stream',
            onPressed: () => ActivityStreamSheet.show(context),
          ),
          IconButton(
            icon: const Icon(Icons.add_task, color: Colors.white),
            tooltip: 'New Task',
            onPressed: () => UniversalTaskSheet.show(context),
          ),
        ],
      ),
      body: SafeArea(child: activeView),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: OSTheme.navyPrimary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.smart_toy_outlined),
        label: const Text('FinBot AI', style: TextStyle(fontWeight: FontWeight.bold)),
        onPressed: () => FinBotCopilotSheet.show(context),
      ),
    );
  }
}
