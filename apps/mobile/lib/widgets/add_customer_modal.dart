import 'package:flutter/material.dart';
import '../data/supabase_client.dart';
import '../theme/theme_provider.dart';
import 'pill_button.dart';
import 'qr_payment_modal.dart';

/// Ports components/AddCustomerModal.tsx — bypasses BackendAPI, inserts
/// directly into Supabase (same as the original).
Future<void> showAddCustomerModal(
  BuildContext context, {
  required VoidCallback onCreated,
  Color? accentColor,
}) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _AddCustomerSheet(onCreated: onCreated, accentColor: accentColor),
  );
}

class _AddCustomerSheet extends StatefulWidget {
  final VoidCallback onCreated;
  final Color? accentColor;
  const _AddCustomerSheet({required this.onCreated, this.accentColor});

  @override
  State<_AddCustomerSheet> createState() => _AddCustomerSheetState();
}

class _AddCustomerSheetState extends State<_AddCustomerSheet> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  String _source = 'AGENT';
  String _selectedService = 'Income Tax Filing (ITR-1/4)';
  double _selectedPrice = 1768.0;
  bool _busy = false;
  String? _error;

  final List<Map<String, dynamic>> _services = [
    {'name': 'Income Tax Filing (ITR-1/4)', 'price': 1768.0},
    {'name': 'GST Registration & Returns', 'price': 2499.0},
    {'name': 'CA Audit & Certification', 'price': 1500.0},
    {'name': 'PAN & Aadhaar Corrections', 'price': 499.0},
    {'name': 'Corporate Business Registration', 'price': 4999.0},
  ];

  Future<void> _submit({bool openQr = false}) async {
    if (_name.text.trim().isEmpty) {
      setState(() => _error = 'Name is required.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await supabase.from('customer').insert({
        'name': _name.text.trim(),
        'email': _email.text.trim().isEmpty ? '${_name.text.trim().toLowerCase().replaceAll(RegExp(r'\s+'), '.')}@finfit.io' : _email.text.trim(),
        'phone': _phone.text.trim(),
        'referralSource': _source,
      });
      widget.onCreated();
      if (mounted) {
        Navigator.of(context).pop();
        if (openQr) {
          showQrPaymentModal(
            context,
            clientName: _name.text.trim(),
            serviceName: _selectedService,
            amount: _selectedPrice,
          );
        }
      }
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = widget.accentColor ?? colors.accent;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
        decoration: BoxDecoration(color: colors.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(24))),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Register New Client', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(_error!, style: TextStyle(color: colors.danger, fontSize: 12))),
              _field(colors, 'Full Name *', _name),
              const SizedBox(height: 10),
              _field(colors, 'Phone Number *', _phone, keyboardType: TextInputType.phone),
              const SizedBox(height: 10),
              _field(colors, 'Email Address', _email, keyboardType: TextInputType.emailAddress),
              const SizedBox(height: 10),
              Text('Select Financial / Tax Service *', style: TextStyle(color: colors.subtle, fontSize: 12)),
              const SizedBox(height: 4),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(color: colors.surface2, borderRadius: BorderRadius.circular(12), border: Border.all(color: colors.border)),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: _selectedService,
                    isExpanded: true,
                    dropdownColor: colors.surface,
                    style: TextStyle(color: colors.text, fontSize: 13, fontWeight: FontWeight.w600),
                    items: _services.map((s) {
                      final name = s['name'] as String;
                      final price = s['price'] as double;
                      return DropdownMenuItem<String>(
                        value: name,
                        child: Text('$name — ₹${price.toStringAsFixed(0)}'),
                      );
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) {
                        final found = _services.firstWhere((element) => element['name'] == val);
                        setState(() {
                          _selectedService = val;
                          _selectedPrice = found['price'] as double;
                        });
                      }
                    },
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: PillButton(label: 'Register Client', onPressed: () => _submit(openQr: false), busy: _busy, accentColor: accent),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: PillButton(
                      label: 'Register & QR Checkout',
                      onPressed: () => _submit(openQr: true),
                      busy: _busy,
                      accentColor: colors.success,
                    ),
                  ),
                ],
              ),
            ],
          ),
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
