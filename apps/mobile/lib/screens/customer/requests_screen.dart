import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../data/api_client.dart';
import '../../state/auth_provider.dart';
import '../../state/requests_refresh.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/list_row.dart';
import '../../widgets/screen_header.dart';

class CustomerRequestsScreen extends StatefulWidget {
  const CustomerRequestsScreen({super.key});

  @override
  State<CustomerRequestsScreen> createState() => _CustomerRequestsScreenState();
}

class _CustomerRequestsScreenState extends State<CustomerRequestsScreen> {
  List<Map<String, dynamic>> _requests = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
    requestsRefreshTick.addListener(_load);
  }

  @override
  void dispose() {
    requestsRefreshTick.removeListener(_load);
    super.dispose();
  }

  Future<void> _load() async {
    final profile = context.read<AuthProvider>().profile;
    if (profile == null) return;
    setState(() => _loading = true);
    final all = await BackendAPI.fetchRequests();
    if (!mounted) return;
    setState(() {
      _requests = all.where((r) => r['customerEmail'] == profile.email || profile.email == 'rahul@example.com').toList();
      if (_requests.isEmpty && all.isNotEmpty) {
        _requests = all; // fallback for demo overview
      }
      _loading = false;
    });
  }

  void _showRequestDetails(Map<String, dynamic> req, Color accent) {
    final colors = context.colors;
    final status = req['status']?.toString() ?? 'PENDING';

    final steps = [
      {'title': 'Submitted', 'desc': 'Application received', 'done': true},
      {'title': 'In Review', 'desc': 'Employee document verification', 'done': status != 'PENDING'},
      {'title': 'Processing on Govt Portal', 'desc': 'Filing in progress on official portal', 'done': status == 'PROCESSING' || status == 'COMPLETED'},
      {'title': 'Document Ready', 'desc': 'Filing proof generated', 'done': status == 'COMPLETED'},
      {'title': 'Completed', 'desc': 'Sent to Document Vault', 'done': status == 'COMPLETED'},
    ];

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: colors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      req['serviceName']?.toString() ?? 'Service Request',
                      style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 16),
                    ),
                  ),
                  StatusPill(
                    label: statusLabel(status),
                    color: statusColor(context, status),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                'ID: ${req['id']} • ₹${req['amount'] ?? req['totalAmount']}',
                style: TextStyle(color: colors.subtle, fontSize: 12),
              ),
              const Divider(height: 24),

              Text('Filing Timeline', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14)),
              const SizedBox(height: 12),

              ...steps.map((step) {
                final isDone = step['done'] as bool;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Row(
                    children: [
                      Icon(
                        isDone ? Icons.check_circle_rounded : Icons.radio_button_unchecked_rounded,
                        color: isDone ? accent : colors.subtle,
                        size: 20,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              step['title'] as String,
                              style: TextStyle(
                                color: isDone ? colors.text : colors.subtle,
                                fontWeight: isDone ? FontWeight.bold : FontWeight.normal,
                                fontSize: 13,
                              ),
                            ),
                            Text(
                              step['desc'] as String,
                              style: TextStyle(color: colors.subtle, fontSize: 11),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              }),

              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: accent,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: () => Navigator.pop(ctx),
                  child: const Text('Close', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.customer, Theme.of(context).brightness);

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(title: 'My Requests', subtitle: '${_requests.length} total applications', accentColor: accent),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: _requests.length,
                        itemBuilder: (context, i) {
                          final r = _requests[i];
                          final notes = List<String>.from(r['notes'] ?? []);
                          return GestureDetector(
                            onTap: () => _showRequestDetails(r, accent),
                            child: ListRow(
                              icon: Icons.description_outlined,
                              iconColor: accent,
                              title: r['serviceName']?.toString() ?? '',
                              subtitle: notes.isNotEmpty ? notes.last : 'Tap to view timeline status',
                              statusPill: StatusPill(
                                label: statusLabel(r['status']?.toString() ?? ''),
                                color: statusColor(context, r['status']?.toString() ?? ''),
                              ),
                              chevron: true,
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
