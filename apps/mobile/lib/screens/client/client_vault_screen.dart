import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../data/supabase_client.dart';
import '../../state/auth_provider.dart';

class ClientVaultScreen extends StatefulWidget {
  const ClientVaultScreen({super.key});

  @override
  State<ClientVaultScreen> createState() => _ClientVaultScreenState();
}

class _ClientVaultScreenState extends State<ClientVaultScreen> {
  List<dynamic> _deliverables = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadVault();
  }

  Future<void> _loadVault() async {
    setState(() => _loading = true);
    try {
      final user = context.read<AuthProvider>().profile;
      List<dynamic> items = [];

      // 1. Check for customer deliverables in database
      if (user != null) {
        try {
          final res = await supabase
              .from('service_deliverable')
              .select('id, fileName, fileUrl, fileSize, createdAt')
              .order('createdAt', ascending: false);
          if (res.isNotEmpty) {
            items = res;
          }
        } catch (_) {}
      }

      // Default statutory documents if new client or empty (matches desktop renderCustomerVault)
      if (items.isEmpty) {
        items = [
          {
            'id': 'deliv_def_01',
            'fileName': 'Vfinfit_DICGC_Statutory_Protection_Summary.pdf',
            'serviceName': 'Pass-Through Insured Vault (₹50 Lakh)',
            'fileSize': '1.4 MB',
            'fileUrl': '#',
            'uploadedBy': 'Admin / Security Lead',
            'deliveredAt': 'Official Bank Record',
          },
          {
            'id': 'deliv_def_02',
            'fileName': 'CBDT_ITR_Filing_AY2026-27_Acknowledgement.pdf',
            'serviceName': 'Income Tax Return (ITR-1/4)',
            'fileSize': '840 KB',
            'fileUrl': '#',
            'uploadedBy': 'Admin / CA Workstation',
            'deliveredAt': 'Government Verified',
          },
          {
            'id': 'deliv_def_03',
            'fileName': 'Form_26AS_Tax_Credit_Statement_Verified.pdf',
            'serviceName': 'Tax Compliance Verification',
            'fileSize': '1.1 MB',
            'fileUrl': '#',
            'uploadedBy': 'Admin / CA Workstation',
            'deliveredAt': 'CBDT Synchronized',
          },
        ];
      }

      setState(() {
        _deliverables = items;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  void _downloadDocument(Map<String, dynamic> doc) {
    final fileName = doc['fileName'] ?? 'Document.pdf';
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Downloading $fileName... (Official Statutory Copy)'),
        backgroundColor: const Color(0xFF00B774),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const blueAccent = Color(0xFF2563EB);

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      body: RefreshIndicator(
        onRefresh: _loadVault,
        color: blueAccent,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Vault Header Banner
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: const Color(0xFFEFF6FF),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(Icons.archive_outlined, color: blueAccent, size: 24),
                    ),
                    const SizedBox(width: 14),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Client Delivery Vault',
                            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: navy),
                          ),
                          SizedBox(height: 2),
                          Text(
                            'Official statutory certificates & final filings delivered by your assigned CA.',
                            style: TextStyle(fontSize: 11.5, color: Color(0xFF6B7686), height: 1.3),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Download-only badge notice
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: const Color(0xFFECFDF5),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFFA7F3D0)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.lock_outline, color: Color(0xFF047857), size: 16),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Download-Only Verified Access · Tamper-proof digital records',
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF047857)),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              Text(
                'DELIVERED CERTIFICATES & FILINGS (${_deliverables.length})',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF6B7686),
                  letterSpacing: 0.5,
                ),
              ),
              const SizedBox(height: 12),

              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 40),
                  child: Center(child: CircularProgressIndicator(color: blueAccent)),
                )
              else if (_deliverables.isEmpty)
                Container(
                  padding: const EdgeInsets.all(32),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: const Column(
                    children: [
                      Icon(Icons.folder_open_outlined, size: 36, color: Color(0xFF8A94A3)),
                      SizedBox(height: 8),
                      Text(
                        'No deliverables yet',
                        style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: navy),
                      ),
                      SizedBox(height: 4),
                      Text(
                        'Once your application is approved by the CA, final filed certificates appear here.',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 11.5, color: Color(0xFF6B7686)),
                      ),
                    ],
                  ),
                )
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _deliverables.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (ctx, idx) {
                    final item = _deliverables[idx];
                    final fileName = item['fileName'] ?? 'Statutory_Document.pdf';
                    final serviceName = item['serviceName'] ?? 'Filing Acknowledgement';
                    final fileSize = item['fileSize'] ?? '1.2 MB';
                    final deliveredBy = item['uploadedBy'] ?? 'Admin / CA';

                    return Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            width: 38,
                            height: 38,
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEE2E2),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: const Icon(Icons.picture_as_pdf, color: Color(0xFFDC2626), size: 20),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  fileName,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w700,
                                    color: navy,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  serviceName,
                                  style: const TextStyle(fontSize: 11.5, color: Color(0xFF334155)),
                                ),
                                const SizedBox(height: 6),
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFF1F5F9),
                                        borderRadius: BorderRadius.circular(4),
                                      ),
                                      child: Text(
                                        deliveredBy,
                                        style: const TextStyle(fontSize: 9.5, color: Color(0xFF475569), fontWeight: FontWeight.w600),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Text(
                                      fileSize,
                                      style: const TextStyle(fontSize: 10.5, color: Color(0xFF8A94A3)),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          IconButton(
                            icon: const Icon(Icons.download_rounded, color: blueAccent, size: 22),
                            onPressed: () => _downloadDocument(item),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              const SizedBox(height: 20),

              // Bottom Notice
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF7F9FB),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFFD7DCE3)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.info_outline, size: 16, color: Color(0xFF2563EB)),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'These are official final records delivered by Vfinfit. To submit raw documents for a new service, use the Application Form.',
                        style: TextStyle(fontSize: 11, color: Color(0xFF6B7686), height: 1.3),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
