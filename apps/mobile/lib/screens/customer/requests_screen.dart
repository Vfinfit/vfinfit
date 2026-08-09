import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../data/api_client.dart';
import '../../state/auth_provider.dart';
import '../../state/requests_refresh.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/list_row.dart';
import '../../widgets/screen_header.dart';

/// Ports app/(customer)/requests.tsx — fetches ALL requests then filters
/// client-side by the logged-in customer's email (mirrors the mock-mode
/// pattern of the original; a real backend would filter server-side).
class CustomerRequestsScreen extends StatefulWidget {
  const CustomerRequestsScreen({super.key});

  @override
  State<CustomerRequestsScreen> createState() => _CustomerRequestsScreenState();
}

class _CustomerRequestsScreenState extends State<CustomerRequestsScreen> {
  List<Map<String, dynamic>> _requests = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
    requestsRefreshTick.addListener(_load);
  }

  @override
  void dispose() {
    requestsRefreshTick.removeListener(_load);
    super.dispose();
  }

  Future<void> _load() async {
    final profile = context.read<AuthProvider>().profile;
    if (profile == null) return;
    setState(() => _loading = true);
    final all = await BackendAPI.fetchRequests();
    if (!mounted) return;
    setState(() {
      _requests = all.where((r) => r['customerEmail'] == profile.email).toList();
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.customer, Theme.of(context).brightness);

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(title: 'My Requests', subtitle: '${_requests.length} total', accentColor: accent),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: _requests.length,
                        itemBuilder: (context, i) {
                          final r = _requests[i];
                          final notes = List<String>.from(r['notes'] ?? []);
                          return ListRow(
                            icon: Icons.description_outlined,
                            iconColor: accent,
                            title: r['serviceName']?.toString() ?? '',
                            subtitle: notes.isNotEmpty ? notes.last : 'Applied ${r['createdAt']}',
                            statusPill: StatusPill(label: statusLabel(r['status']?.toString() ?? ''), color: statusColor(context, r['status']?.toString() ?? '')),
                            chevron: false,
                          );
                        },
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
