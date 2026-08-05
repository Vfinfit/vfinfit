import 'package:flutter/material.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';
import '../../widgets/pill_button.dart';

/// Ports app/(admin)/taxes-offers.tsx.
class AdminTaxesOffersScreen extends StatefulWidget {
  const AdminTaxesOffersScreen({super.key});

  @override
  State<AdminTaxesOffersScreen> createState() => _AdminTaxesOffersScreenState();
}

class _AdminTaxesOffersScreenState extends State<AdminTaxesOffersScreen> {
  List<Map<String, dynamic>> _taxes = [];
  List<Map<String, dynamic>> _offers = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchTaxesOffers();
    if (!mounted) return;
    setState(() {
      _taxes = List<Map<String, dynamic>>.from(res['taxes'] ?? []);
      _offers = List<Map<String, dynamic>>.from(res['offers'] ?? []);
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
                const DetailHeader(title: 'Taxes & Offers'),
                const Spacer(),
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: IconButton(
                    icon: Icon(Icons.add_circle_outline, color: colors.accent),
                    onPressed: () => showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      backgroundColor: Colors.transparent,
                      builder: (ctx) => _OfferFormSheet(onCreated: _load, accentColor: colors.accent),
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
                      child: ListView(
                        padding: const EdgeInsets.all(16),
                        children: [
                          Text('Tax Master Rates', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14)),
                          const SizedBox(height: 8),
                          for (final t in _taxes)
                            Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(12), border: Border.all(color: colors.border)),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(t['name']?.toString() ?? '', style: TextStyle(color: colors.text, fontSize: 13)),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                    decoration: BoxDecoration(color: colors.accentSoft, borderRadius: BorderRadius.circular(999)),
                                    child: Text('${t['rate']}%', style: TextStyle(color: colors.accent, fontSize: 11, fontWeight: FontWeight.bold)),
                                  ),
                                ],
                              ),
                            ),
                          const SizedBox(height: 20),
                          Text('Promo Coupons & Discounts', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14)),
                          const SizedBox(height: 8),
                          for (final o in _offers)
                            Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(12), border: Border.all(color: colors.border)),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(o['code']?.toString() ?? '', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 13)),
                                  Text(
                                    o['discountType'] == 'FLAT' ? '₹${o['discountValue']}' : '${o['discountValue']}% OFF',
                                    style: TextStyle(color: colors.success, fontSize: 13, fontWeight: FontWeight.bold),
                                  ),
                                ],
                              ),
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

class _OfferFormSheet extends StatefulWidget {
  final VoidCallback onCreated;
  final Color accentColor;
  const _OfferFormSheet({required this.onCreated, required this.accentColor});

  @override
  State<_OfferFormSheet> createState() => _OfferFormSheetState();
}

class _OfferFormSheetState extends State<_OfferFormSheet> {
  final _code = TextEditingController();
  final _value = TextEditingController(text: '500');
  String _type = 'FLAT';
  bool _busy = false;

  Future<void> _submit() async {
    if (_code.text.trim().isEmpty) return;
    setState(() => _busy = true);
    await BackendAPI.createOffer({
      'code': _code.text.trim().toUpperCase(),
      'discountType': _type,
      'discountValue': double.tryParse(_value.text) ?? 500,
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
            Text('New Coupon Offer', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Text('Coupon Code', style: TextStyle(color: colors.subtle, fontSize: 12)),
            const SizedBox(height: 4),
            TextField(
              controller: _code,
              textCapitalization: TextCapitalization.characters,
              style: TextStyle(color: colors.text, fontSize: 14),
              decoration: InputDecoration(
                filled: true,
                fillColor: colors.surface2,
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
              ),
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _type = 'FLAT'),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(color: _type == 'FLAT' ? widget.accentColor : colors.surface2, borderRadius: BorderRadius.circular(999)),
                      alignment: Alignment.center,
                      child: Text('FLAT', style: TextStyle(color: _type == 'FLAT' ? colors.onAccent : colors.subtle, fontSize: 12, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _type = 'PERCENT'),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(color: _type == 'PERCENT' ? widget.accentColor : colors.surface2, borderRadius: BorderRadius.circular(999)),
                      alignment: Alignment.center,
                      child: Text('PERCENT', style: TextStyle(color: _type == 'PERCENT' ? colors.onAccent : colors.subtle, fontSize: 12, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text('Discount Value', style: TextStyle(color: colors.subtle, fontSize: 12)),
            const SizedBox(height: 4),
            TextField(
              controller: _value,
              keyboardType: TextInputType.number,
              style: TextStyle(color: colors.text, fontSize: 14),
              decoration: InputDecoration(
                filled: true,
                fillColor: colors.surface2,
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
              ),
            ),
            const SizedBox(height: 20),
            PillButton(label: 'Create Offer', onPressed: _submit, busy: _busy, accentColor: widget.accentColor),
          ],
        ),
      ),
    );
  }
}
