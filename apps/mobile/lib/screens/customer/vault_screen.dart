import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../data/api_client.dart';
import '../../state/auth_provider.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/screen_header.dart';

class CustomerVaultScreen extends StatefulWidget {
  const CustomerVaultScreen({super.key});

  @override
  State<CustomerVaultScreen> createState() => _CustomerVaultScreenState();
}

class _CustomerVaultScreenState extends State<CustomerVaultScreen> {
  List<Map<String, dynamic>> _documents = [];
  bool _loading = true;
  String _selectedCategory = 'All';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final profile = context.read<AuthProvider>().profile;
    final docs = await BackendAPI.fetchVaultDocuments(customerEmail: profile?.email);
    if (!mounted) return;
    setState(() {
      _documents = docs;
      _loading = false;
    });
  }

  Future<void> _openDocument(String url) async {
    final uri = Uri.parse(url);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } else {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Opening document preview...')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.customer, Theme.of(context).brightness);

    final categories = ['All', ...{for (var d in _documents) d['category']?.toString() ?? 'General'}];

    final filteredDocs = _selectedCategory == 'All'
        ? _documents
        : _documents.where((d) => d['category'] == _selectedCategory).toList();

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(
              title: 'Document Vault',
              subtitle: 'Access your final verified documents & certificates',
              accentColor: accent,
            ),
            if (categories.length > 1)
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Row(
                  children: categories.map((cat) {
                    final selected = _selectedCategory == cat;
                    return GestureDetector(
                      onTap: () => setState(() => _selectedCategory = cat),
                      child: Container(
                        margin: const EdgeInsets.only(right: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                        decoration: BoxDecoration(
                          color: selected ? accent : colors.surface,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: selected ? accent : colors.border),
                        ),
                        child: Text(
                          cat,
                          style: TextStyle(
                            color: selected ? Colors.white : colors.text,
                            fontWeight: selected ? FontWeight.bold : FontWeight.normal,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ),

            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : filteredDocs.isEmpty
                      ? Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(Icons.folder_open_outlined, size: 48, color: colors.subtle),
                              const SizedBox(height: 12),
                              Text('No documents in vault yet', style: TextStyle(color: colors.subtle)),
                              const SizedBox(height: 4),
                              Text('Completed filing files will automatically appear here.',
                                  style: TextStyle(color: colors.subtle, fontSize: 12)),
                            ],
                          ),
                        )
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: filteredDocs.length,
                            itemBuilder: (context, i) {
                              final d = filteredDocs[i];
                              return Container(
                                margin: const EdgeInsets.only(bottom: 12),
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  color: colors.surface,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(color: colors.border),
                                ),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.all(12),
                                      decoration: BoxDecoration(
                                        color: accent.withValues(alpha: 0.15),
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      child: Icon(
                                        d['fileType'] == 'PDF'
                                            ? Icons.picture_as_pdf
                                            : Icons.insert_drive_file_outlined,
                                        color: accent,
                                        size: 26,
                                      ),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            d['title']?.toString() ?? 'Document',
                                            style: TextStyle(
                                              color: colors.text,
                                              fontWeight: FontWeight.bold,
                                              fontSize: 14,
                                            ),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            d['serviceName']?.toString() ?? '',
                                            style: TextStyle(color: colors.subtle, fontSize: 12),
                                          ),
                                          const SizedBox(height: 6),
                                          Row(
                                            children: [
                                              Container(
                                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                decoration: BoxDecoration(
                                                  color: colors.border.withValues(alpha: 0.5),
                                                  borderRadius: BorderRadius.circular(4),
                                                ),
                                                child: Text(
                                                  d['fileType']?.toString() ?? 'PDF',
                                                  style: TextStyle(color: colors.text, fontSize: 10, fontWeight: FontWeight.bold),
                                                ),
                                              ),
                                              const SizedBox(width: 6),
                                              Text(
                                                '${d['fileSize']} • ${d['date']}',
                                                style: TextStyle(color: colors.subtle, fontSize: 11),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ),
                                    ),
                                    IconButton(
                                      icon: Icon(Icons.download_rounded, color: accent),
                                      onPressed: () => _openDocument(d['fileUrl']?.toString() ?? ''),
                                      tooltip: 'Download Document',
                                    ),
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
