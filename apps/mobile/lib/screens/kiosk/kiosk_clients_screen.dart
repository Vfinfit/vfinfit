import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../data/api_client.dart';
import '../../data/supabase_client.dart';
import 'kiosk_pos_modal.dart';

class KioskClientsScreen extends StatefulWidget {
  const KioskClientsScreen({super.key});

  @override
  State<KioskClientsScreen> createState() => _KioskClientsScreenState();
}

class _KioskClientsScreenState extends State<KioskClientsScreen> {
  List<dynamic> _customers = [];
  List<dynamic> _leads = [];
  bool _loading = true;
  String _activeTab = 'ALL';
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _loading = true);
    try {
      final custs = await BackendAPI.getCustomers();
      List<dynamic> lds = [];
      try {
        final lRes = await supabase.from('lead').select('*').order('createdAt', ascending: false);
        lds = lRes;
      } catch (_) {}

      setState(() {
        _customers = custs;
        _leads = lds;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _openWhatsApp(String phone, String text) async {
    final cleanPhone = phone.replaceAll(RegExp(r'[^0-9]'), '');
    final num = cleanPhone.startsWith('91') ? cleanPhone : '91$cleanPhone';
    final enc = Uri.encodeComponent(text);
    final url = Uri.parse('https://wa.me/$num?text=$enc');
    if (await canLaunchUrl(url)) {
      await launchUrl(url, mode: LaunchMode.externalApplication);
    }
  }

  void _showAddLeadDialog() {
    final nameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    final serviceCtrl = TextEditingController(text: 'Income Tax Return (ITR-1)');

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Add Client / Pre-Reg Lead', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Full Name *', isDense: true)),
            const SizedBox(height: 8),
            TextField(controller: phoneCtrl, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Mobile Phone *', isDense: true)),
            const SizedBox(height: 8),
            TextField(controller: emailCtrl, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email Address', isDense: true)),
            const SizedBox(height: 8),
            TextField(controller: serviceCtrl, decoration: const InputDecoration(labelText: 'Service Interest', isDense: true)),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0B192C), foregroundColor: Colors.white),
            onPressed: () async {
              if (nameCtrl.text.isNotEmpty && phoneCtrl.text.isNotEmpty) {
                try {
                  await supabase.from('customer').insert({
                    'name': nameCtrl.text.trim(),
                    'phone': phoneCtrl.text.trim(),
                    'email': emailCtrl.text.trim().isNotEmpty ? emailCtrl.text.trim() : null,
                    'referralSource': 'AGENT',
                  });
                } catch (_) {}
                if (!mounted) return;
                Navigator.pop(ctx);
                _loadData();
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Client ${nameCtrl.text} added!'), backgroundColor: const Color(0xFF00B774)),
                );
              }
            },
            child: const Text('Save & Register'),
          ),
        ],
      ),
    );
  }

  void _showDocsModal(String name) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(16))),
      builder: (_) => Container(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Client Vault: $name', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                IconButton(icon: const Icon(Icons.close, size: 18), onPressed: () => Navigator.pop(context)),
              ],
            ),
            const SizedBox(height: 10),
            ListTile(
              leading: const Icon(Icons.description, color: Color(0xFF2563EB)),
              title: const Text('Aadhaar Card (Front/Back)'),
              subtitle: const Text('Verified by Kiosk Agent · 840 KB'),
              trailing: IconButton(icon: const Icon(Icons.download), onPressed: () {}),
            ),
            ListTile(
              leading: const Icon(Icons.description, color: Color(0xFF2563EB)),
              title: const Text('PAN Card Document Scan'),
              subtitle: const Text('Verified OCR · 512 KB'),
              trailing: IconButton(icon: const Icon(Icons.download), onPressed: () {}),
            ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const blueAccent = Color(0xFF2563EB);

    final allItems = [
      ..._customers.map((c) => {...c, '_type': 'CUSTOMER'}),
      ..._leads.map((l) => {...l, '_type': 'LEAD'}),
    ];

    final filtered = allItems.where((item) {
      if (_activeTab == 'CUSTOMER' && item['_type'] != 'CUSTOMER') return false;
      if (_activeTab == 'LEAD' && item['_type'] != 'LEAD') return false;

      final name = (item['name'] ?? item['clientName'] ?? '').toString().toLowerCase();
      final phone = (item['phone'] ?? item['clientPhone'] ?? '').toString().toLowerCase();
      final q = _searchQuery.toLowerCase().trim();
      return q.isEmpty || name.contains(q) || phone.contains(q);
    }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      body: RefreshIndicator(
        onRefresh: _loadData,
        color: blueAccent,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Search Bar
              TextField(
                onChanged: (val) => setState(() => _searchQuery = val),
                decoration: InputDecoration(
                  hintText: 'Search client by name or phone...',
                  hintStyle: const TextStyle(fontSize: 12, color: Color(0xFF8A94A3)),
                  prefixIcon: const Icon(Icons.search, size: 18, color: Color(0xFF8A94A3)),
                  filled: true,
                  fillColor: Colors.white,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                  enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                ),
              ),
              const SizedBox(height: 12),

              // Filter Tabs
              Row(
                children: [
                  _tabBtn('ALL', 'All (${allItems.length})'),
                  const SizedBox(width: 8),
                  _tabBtn('CUSTOMER', 'Active (${_customers.length})'),
                  const SizedBox(width: 8),
                  _tabBtn('LEAD', 'Leads (${_leads.length})'),
                ],
              ),
              const SizedBox(height: 16),

              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 40),
                  child: Center(child: CircularProgressIndicator(color: blueAccent)),
                )
              else if (filtered.isEmpty)
                Container(
                  padding: const EdgeInsets.all(32),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12)),
                  child: const Text('No clients or leads found matching search.', style: TextStyle(color: Color(0xFF64748B), fontSize: 12)),
                )
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: filtered.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (ctx, idx) {
                    final item = filtered[idx];
                    final name = item['name'] ?? item['clientName'] ?? 'Walk-in Client';
                    final phone = item['phone'] ?? item['clientPhone'] ?? 'No Phone';
                    final email = item['email'] ?? '';
                    final isLead = item['_type'] == 'LEAD';

                    return Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(name, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: navy)),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: isLead ? const Color(0xFFFEF3C7) : const Color(0xFFDCFCE7),
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  isLead ? 'PRE-REG LEAD' : 'ACTIVE CLIENT',
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.w800,
                                    color: isLead ? const Color(0xFFB45309) : const Color(0xFF15803D),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text('Phone: $phone ${email.isNotEmpty ? "· $email" : ""}', style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                          const SizedBox(height: 12),

                          // Quick Action Row
                          Row(
                            children: [
                              OutlinedButton.icon(
                                style: OutlinedButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  side: const BorderSide(color: Color(0xFF25D366)),
                                  foregroundColor: const Color(0xFF16A34A),
                                ),
                                onPressed: () => _openWhatsApp(phone, 'Hello $name, this is Vfinfit Kiosk counter desk regarding your filing.'),
                                icon: const Icon(Icons.chat, size: 12),
                                label: const Text('WhatsApp', style: TextStyle(fontSize: 10.5)),
                              ),
                              const SizedBox(width: 6),
                              OutlinedButton.icon(
                                style: OutlinedButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  side: const BorderSide(color: Color(0xFFC9D0DA)),
                                ),
                                onPressed: () => _openWhatsApp(phone, 'Hello $name, please share your Aadhaar Card, PAN Card, and Bank Statement for filing verification.'),
                                icon: const Icon(Icons.attachment, size: 12, color: Color(0xFF2563EB)),
                                label: const Text('Ask Docs', style: TextStyle(fontSize: 10.5, color: navy)),
                              ),
                              const SizedBox(width: 6),
                              OutlinedButton.icon(
                                style: OutlinedButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  side: const BorderSide(color: Color(0xFFC9D0DA)),
                                ),
                                onPressed: () => _showDocsModal(name),
                                icon: const Icon(Icons.folder_open, size: 12, color: Color(0xFF475569)),
                                label: const Text('Files', style: TextStyle(fontSize: 10.5, color: navy)),
                              ),
                              const Spacer(),
                              IconButton(
                                icon: const Icon(Icons.qr_code, size: 18, color: Color(0xFF7C3AED)),
                                onPressed: () => showDialog(context: context, builder: (_) => const KioskPOSModal()),
                              ),
                            ],
                          ),
                        ],
                      ),
                    );
                  },
                ),
            ],
          ),
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: navy,
        foregroundColor: Colors.white,
        onPressed: _showAddLeadDialog,
        icon: const Icon(Icons.person_add, size: 18),
        label: const Text('Add Client', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
      ),
    );
  }

  Widget _tabBtn(String key, String label) {
    final isSel = _activeTab == key;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _activeTab = key),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 6),
          decoration: BoxDecoration(
            color: isSel ? const Color(0xFF0B192C) : Colors.white,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: isSel ? const Color(0xFF0B192C) : const Color(0xFFC9D0DA)),
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 11, fontWeight: isSel ? FontWeight.w700 : FontWeight.w500, color: isSel ? Colors.white : const Color(0xFF3C4757)),
          ),
        ),
      ),
    );
  }
}
