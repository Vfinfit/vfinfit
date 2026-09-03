import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:file_picker/file_picker.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../data/api_client.dart';
import '../../data/supabase_client.dart';
import '../../state/auth_provider.dart';

class KioskNewRequestScreen extends StatefulWidget {
  const KioskNewRequestScreen({super.key});

  @override
  State<KioskNewRequestScreen> createState() => _KioskNewRequestScreenState();
}

class _KioskNewRequestScreenState extends State<KioskNewRequestScreen> {
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _dobCtrl = TextEditingController();

  List<dynamic> _services = [];
  String? _selectedServiceId;

  PlatformFile? _aadhaarFile;
  PlatformFile? _panFile;

  bool _loading = false;
  bool _savingDraft = false;
  String _errorMessage = '';

  @override
  void initState() {
    super.initState();
    _loadServices();
    _restoreDraft();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _dobCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadServices() async {
    try {
      final s = await BackendAPI.getServices();
      setState(() {
        _services = s;
        if (_services.isNotEmpty) {
          _selectedServiceId = _services.first['id']?.toString();
        }
      });
    } catch (_) {}
  }

  Future<void> _restoreDraft() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final draft = prefs.getString('kiosk_intake_draft');
      if (draft != null) {
        final data = jsonDecode(draft) as Map<String, dynamic>;
        if (mounted) {
          setState(() {
            if (data['name'] != null) _nameCtrl.text = data['name'];
            if (data['phone'] != null) _phoneCtrl.text = data['phone'];
            if (data['email'] != null) _emailCtrl.text = data['email'];
            if (data['dob'] != null) _dobCtrl.text = data['dob'];
            if (data['serviceId'] != null) _selectedServiceId = data['serviceId'];
          });
        }
      }
    } catch (_) {}
  }

  Future<void> _saveDraft() async {
    setState(() => _savingDraft = true);
    try {
      final prefs = await SharedPreferences.getInstance();
      final data = {
        'name': _nameCtrl.text,
        'phone': _phoneCtrl.text,
        'email': _emailCtrl.text,
        'dob': _dobCtrl.text,
        'serviceId': _selectedServiceId,
        'savedAt': DateTime.now().toIso8601String(),
      };
      await prefs.setString('kiosk_intake_draft', jsonEncode(data));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Offline counter draft saved!'), backgroundColor: Color(0xFF00B774)),
        );
      }
    } finally {
      if (mounted) setState(() => _savingDraft = false);
    }
  }

  Future<void> _pickFile(bool isAadhaar) async {
    try {
      final res = await FilePicker.platform.pickFiles(
        type: FileType.custom,
        allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png', 'heic'],
      );
      if (res != null && res.files.isNotEmpty) {
        final file = res.files.first;
        if (file.size > 2 * 1024 * 1024) {
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('${file.name} is too large (${(file.size / (1024 * 1024)).toStringAsFixed(1)} MB). Max size is 2MB.'),
                backgroundColor: const Color(0xFFEF4444),
              ),
            );
          }
          return;
        }
        setState(() {
          if (isAadhaar) { _aadhaarFile = file; }
          else { _panFile = file; }
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not attach file: $e'), backgroundColor: const Color(0xFFEF4444)),
        );
      }
    }
  }

  Future<void> _submitRequest() async {
    if (_nameCtrl.text.trim().isEmpty || _phoneCtrl.text.trim().isEmpty) {
      setState(() => _errorMessage = 'Please enter client name and phone.');
      return;
    }

    setState(() {
      _errorMessage = '';
      _loading = true;
    });

    try {
      final user = context.read<AuthProvider>().profile;

      // 1. Create or resolve customer
      String? customerId;
      try {
        final cust = await supabase
            .from('customer')
            .insert({
              'name': _nameCtrl.text.trim(),
              'phone': _phoneCtrl.text.trim(),
              'email': _emailCtrl.text.trim().isNotEmpty ? _emailCtrl.text.trim() : null,
              'referralSource': 'AGENT',
            })
            .select('id')
            .single();
        customerId = cust['id'];
      } catch (_) {}

      // 2. Create service request
      await supabase.from('service_request').insert({
        'customerId': customerId,
        'serviceId': _selectedServiceId,
        'status': 'PENDING',
        'notes': 'Intake assisted by Kiosk Counter (${user?.name ?? 'Agent'}). Client DOB: ${_dobCtrl.text}',
        'createdAt': DateTime.now().toIso8601String(),
      });

      // Clear draft
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('kiosk_intake_draft');

      if (mounted) {
        _nameCtrl.clear();
        _phoneCtrl.clear();
        _emailCtrl.clear();
        _dobCtrl.clear();
        setState(() {
          _aadhaarFile = null;
          _panFile = null;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Walk-in intake submitted successfully! Request routed to CA workstation.'),
            backgroundColor: Color(0xFF00B774),
          ),
        );
      }
    } catch (e) {
      if (mounted) setState(() => _errorMessage = 'Failed to submit intake: $e');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('WALK-IN SERVICE INTAKE', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF6B7686), letterSpacing: 0.5)),
                    SizedBox(height: 2),
                    Text('Frontline Counter Application Entry', style: TextStyle(fontSize: 12, color: Color(0xFF8A94A3))),
                  ],
                ),
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    side: const BorderSide(color: Color(0xFFC9D0DA)),
                  ),
                  onPressed: _savingDraft ? null : _saveDraft,
                  icon: const Icon(Icons.save_outlined, size: 14, color: navy),
                  label: const Text('Save Draft', style: TextStyle(fontSize: 11, color: navy, fontWeight: FontWeight.w600)),
                ),
              ],
            ),
            const SizedBox(height: 16),

            if (_errorMessage.isNotEmpty) ...[
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: const Color(0xFFFBEAEA), borderRadius: BorderRadius.circular(8)),
                child: Text(_errorMessage, style: const TextStyle(color: Color(0xFF992B2B), fontSize: 12)),
              ),
              const SizedBox(height: 14),
            ],

            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Chosen Service *', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    initialValue: _selectedServiceId,
                    isExpanded: true,
                    decoration: InputDecoration(
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                    ),
                    items: _services.map((s) {
                      final id = s['id']?.toString() ?? '';
                      final name = s['name'] ?? 'Service';
                      final price = s['price'] != null ? ' (₹${s['price']})' : '';
                      return DropdownMenuItem(value: id, child: Text('$name$price', style: const TextStyle(fontSize: 12.5), overflow: TextOverflow.ellipsis));
                    }).toList(),
                    onChanged: (val) => setState(() => _selectedServiceId = val),
                  ),
                  const SizedBox(height: 14),

                  const Text('Walk-in Client Full Name *', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _nameCtrl,
                    style: const TextStyle(fontSize: 13, color: navy),
                    decoration: InputDecoration(
                      hintText: 'e.g. Rahul Sharma',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                    ),
                  ),
                  const SizedBox(height: 14),

                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Mobile Phone *', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                            const SizedBox(height: 6),
                            TextField(
                              controller: _phoneCtrl,
                              keyboardType: TextInputType.phone,
                              style: const TextStyle(fontSize: 13, color: navy),
                              decoration: InputDecoration(
                                hintText: '+91 98765 43210',
                                filled: true,
                                fillColor: const Color(0xFFF8FAFC),
                                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Date of Birth', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                            const SizedBox(height: 6),
                            TextField(
                              controller: _dobCtrl,
                              style: const TextStyle(fontSize: 13, color: navy),
                              decoration: InputDecoration(
                                hintText: 'DD/MM/YYYY',
                                filled: true,
                                fillColor: const Color(0xFFF8FAFC),
                                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  const Text('Email Address (Optional)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    style: const TextStyle(fontSize: 13, color: navy),
                    decoration: InputDecoration(
                      hintText: 'e.g. client@gmail.com',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                    ),
                  ),
                  const SizedBox(height: 18),

                  const Text('ATTACH CITIZEN DOCUMENTS (MAX 2MB)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF6B7686))),
                  const SizedBox(height: 8),

                  _fileRow('Aadhaar Card Copy', _aadhaarFile, () => _pickFile(true), () => setState(() => _aadhaarFile = null)),
                  const SizedBox(height: 8),
                  _fileRow('PAN Card Copy', _panFile, () => _pickFile(false), () => setState(() => _panFile = null)),
                  const SizedBox(height: 20),

                  SizedBox(
                    height: 46,
                    width: double.infinity,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: navy,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                        elevation: 0,
                      ),
                      onPressed: _loading ? null : _submitRequest,
                      child: _loading
                          ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                          : const Text('Submit Application to CA Workstation', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _fileRow(String label, PlatformFile? file, VoidCallback onPick, VoidCallback onClear) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(8), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Row(
        children: [
          const Icon(Icons.attach_file, size: 16, color: Color(0xFF2563EB)),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600)),
                if (file != null)
                  Text('${file.name} (${(file.size / 1024).toStringAsFixed(0)} KB)', style: const TextStyle(fontSize: 10, color: Color(0xFF00B774)))
                else
                  const Text('PDF, JPG or HEIC under 2MB', style: TextStyle(fontSize: 10, color: Color(0xFF8A94A3))),
              ],
            ),
          ),
          if (file != null)
            IconButton(icon: const Icon(Icons.close, size: 14, color: Color(0xFFEF4444)), onPressed: onClear)
          else
            OutlinedButton(
              style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2)),
              onPressed: onPick,
              child: const Text('Browse', style: TextStyle(fontSize: 10.5)),
            ),
        ],
      ),
    );
  }
}
