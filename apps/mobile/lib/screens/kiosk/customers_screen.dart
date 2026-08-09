import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/add_customer_modal.dart';
import '../../widgets/list_row.dart';
import '../../widgets/pill_button.dart';
import '../../widgets/qr_payment_modal.dart';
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

  void _sendWhatsApp(String phone, String name) async {
    final clean = phone.replaceAll(RegExp(r'\D'), '');
    final number = clean.length == 10 ? '91$clean' : clean;
    final url = Uri.parse('https://wa.me/$number?text=${Uri.encodeComponent("Hello $name, please provide your Aadhaar & PAN card copy for tax filing. Thank you!")}');
    if (await canLaunchUrl(url)) {
      await launchUrl(url, mode: LaunchMode.externalApplication);
    }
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
                          final name = c['name']?.toString() ?? 'Client';
                          final phone = c['phone']?.toString() ?? '';
                          return Column(
                            children: [
                              ListRow(
                                initials: name.isNotEmpty ? name.substring(0, 1).toUpperCase() : '?',
                                iconColor: accent,
                                title: name,
                                subtitle: '${c['email'] ?? ''} · $phone',
                                onPress: () => context.push('/kiosk/customers/${c['id']}?name=${Uri.encodeComponent(name)}'),
                              ),
                              Padding(
                                padding: const EdgeInsets.only(left: 52, bottom: 8),
                                child: Row(
                                  children: [
                                    InkWell(
                                      onTap: () => _sendWhatsApp(phone, name),
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                        decoration: BoxDecoration(color: const Color(0xFF25D366).withValues(alpha: 0.15), borderRadius: BorderRadius.circular(6)),
                                        child: Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: const [
                                            Icon(Icons.chat, color: Color(0xFF25D366), size: 12),
                                            SizedBox(width: 4),
                                            Text('WhatsApp Request', style: TextStyle(color: Color(0xFF25D366), fontSize: 10, fontWeight: FontWeight.bold)),
                                          ],
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    InkWell(
                                      onTap: () => showQrPaymentModal(context, clientName: name, serviceName: 'ITR Filing', amount: 1999),
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                        decoration: BoxDecoration(color: accent.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(6)),
                                        child: Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            Icon(Icons.qr_code, color: accent, size: 12),
                                            const SizedBox(width: 4),
                                            Text('QR Checkout', style: TextStyle(color: accent, fontSize: 10, fontWeight: FontWeight.bold)),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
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
