import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:file_picker/file_picker.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../data/api_client.dart';
import '../../data/supabase_client.dart';
import '../../state/auth_provider.dart';

class ClientNewApplicationScreen extends StatefulWidget {
  final Map<String, dynamic>? initialService;

  const ClientNewApplicationScreen({super.key, this.initialService});

  @override
  State<ClientNewApplicationScreen> createState() => _ClientNewApplicationScreenState();
}

class _ClientNewApplicationScreenState extends State<ClientNewApplicationScreen> {
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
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
    _loadInitialData();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _dobCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadInitialData() async {
    final profile = context.read<AuthProvider>().profile;
    if (profile != null) {
      _nameCtrl.text = profile.name;
      _emailCtrl.text = profile.email;
      _phoneCtrl.text = profile.phone;
    }

    try {
      final s = await BackendAPI.getServices();
      setState(() {
        _services = s;
        if (widget.initialService != null) {
          _selectedServiceId = widget.initialService!['id']?.toString();
        } else if (_services.isNotEmpty) {
          _selectedServiceId = _services.first['id']?.toString();
        }
      });
    } catch (_) {}

    _restoreDraft();
  }

  Future<void> _restoreDraft() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final draft = prefs.getString('client_intake_draft');
      if (draft != null) {
        final data = jsonDecode(draft) as Map<String, dynamic>;
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: const Text('Restored previously saved offline draft!'),
              action: SnackBarAction(
                label: 'Dismiss',
                onPressed: () {},
              ),
            ),
          );
          setState(() {
            if (data['name'] != null && _nameCtrl.text.isEmpty) _nameCtrl.text = data['name'];
            if (data['phone'] != null && _phoneCtrl.text.isEmpty) _phoneCtrl.text = data['phone'];
            if (data['email'] != null && _emailCtrl.text.isEmpty) _emailCtrl.text = data['email'];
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
        'email': _emailCtrl.text,
        'phone': _phoneCtrl.text,
        'dob': _dobCtrl.text,
        'serviceId': _selectedServiceId,
        'savedAt': DateTime.now().toIso8601String(),
      };
      await prefs.setString('client_intake_draft', jsonEncode(data));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Draft saved locally on this device!'), backgroundColor: Color(0xFF00B774)),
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
        // 2MB size check: 2 * 1024 * 1024 bytes
        if (file.size > 2 * 1024 * 1024) {
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('${file.name} is too large (${(file.size / (1024 * 1024)).toStringAsFixed(1)} MB). Maximum allowed size is 2MB.'),
                backgroundColor: const Color(0xFFEF4444),
              ),
            );
          }
          return;
        }

        setState(() {
          if (isAadhaar) {
            _aadhaarFile = file;
          } else {
            _panFile = file;
          }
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

  Future<void> _submitApplication() async {
    if (_nameCtrl.text.trim().isEmpty || _phoneCtrl.text.trim().isEmpty) {
      setState(() => _errorMessage = 'Please provide client name and phone number.');
      return;
    }

    if (_selectedServiceId == null) {
      setState(() => _errorMessage = 'Please select a service.');
      return;
    }

    setState(() {
      _errorMessage = '';
      _loading = true;
    });

    try {
      final auth = context.read<AuthProvider>();
      final profile = auth.profile;

      // 1. Create or ensure customer record
      String? customerId;
      try {
        final custRes = await supabase
            .from('customer')
            .select('id')
            .eq('email', _emailCtrl.text.trim())
            .maybeSingle();

        if (custRes != null) {
          customerId = custRes['id'];
        } else {
          final newCust = await supabase.from('customer').insert({
            'name': _nameCtrl.text.trim(),
            'email': _emailCtrl.text.trim().isNotEmpty ? _emailCtrl.text.trim() : null,
            'phone': _phoneCtrl.text.trim(),
            'userId': profile?.id,
          }).select('id').single();
          customerId = newCust['id'];
        }
      } catch (_) {}

      // 2. Create service request
      await supabase.from('service_request').insert({
        'customerId': customerId,
        'serviceId': _selectedServiceId,
        'status': 'PENDING',
        'notes': 'Submitted via VFinFit Client Mobile Portal. DOB: ${_dobCtrl.text}',
        'createdAt': DateTime.now().toIso8601String(),
      });

      // Clear draft on success
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('client_intake_draft');

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Application submitted successfully! Our CA team will review it shortly.'),
            backgroundColor: Color(0xFF00B774),
          ),
        );
        context.pop();
        context.go('/client/applications');
      }
    } catch (e) {
      if (mounted) {
        setState(() => _errorMessage = 'Failed to submit application: $e');
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      appBar: AppBar(
        backgroundColor: navy,
        elevation: 0,
        title: const Text('New Application Intake', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.white),
          onPressed: () => context.pop(),
        ),
        actions: [
          TextButton.icon(
            onPressed: _savingDraft ? null : _saveDraft,
            icon: const Icon(Icons.save_outlined, color: Colors.white70, size: 16),
            label: const Text('Save Draft', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_errorMessage.isNotEmpty) ...[
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFBEAEA),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFFE0A3A3)),
                ),
                child: Text(_errorMessage, style: const TextStyle(color: Color(0xFF992B2B), fontSize: 12)),
              ),
              const SizedBox(height: 16),
            ],

            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Select Service *', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    initialValue: _selectedServiceId,
                    isExpanded: true,
                    decoration: InputDecoration(
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                    ),
                    items: _services.map((s) {
                      final id = s['id']?.toString() ?? '';
                      final name = s['name'] ?? 'Service';
                      final price = s['price'] != null ? ' (₹${s['price']})' : '';
                      return DropdownMenuItem<String>(
                        value: id,
                        child: Text('$name$price', style: const TextStyle(fontSize: 12.5, color: navy), overflow: TextOverflow.ellipsis),
                      );
                    }).toList(),
                    onChanged: (val) => setState(() => _selectedServiceId = val),
                  ),
                  const SizedBox(height: 16),

                  const Text('Full Legal Name *', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _nameCtrl,
                    style: const TextStyle(fontSize: 13, color: navy),
                    decoration: InputDecoration(
                      hintText: 'As printed on Aadhaar / PAN',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                    ),
                  ),
                  const SizedBox(height: 14),

                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Mobile Number *', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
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
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 12),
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
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  const Text('Email Address', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    style: const TextStyle(fontSize: 13, color: navy),
                    decoration: InputDecoration(
                      hintText: 'e.g. client@example.com',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                    ),
                  ),
                  const SizedBox(height: 20),

                  // Document Attachments Section
                  const Text('STATUTORY DOCUMENTS (MAX 2MB EACH)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF6B7686))),
                  const SizedBox(height: 10),

                  // Aadhaar Attachment
                  _fileAttachmentRow(
                    label: 'Aadhaar Card (Front/Back)',
                    file: _aadhaarFile,
                    onPick: () => _pickFile(true),
                    onClear: () => setState(() => _aadhaarFile = null),
                  ),
                  const SizedBox(height: 10),

                  // PAN Attachment
                  _fileAttachmentRow(
                    label: 'PAN Card Scan / Copy',
                    file: _panFile,
                    onPick: () => _pickFile(false),
                    onClear: () => setState(() => _panFile = null),
                  ),
                  const SizedBox(height: 24),

                  // Submit Button
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: navy,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                        elevation: 0,
                      ),
                      onPressed: _loading ? null : _submitApplication,
                      child: _loading
                          ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                          : const Text('Submit Application to CA Team', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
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

  Widget _fileAttachmentRow({
    required String label,
    required PlatformFile? file,
    required VoidCallback onPick,
    required VoidCallback onClear,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          const Icon(Icons.attach_file, size: 18, color: Color(0xFF2563EB)),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF13294B))),
                if (file != null)
                  Text(
                    '${file.name} (${(file.size / 1024).toStringAsFixed(0)} KB)',
                    style: const TextStyle(fontSize: 10.5, color: Color(0xFF00B774), fontWeight: FontWeight.w600),
                  )
                else
                  const Text('PDF, JPG, PNG or HEIC (under 2MB)', style: TextStyle(fontSize: 10.5, color: Color(0xFF8A94A3))),
              ],
            ),
          ),
          if (file != null)
            IconButton(icon: const Icon(Icons.close, size: 16, color: Color(0xFFEF4444)), onPressed: onClear)
          else
            OutlinedButton(
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
              ),
              onPressed: onPick,
              child: const Text('Choose', style: TextStyle(fontSize: 11)),
            ),
        ],
      ),
    );
  }
}
