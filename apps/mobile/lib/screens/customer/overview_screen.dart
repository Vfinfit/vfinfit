import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../data/api_client.dart';
import '../../state/auth_provider.dart';
import '../../state/requests_refresh.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/pill_button.dart';
import '../../widgets/screen_header.dart';

/// Ports app/(customer)/overview.tsx — service browsing + Apply Now flow.
/// Lazily creates the customer's own `customer` record on first apply if
/// none exists yet (mirrors the original's on-demand createCustomer call).
class CustomerOverviewScreen extends StatefulWidget {
  const CustomerOverviewScreen({super.key});

  @override
  State<CustomerOverviewScreen> createState() => _CustomerOverviewScreenState();
}

class _CustomerOverviewScreenState extends State<CustomerOverviewScreen> {
  List<Map<String, dynamic>> _services = [];
  bool _loading = true;
  String? _applyingId;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchServices();
    if (!mounted) return;
    setState(() {
      _services = res;
      _loading = false;
    });
  }

  Future<void> _apply(Map<String, dynamic> service) async {
    final profile = context.read<AuthProvider>().profile;
    if (profile == null) return;
    setState(() => _applyingId = service['id'].toString());

    final existing = await BackendAPI.fetchCustomers(search: profile.email);
    final items = List<Map<String, dynamic>>.from(existing['items'] ?? []);
    var customer = items.cast<Map<String, dynamic>?>().firstWhere((c) => c!['email'] == profile.email, orElse: () => null);

    customer ??= await BackendAPI.createCustomer({
      'name': profile.name,
      'email': profile.email,
      'phone': profile.phone,
      'referralSource': 'SELF',
    });

    await BackendAPI.applyForService(customerId: customer['id'].toString(), serviceId: service['id'].toString());
    requestsRefreshTick.value++;

    if (!mounted) return;
    setState(() => _applyingId = null);
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Application submitted'),
        content: const Text('Track it in My Requests.'),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('OK'))],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.customer, Theme.of(context).brightness);
    final profile = context.watch<AuthProvider>().profile;

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(title: 'Hello, ${profile?.name ?? ''}!', subtitle: 'Browse our services', accentColor: accent),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _services.length,
                        itemBuilder: (context, i) {
                          final s = _services[i];
                          final id = s['id'].toString();
                          return Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: colors.border)),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Text(s['name']?.toString() ?? '', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14)),
                                      Text(s['category']?.toString() ?? '', style: TextStyle(color: colors.subtle, fontSize: 12)),
                                      Text('₹${s['price']}', style: TextStyle(color: accent, fontSize: 13, fontWeight: FontWeight.bold)),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 10),
                                SizedBox(
                                  width: 110,
                                  child: PillButton(
                                    label: 'Apply Now',
                                    busy: _applyingId == id,
                                    disabled: _applyingId != null && _applyingId != id,
                                    accentColor: accent,
                                    onPressed: () => _apply(s),
                                  ),
                                ),
                              ],
                            ),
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
