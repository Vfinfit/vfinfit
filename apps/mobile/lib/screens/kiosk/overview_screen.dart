import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../data/api_client.dart';
import '../../state/auth_provider.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/gradient_hero_card.dart';
import '../../widgets/quick_menu_grid.dart';
import '../../widgets/screen_header.dart';

import '../../widgets/marketing_flyer_modal.dart';

/// Ports app/(kiosk)/overview.tsx. `reportedToday` is hardcoded false in the
/// original (no endpoint wired up for it) — preserved as-is here.
class KioskOverviewScreen extends StatefulWidget {
  const KioskOverviewScreen({super.key});

  @override
  State<KioskOverviewScreen> createState() => _KioskOverviewScreenState();
}

class _KioskOverviewScreenState extends State<KioskOverviewScreen> {
  int _openTasks = 0;
  int _doneTasks = 0;
  bool _loading = true;
  static const _reportedToday = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    final profile = context.read<AuthProvider>().profile;
    if (profile == null) return;
    setState(() => _loading = true);
    final tasks = await BackendAPI.fetchTasks(profile.id);
    if (!mounted) return;
    setState(() {
      _openTasks = tasks.where((t) => t['status'] != 'done' && t['status'] != 'DONE').length;
      _doneTasks = tasks.where((t) => t['status'] == 'done' || t['status'] == 'DONE').length;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.kiosk, Theme.of(context).brightness);
    final profile = context.watch<AuthProvider>().profile;

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(title: 'Hello, ${profile?.name ?? ''}!', subtitle: 'Kiosk Workstation', accentColor: accent),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                        children: [
                          // Gold Tier Leaderboard Card
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [colors.surface2, colors.surface],
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              ),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: accent.withValues(alpha: 0.3)),
                            ),
                            child: Row(
                              children: [
                                Container(
                                  width: 38,
                                  height: 38,
                                  decoration: const BoxDecoration(color: Color(0xFFFFD700), shape: BoxShape.circle),
                                  child: const Icon(Icons.emoji_events, color: Colors.black87, size: 22),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text('GOLD TIER OPERATOR', style: TextStyle(color: accent, fontSize: 10, fontWeight: FontWeight.bold, letterSpacing: 0.8)),
                                      Text('Rank #1 in Kharar · 12% Bonus', style: TextStyle(color: colors.text, fontSize: 12, fontWeight: FontWeight.bold)),
                                    ],
                                  ),
                                ),
                                IconButton(
                                  icon: Icon(Icons.campaign, color: accent),
                                  tooltip: 'Marketing Flyer',
                                  onPressed: () => showMarketingFlyerModal(context, agentName: profile?.name ?? 'Kiosk Operator', kioskId: 'KSK-IN-PB-CHD-04'),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          GradientHeroCard(label: 'Completed Tasks', value: '$_doneTasks', onPress: () => context.push('/kiosk/tasks'), gradientColors: roleGradient(AppRole.kiosk, Theme.of(context).brightness)),
                          const SizedBox(height: 14),
                          StatTile(label: 'Open Tasks', value: '$_openTasks', icon: Icons.pending_actions_outlined, accentColor: colors.warning),
                          const SizedBox(height: 14),
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: _reportedToday ? colors.success.withValues(alpha: 0.12) : colors.warning.withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: Row(
                              children: [
                                Icon(_reportedToday ? Icons.check_circle_outline : Icons.warning_amber_outlined, color: _reportedToday ? colors.success : colors.warning, size: 20),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    _reportedToday ? 'Progress report submitted today.' : 'No progress report submitted today yet.',
                                    style: TextStyle(color: _reportedToday ? colors.success : colors.warning, fontSize: 12, fontWeight: FontWeight.w600),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 24),
                          Text('Quick Actions', style: TextStyle(color: colors.text, fontSize: 15, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 12),
                          QuickMenuGrid(
                            accentColor: accent,
                            items: [
                              QuickMenuItem(key: 'tasks', label: 'My Tasks', icon: Icons.checklist_rtl, onPress: () => context.push('/kiosk/tasks')),
                              QuickMenuItem(key: 'customers', label: 'Customers', icon: Icons.people_outline, onPress: () => context.push('/kiosk/customers')),
                              QuickMenuItem(key: 'chat', label: 'Ask FinBot', icon: Icons.chat_bubble_outline, onPress: () => context.push('/kiosk/chat')),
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
}
