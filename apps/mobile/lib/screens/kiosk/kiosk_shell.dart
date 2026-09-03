import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../state/auth_provider.dart';
import 'kiosk_profile_sheet.dart';

class KioskShell extends StatelessWidget {
  final StatefulNavigationShell shell;

  const KioskShell({super.key, required this.shell});

  void _openProfile(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => const KioskProfileSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const emerald = Color(0xFF00B774);
    final user = context.watch<AuthProvider>().profile;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      appBar: AppBar(
        backgroundColor: navy,
        elevation: 0,
        titleSpacing: 16,
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.storefront, color: emerald, size: 12),
                  SizedBox(width: 4),
                  Text('KIOSK', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800, letterSpacing: 0.5)),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Kiosk Workstation',
                  style: TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w700),
                ),
                Text(
                  user?.name ?? 'Counter Operator',
                  style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 10.5, fontWeight: FontWeight.w500),
                ),
              ],
            ),
          ],
        ),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 12),
            child: IconButton(
              icon: CircleAvatar(
                radius: 16,
                backgroundColor: const Color(0xFF064E3B),
                child: Text(
                  (user?.name.isNotEmpty == true) ? user!.name.substring(0, 1).toUpperCase() : 'K',
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13),
                ),
              ),
              onPressed: () => _openProfile(context),
            ),
          ),
        ],
      ),
      body: shell,
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
        ),
        child: SafeArea(
          child: NavigationBar(
            backgroundColor: Colors.white,
            elevation: 0,
            indicatorColor: const Color(0xFFECFDF5),
            selectedIndex: shell.currentIndex,
            onDestinationSelected: (idx) => shell.goBranch(idx, initialLocation: idx == shell.currentIndex),
            destinations: const [
              NavigationDestination(
                icon: Icon(Icons.dashboard_outlined, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.dashboard, color: Color(0xFF047857)),
                label: 'Workstation',
              ),
              NavigationDestination(
                icon: Icon(Icons.people_outline, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.people, color: Color(0xFF047857)),
                label: 'Clients',
              ),
              NavigationDestination(
                icon: Icon(Icons.add_circle_outline, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.add_circle, color: Color(0xFF047857)),
                label: 'New Intake',
              ),
              NavigationDestination(
                icon: Icon(Icons.account_balance_wallet_outlined, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.account_balance_wallet, color: Color(0xFF047857)),
                label: 'Wallet',
              ),
              NavigationDestination(
                icon: Icon(Icons.task_outlined, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.task, color: Color(0xFF047857)),
                label: 'Tasks',
              ),
            ],
          ),
        ),
      ),
    );
  }
}
