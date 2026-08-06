import 'package:flutter/material.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';
import '../../widgets/pill_button.dart';

/// Ports app/(admin)/services.tsx.
class AdminServicesScreen extends StatefulWidget {
  const AdminServicesScreen({super.key});

  @override
  State<AdminServicesScreen> createState() => _AdminServicesScreenState();
}

class _AdminServicesScreenState extends State<AdminServicesScreen> {
  List<Map<String, dynamic>> _services = [];
  bool _loading = true;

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

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Row(
              children: [
                const DetailHeader(title: 'Service Catalogue'),
                const Spacer(),
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: IconButton(
                    icon: Icon(Icons.add_circle_outline, color: colors.accent),
                    onPressed: () => showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      backgroundColor: Colors.transparent,
                      builder: (ctx) => _ServiceFormSheet(onCreated: _load, accentColor: colors.accent),
                    ),
                  ),
                ),
              ],
            ),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: colors.accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _services.length,
                        itemBuilder: (context, i) {
                          final s = _services[i];
                          final tiers = List<Map<String, dynamic>>.from(s['tiers'] ?? []);
                          return Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: colors.border)),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(child: Text(s['name']?.toString() ?? '', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14))),
                                    Text('₹${s['price']}', style: TextStyle(color: colors.accent, fontWeight: FontWeight.bold, fontSize: 14)),
                                  ],
                                ),
                                Text(s['category']?.toString() ?? '', style: TextStyle(color: colors.subtle, fontSize: 12)),
                                if (tiers.isNotEmpty) ...[
                                  const SizedBox(height: 8),
                                  for (final t in tiers)
                                    Padding(
                                      padding: const EdgeInsets.symmetric(vertical: 2),
                                      child: Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Text(t['name']?.toString() ?? '', style: TextStyle(color: colors.subtle, fontSize: 11)),
                                          Text('₹${t['price']}', style: TextStyle(color: colors.subtle, fontSize: 11)),
                                        ],
                                      ),
                                    ),
                                ],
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

class _ServiceFormSheet extends StatefulWidget {
  final VoidCallback onCreated;
  final Color accentColor;
  const _ServiceFormSheet({required this.onCreated, required this.accentColor});

  @override
  State<_ServiceFormSheet> createState() => _ServiceFormSheetState();
}

class _ServiceFormSheetState extends State<_ServiceFormSheet> {
  final _name = TextEditingController();
  final _category = TextEditingController(text: 'Taxation');
  final _price = TextEditingController(text: '1499');
  bool _busy = false;

  Future<void> _submit() async {
    if (_name.text.trim().isEmpty) return;
    setState(() => _busy = true);
    await BackendAPI.createService({
      'name': _name.text.trim(),
      'category': _category.text.trim(),
      'price': double.tryParse(_price.text) ?? 1499,
    });
    widget.onCreated();
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
        decoration: BoxDecoration(color: colors.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(24))),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Add New Financial Service', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            _field(colors, 'Service Name', _name),
            const SizedBox(height: 10),
            _field(colors, 'Category', _category),
            const SizedBox(height: 10),
            _field(colors, 'Price (₹)', _price, keyboardType: TextInputType.number),
            const SizedBox(height: 20),
            PillButton(label: 'Add Service', onPressed: _submit, busy: _busy, accentColor: widget.accentColor),
          ],
        ),
      ),
    );
  }

  Widget _field(AppColors colors, String label, TextEditingController controller, {TextInputType? keyboardType}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(color: colors.subtle, fontSize: 12)),
        const SizedBox(height: 4),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          style: TextStyle(color: colors.text, fontSize: 14),
          decoration: InputDecoration(
            filled: true,
            fillColor: colors.surface2,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
          ),
        ),
      ],
    );
  }
}
