import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/screen_header.dart';

class _MenuEntry {
  final String title;
  final String description;
  final IconData icon;
  final String route;
  _MenuEntry({required this.title, required this.description, required this.icon, required this.route});
}

/// Ports app/(admin)/more.tsx — Admin Portal Modules hub.
class AdminMoreScreen extends StatelessWidget {
  const AdminMoreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.admin, Theme.of(context).brightness);
    final entries = [
      _MenuEntry(title: 'Users & Roles', description: 'Manage staff accounts and permissions', icon: Icons.badge_outlined, route: '/admin/users'),
      _MenuEntry(title: 'Kiosks & Network', description: 'Regional kiosk outlets and agents', icon: Icons.storefront_outlined, route: '/admin/kiosks'),
      _MenuEntry(title: 'Service Catalogue', description: 'Financial services and pricing tiers', icon: Icons.list_alt_outlined, route: '/admin/services'),
      _MenuEntry(title: 'Document Schemas', description: 'Required document field definitions', icon: Icons.description_outlined, route: '/admin/schemas'),
      _MenuEntry(title: 'Taxes & Offers', description: 'Tax rates and promo coupons', icon: Icons.percent, route: '/admin/taxes-offers'),
      _MenuEntry(title: 'Commissions & Payouts', description: 'Agent commission ledger and wallets', icon: Icons.account_balance_wallet_outlined, route: '/admin/commissions'),
    ];

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(title: 'Admin Hub', subtitle: 'Portal modules', accentColor: accent),
            Expanded(
              child: ListView.builder(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                itemCount: entries.length,
                itemBuilder: (context, i) {
                  final e = entries[i];
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 5),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(16),
                      onTap: () => context.push(e.route),
                      child: Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: colors.border)),
                        child: Row(
                          children: [
                            Container(
                              width: 42,
                              height: 42,
                              decoration: BoxDecoration(color: accent.withValues(alpha: 0.12), shape: BoxShape.circle),
                              alignment: Alignment.center,
                              child: Icon(e.icon, color: accent, size: 20),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(e.title, style: TextStyle(color: colors.text, fontWeight: FontWeight.w600, fontSize: 14)),
                                  Text(e.description, style: TextStyle(color: colors.subtle, fontSize: 11)),
                                ],
                              ),
                            ),
                            Icon(Icons.chevron_right, color: colors.muted),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
