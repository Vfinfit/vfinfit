import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/add_customer_modal.dart';
import '../../widgets/list_row.dart';
import '../../widgets/pill_button.dart';
import '../../widgets/screen_header.dart';

/// Ports app/(kiosk)/customers.tsx.
class KioskCustomersScreen extends StatefulWidget {
  const KioskCustomersScreen({super.key});

  @override
  State<KioskCustomersScreen> createState() => _KioskCustomersScreenState();
}

class _KioskCustomersScreenState extends State<KioskCustomersScreen> {
  final _search = TextEditingController();
  List<Map<String, dynamic>> _customers = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchCustomers(search: _search.text.trim().isEmpty ? null : _search.text.trim());
    if (!mounted) return;
    setState(() {
      _customers = List<Map<String, dynamic>>.from(res['items'] ?? []);
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.kiosk, Theme.of(context).brightness);
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(title: 'Customers', accentColor: accent, notifications: true),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: TextField(
                controller: _search,
                onChanged: (_) => _load(),
                style: TextStyle(color: colors.text, fontSize: 13),
                decoration: InputDecoration(
                  hintText: 'Search customers…',
                  hintStyle: TextStyle(color: colors.muted),
                  prefixIcon: Icon(Icons.search, color: colors.muted, size: 18),
                  filled: true,
                  fillColor: colors.surface2,
                  contentPadding: const EdgeInsets.symmetric(vertical: 10),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(999), borderSide: BorderSide(color: colors.border)),
                ),
              ),
            ),
            const SizedBox(height: 8),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: PillButton(
                label: '+ Add New Customer',
                accentColor: accent,
                onPressed: () => showAddCustomerModal(context, onCreated: _load, accentColor: accent),
              ),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: _customers.length,
                        itemBuilder: (context, i) {
                          final c = _customers[i];
                          return ListRow(
                            initials: (c['name']?.toString() ?? '?').substring(0, 1).toUpperCase(),
                            iconColor: accent,
                            title: c['name']?.toString() ?? '',
                            subtitle: '${c['email'] ?? ''} · ${c['phone'] ?? ''}',
                            onPress: () => context.push('/kiosk/customers/${c['id']}?name=${Uri.encodeComponent(c['name']?.toString() ?? '')}'),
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
