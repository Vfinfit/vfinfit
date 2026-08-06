import 'package:flutter/material.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';
import '../../widgets/pill_button.dart';

/// Ports app/(admin)/kiosks.tsx.
class AdminKiosksScreen extends StatefulWidget {
  const AdminKiosksScreen({super.key});

  @override
  State<AdminKiosksScreen> createState() => _AdminKiosksScreenState();
}

class _AdminKiosksScreenState extends State<AdminKiosksScreen> {
  List<Map<String, dynamic>> _kiosks = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchKiosks();
    if (!mounted) return;
    setState(() {
      _kiosks = res;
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
                const DetailHeader(title: 'Kiosks & Network'),
                const Spacer(),
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: IconButton(
                    icon: Icon(Icons.add_business_outlined, color: colors.accent),
                    onPressed: () => showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      backgroundColor: Colors.transparent,
                      builder: (ctx) => _KioskFormSheet(onCreated: _load, accentColor: colors.accent),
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
                        itemCount: _kiosks.length,
                        itemBuilder: (context, i) {
                          final k = _kiosks[i];
                          return Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: colors.border)),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(child: Text(k['name']?.toString() ?? '', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14))),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                      decoration: BoxDecoration(color: colors.success.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(999)),
                                      child: Text('Active', style: TextStyle(color: colors.success, fontSize: 10, fontWeight: FontWeight.bold)),
                                    ),
                                  ],
                                ),
                                Text('${k['agentName']} · ${k['city']}', style: TextStyle(color: colors.subtle, fontSize: 12)),
                                Text(k['address']?.toString() ?? '', style: TextStyle(color: colors.muted, fontSize: 11)),
                                const SizedBox(height: 6),
                                Text('GPS: ${k['lat']}, ${k['lng']}', style: TextStyle(color: colors.muted, fontSize: 11)),
                                const SizedBox(height: 6),
                                Text('₹${k['totalRevenue']}', style: TextStyle(color: colors.success, fontSize: 14, fontWeight: FontWeight.bold)),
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

class _KioskFormSheet extends StatefulWidget {
  final VoidCallback onCreated;
  final Color accentColor;
  const _KioskFormSheet({required this.onCreated, required this.accentColor});

  @override
  State<_KioskFormSheet> createState() => _KioskFormSheetState();
}

class _KioskFormSheetState extends State<_KioskFormSheet> {
  final _name = TextEditingController();
  final _agentName = TextEditingController();
  final _city = TextEditingController();
  final _address = TextEditingController();
  final _lat = TextEditingController(text: '28.6315');
  final _lng = TextEditingController(text: '77.2167');
  bool _busy = false;

  void _detectGps() {
    _lat.text = '28.6139';
    _lng.text = '77.2090';
    setState(() {});
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('GPS coordinates detected.')));
  }

  Future<void> _submit() async {
    if (_name.text.trim().isEmpty || _agentName.text.trim().isEmpty || _city.text.trim().isEmpty) return;
    setState(() => _busy = true);
    await BackendAPI.createKiosk({
      'name': _name.text.trim(),
      'agentName': _agentName.text.trim(),
      'city': _city.text.trim(),
      'address': _address.text.trim(),
      'lat': double.tryParse(_lat.text) ?? 28.6315,
      'lng': double.tryParse(_lng.text) ?? 77.2167,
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
        constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.85),
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
        decoration: BoxDecoration(color: colors.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(24))),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Register Regional Kiosk', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              _field(colors, 'Kiosk Name', _name),
              const SizedBox(height: 10),
              _field(colors, 'Agent Name', _agentName),
              const SizedBox(height: 10),
              _field(colors, 'City', _city),
              const SizedBox(height: 10),
              _field(colors, 'Address', _address),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(child: _field(colors, 'Latitude', _lat, keyboardType: TextInputType.number)),
                  const SizedBox(width: 10),
                  Expanded(child: _field(colors, 'Longitude', _lng, keyboardType: TextInputType.number)),
                ],
              ),
              const SizedBox(height: 10),
              PillButton(label: 'Detect Precise GPS Coordinates', onPressed: _detectGps, variant: PillVariant.secondary, icon: Icon(Icons.my_location, size: 16, color: colors.text)),
              const SizedBox(height: 20),
              PillButton(label: 'Register Kiosk Outlet', onPressed: _submit, busy: _busy, accentColor: widget.accentColor),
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
