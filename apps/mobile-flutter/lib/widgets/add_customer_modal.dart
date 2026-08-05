import 'package:flutter/material.dart';
import '../data/supabase_client.dart';
import '../theme/theme_provider.dart';
import 'pill_button.dart';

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
  String _source = 'SELF';
  bool _busy = false;
  String? _error;

  Future<void> _submit() async {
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
        'email': _email.text.trim(),
        'phone': _phone.text.trim(),
        'referralSource': _source,
      });
      widget.onCreated();
      if (mounted) Navigator.of(context).pop();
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
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('New Customer', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(_error!, style: TextStyle(color: colors.danger, fontSize: 12))),
            _field(colors, 'Name', _name),
            const SizedBox(height: 10),
            _field(colors, 'Email', _email, keyboardType: TextInputType.emailAddress),
            const SizedBox(height: 10),
            _field(colors, 'Phone', _phone, keyboardType: TextInputType.phone),
            const SizedBox(height: 14),
            Text('Source', style: TextStyle(color: colors.subtle, fontSize: 12)),
            const SizedBox(height: 6),
            Row(
              children: [
                _sourceChip(colors, accent, 'SELF', 'Direct / Self'),
                const SizedBox(width: 8),
                _sourceChip(colors, accent, 'AGENT', 'Agent Referral'),
              ],
            ),
            const SizedBox(height: 20),
            PillButton(label: 'Create Customer', onPressed: _submit, busy: _busy, accentColor: accent),
          ],
        ),
      ),
    );
  }

  Widget _sourceChip(AppColors colors, Color accent, String value, String label) {
    final selected = _source == value;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _source = value),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: selected ? accent : colors.surface2,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: colors.border),
          ),
          alignment: Alignment.center,
          child: Text(label, style: TextStyle(color: selected ? colors.onAccent : colors.subtle, fontSize: 12, fontWeight: FontWeight.bold)),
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
