import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/add_customer_modal.dart';
import '../../widgets/list_row.dart';

/// Ports app/(admin)/customers.tsx.
class AdminCustomersScreen extends StatefulWidget {
  const AdminCustomersScreen({super.key});

  @override
  State<AdminCustomersScreen> createState() => _AdminCustomersScreenState();
}

class _AdminCustomersScreenState extends State<AdminCustomersScreen> {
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

  Future<void> _delete(String id) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete customer?'),
        content: const Text('This cannot be undone.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Delete')),
        ],
      ),
    );
    if (confirm == true) {
      await BackendAPI.deleteCustomer(id);
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.admin, Theme.of(context).brightness);
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _search,
                      onSubmitted: (_) => _load(),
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
                  IconButton(
                    icon: Icon(Icons.person_add_alt_1, color: accent),
                    onPressed: () => showAddCustomerModal(context, onCreated: _load, accentColor: accent),
                  ),
                ],
              ),
            ),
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
                          return Padding(
                            padding: const EdgeInsets.symmetric(vertical: 4),
                            child: Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(14), border: Border.all(color: colors.border)),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: ListRow(
                                          initials: (c['name']?.toString().isNotEmpty ?? false) ? c['name'].toString().substring(0, 1).toUpperCase() : '?',
                                          iconColor: accent,
                                          title: c['name']?.toString() ?? '',
                                          subtitle: '${c['email'] ?? ''} · ${c['phone'] ?? ''}',
                                          trailingText: '₹${c['totalSpent'] ?? 0}',
                                          chevron: false,
                                          onPress: () => context.push('/admin/customers/${c['id']}?name=${Uri.encodeComponent(c['name']?.toString() ?? '')}'),
                                        ),
                                      ),
                                      IconButton(icon: Icon(Icons.delete_outline, color: colors.danger, size: 18), onPressed: () => _delete(c['id'].toString())),
                                    ],
                                  ),
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text('Source: ${c['kioskName'] ?? 'Direct'}', style: TextStyle(color: colors.subtle, fontSize: 11)),
                                      TextButton(
                                        onPressed: () => ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Invoice generated (demo).'))),
                                        child: Text('Generate Invoice', style: TextStyle(color: accent, fontSize: 11, fontWeight: FontWeight.bold)),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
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
