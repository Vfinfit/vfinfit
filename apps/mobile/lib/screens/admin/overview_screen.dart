import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/donut_chart.dart';
import '../../widgets/gradient_hero_card.dart';
import '../../widgets/quick_menu_grid.dart';
import '../../widgets/screen_header.dart';

/// Ports app/(admin)/overview.tsx.
class AdminOverviewScreen extends StatefulWidget {
  const AdminOverviewScreen({super.key});

  @override
  State<AdminOverviewScreen> createState() => _AdminOverviewScreenState();
}

class _AdminOverviewScreenState extends State<AdminOverviewScreen> {
  Map<String, dynamic> _data = {};
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchDashboardOverview();
    if (!mounted) return;
    setState(() {
      _data = res;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.admin, Theme.of(context).brightness);
    final breakdown = Map<String, dynamic>.from(_data['requestStatusBreakdown'] ?? {'completed': 0, 'processing': 0, 'pending': 0, 'rejected': 0});
    final payoutCalendar = List<Map<String, dynamic>>.from(_data['payoutCalendar'] ?? []);
    final totalRevenue = _data['totalRevenue'] ?? 284500;
    final activeClients = _data['activeClients'] ?? 142;
    final pendingRequests = _data['pendingRequests'] ?? 18;
    final kiosksCount = _data['kiosksCount'] ?? 8;

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(title: 'Admin Dashboard', subtitle: 'Business overview', accentColor: accent),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                        children: [
                          GradientHeroCard(label: 'Total Gross Revenue', value: '₹$totalRevenue', gradientColors: roleGradient(AppRole.admin, Theme.of(context).brightness)),
                          const SizedBox(height: 14),
                          Row(
                            children: [
                              Expanded(child: StatTile(label: 'Active Clients', value: '$activeClients', icon: Icons.people_outline, accentColor: accent)),
                              const SizedBox(width: 10),
                              Expanded(child: StatTile(label: 'Pending Work', value: '$pendingRequests', icon: Icons.description_outlined, accentColor: colors.warning)),
                              const SizedBox(width: 10),
                              Expanded(child: StatTile(label: 'Kiosk Hubs', value: '$kiosksCount', icon: Icons.storefront_outlined, accentColor: colors.info)),
                            ],
                          ),
                          const SizedBox(height: 24),
                          Text('Request Status Breakdown', style: TextStyle(color: colors.text, fontSize: 15, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 12),
                          Center(
                            child: DonutChart(
                              centerValue: '$activeClients',
                              centerCaption: 'Total Requests',
                              segments: [
                                DonutSegment(label: 'Completed', value: (breakdown['completed'] as num).toDouble(), color: colors.success),
                                DonutSegment(label: 'Processing', value: (breakdown['processing'] as num).toDouble(), color: colors.info),
                                DonutSegment(label: 'Pending', value: (breakdown['pending'] as num).toDouble(), color: colors.warning),
                                DonutSegment(label: 'Rejected', value: (breakdown['rejected'] as num).toDouble(), color: colors.danger),
                              ],
                            ),
                          ),
                          const SizedBox(height: 12),
                          Wrap(
                            spacing: 14,
                            runSpacing: 6,
                            alignment: WrapAlignment.center,
                            children: [
                              _legend('Completed', colors.success),
                              _legend('Processing', colors.info),
                              _legend('Pending', colors.warning),
                              _legend('Rejected', colors.danger),
                            ],
                          ),
                          const SizedBox(height: 24),
                          Text('Payout Schedule', style: TextStyle(color: colors.text, fontSize: 15, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 10),
                          for (final p in payoutCalendar)
                            Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(12), border: Border.all(color: colors.border)),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(p['date'].toString(), style: TextStyle(color: colors.text, fontSize: 13, fontWeight: FontWeight.w600)),
                                      Text('${p['count']} agent commissions', style: TextStyle(color: colors.subtle, fontSize: 11)),
                                    ],
                                  ),
                                  Text('₹${p['amount']}', style: TextStyle(color: colors.success, fontSize: 14, fontWeight: FontWeight.bold)),
                                ],
                              ),
                            ),
                          const SizedBox(height: 24),
                          Text('Quick Management Hub', style: TextStyle(color: colors.text, fontSize: 15, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 12),
                          QuickMenuGrid(
                            accentColor: accent,
                            items: [
                              QuickMenuItem(key: 'users', label: 'Users & Roles', icon: Icons.badge_outlined, onPress: () => context.push('/admin/users')),
                              QuickMenuItem(key: 'kiosks', label: 'Kiosks & Agents', icon: Icons.storefront_outlined, onPress: () => context.push('/admin/kiosks')),
                              QuickMenuItem(key: 'services', label: 'Service Catalogue', icon: Icons.list_alt_outlined, onPress: () => context.push('/admin/services')),
                              QuickMenuItem(key: 'commissions', label: 'Commissions', icon: Icons.account_balance_wallet_outlined, onPress: () => context.push('/admin/commissions')),
                            ],
                          ),
                        ],
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _legend(String label, Color color) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 8, height: 8, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 11)),
      ],
    );
  }
}
