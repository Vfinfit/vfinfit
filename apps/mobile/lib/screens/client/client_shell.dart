import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../state/auth_provider.dart';
import 'client_profile_sheet.dart';

class ClientShell extends StatelessWidget {
  final StatefulNavigationShell shell;

  const ClientShell({super.key, required this.shell});

  void _openProfile(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => const ClientProfileSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const blueAccent = Color(0xFF2563EB);
    final user = context.watch<AuthProvider>().profile;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      appBar: AppBar(
        backgroundColor: navy,
        elevation: 0,
        titleSpacing: 16,
        title: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: Image.asset(
                'assets/icon/icon.png',
                width: 32,
                height: 32,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => const Icon(Icons.shield, color: Colors.white, size: 24),
              ),
            ),
            const SizedBox(width: 10),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Vfinfit',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                  ),
                ),
                Text(
                  user?.name ?? 'Client Portal',
                  style: const TextStyle(
                    color: Color(0xFF94A3B8),
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                  ),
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
                backgroundColor: const Color(0xFF1E3A8A),
                child: Text(
                  (user?.name.isNotEmpty == true)
                      ? user!.name.substring(0, 1).toUpperCase()
                      : 'C',
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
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
            indicatorColor: const Color(0xFFEAF0FB),
            selectedIndex: shell.currentIndex,
            onDestinationSelected: (idx) => shell.goBranch(
              idx,
              initialLocation: idx == shell.currentIndex,
            ),
            destinations: const [
              NavigationDestination(
                icon: Icon(Icons.storefront_outlined, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.storefront, color: blueAccent),
                label: 'Services',
              ),
              NavigationDestination(
                icon: Icon(Icons.assignment_outlined, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.assignment, color: blueAccent),
                label: 'Applications',
              ),
              NavigationDestination(
                icon: Icon(Icons.lock_clock_outlined, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.lock_clock, color: blueAccent),
                label: 'Vault',
              ),
              NavigationDestination(
                icon: Icon(Icons.receipt_long_outlined, color: Color(0xFF64748B)),
                selectedIcon: Icon(Icons.receipt_long, color: blueAccent),
                label: 'Invoices',
              ),
            ],
          ),
        ),
      ),
    );
  }
}
