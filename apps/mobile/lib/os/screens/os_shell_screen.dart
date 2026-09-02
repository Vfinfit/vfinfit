import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import '../workspaces/ceo/ceo_shell_screen.dart';
import '../workspaces/ops/ops_shell_screen.dart';
import '../workspaces/kiosk/kiosk_shell_screen.dart';
import '../workspaces/mktg/mktg_shell_screen.dart';
import '../workspaces/cto/cto_shell_screen.dart';
import '../workspaces/client_workspace_view.dart';
import '../workspaces/admin_workspace_view.dart';
import '../widgets/finbot_copilot_sheet.dart';

class OSShellScreen extends StatelessWidget {
  const OSShellScreen({super.key});

  static void showRoleSelector(BuildContext context) {
    final os = context.read<OSProvider>();
    final roles = [
      {'code': 'CEO', 'name': 'Chief Executive Officer', 'color': OSTheme.blueAccent},
      {'code': 'OPERATIONS', 'name': 'Tax Operations & Senior CA', 'color': Colors.lightBlue},
      {'code': 'KIOSK', 'name': 'Kiosk Counter Representative', 'color': OSTheme.emeraldGreen},
      {'code': 'MARKETING', 'name': 'Marketing & Growth Lead', 'color': OSTheme.purpleAccent},
      {'code': 'CTO', 'name': 'Chief Technology Officer', 'color': Colors.indigo},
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
            const Text('Single application core with role-tailored viewports',
                style: TextStyle(fontSize: 11, color: OSTheme.textSecondary)),
            const SizedBox(height: 16),
            ...roles.map((r) {
              final isSelected = os.activeRole == r['code'];
              final color = r['color'] as Color;
              return ListTile(
                leading: CircleAvatar(
                  backgroundColor: color.withValues(alpha: 0.15),
                  child: Text(
                    r['code'].toString().substring(0, 1),
                    style: TextStyle(color: color, fontWeight: FontWeight.bold),
                  ),
                ),
                title: Text(r['name'].toString(),
                    style: TextStyle(fontWeight: isSelected ? FontWeight.bold : FontWeight.normal, fontSize: 13)),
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
        activeView = const CEOShellScreen();
        break;
      case 'OPERATIONS':
        activeView = const OpsShellScreen();
        break;
      case 'KIOSK':
        activeView = const KioskShellScreen();
        break;
      case 'MARKETING':
        activeView = const MktgShellScreen();
        break;
      case 'CTO':
        activeView = const CTOShellScreen();
        break;
      case 'CLIENT':
        activeView = Scaffold(
          appBar: AppBar(
            title: const Text('Client Taxpayer Portal', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            actions: [
              IconButton(
                icon: const Icon(Icons.swap_horiz, color: Colors.white),
                tooltip: 'Switch Role',
                onPressed: () => showRoleSelector(context),
              ),
            ],
          ),
          body: const SafeArea(child: ClientWorkspaceView()),
        );
        break;
      case 'SYSTEM_ADMIN':
        activeView = Scaffold(
          appBar: AppBar(
            title: const Text('System Admin Portal', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            actions: [
              IconButton(
                icon: const Icon(Icons.swap_horiz, color: Colors.white),
                tooltip: 'Switch Role',
                onPressed: () => showRoleSelector(context),
              ),
            ],
          ),
          body: const SafeArea(child: AdminWorkspaceView()),
        );
        break;
      default:
        activeView = const CEOShellScreen();
    }

    return Stack(
      children: [
        activeView,
        // Role Switcher Floating Pill / Quick Trigger
        Positioned(
          bottom: 72,
          right: 16,
          child: FloatingActionButton.small(
            heroTag: 'role_switcher_fab',
            backgroundColor: OSTheme.navyPrimary.withValues(alpha: 0.9),
            foregroundColor: Colors.white,
            tooltip: 'Switch Role (${os.activeRole})',
            onPressed: () => showRoleSelector(context),
            child: const Icon(Icons.swap_horiz, size: 20),
          ),
        ),
        // FinBot Floating Assistant Trigger
        Positioned(
          bottom: 128,
          right: 16,
          child: FloatingActionButton.small(
            heroTag: 'finbot_fab',
            backgroundColor: OSTheme.purpleAccent.withValues(alpha: 0.9),
            foregroundColor: Colors.white,
            tooltip: 'FinBot AI Copilot',
            onPressed: () => FinBotCopilotSheet.show(context),
            child: const Icon(Icons.auto_awesome, size: 18),
          ),
        ),
      ],
    );
  }
}
