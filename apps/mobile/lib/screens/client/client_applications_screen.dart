import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../data/api_client.dart';
import '../../state/auth_provider.dart';

class ClientApplicationsScreen extends StatefulWidget {
  const ClientApplicationsScreen({super.key});

  @override
  State<ClientApplicationsScreen> createState() => _ClientApplicationsScreenState();
}

class _ClientApplicationsScreenState extends State<ClientApplicationsScreen> {
  List<dynamic> _requests = [];
  bool _loading = true;
  String _statusFilter = 'ALL';

  @override
  void initState() {
    super.initState();
    _loadRequests();
  }

  Future<void> _loadRequests() async {
    setState(() => _loading = true);
    try {
      final user = context.read<AuthProvider>().profile;
      final res = await BackendAPI.getRequests();
      // Filter for this user's records if present, or all if matched
      final myReqs = res.where((r) {
        if (user == null) return true;
        final name = (r['customerName'] ?? '').toString().toLowerCase();
        final email = (r['customerEmail'] ?? '').toString().toLowerCase();
        final uName = user.name.toLowerCase();
        final uEmail = user.email.toLowerCase();
        return name == uName || email == uEmail || r['customerId'] == user.id;
      }).toList();

      setState(() {
        _requests = myReqs;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _openWhatsAppInquiry(String reqId, String serviceName) async {
    final text = Uri.encodeComponent(
      'Hello Vfinfit Support Team, I would like to inquire regarding my application $reqId ($serviceName).',
    );
    final url = Uri.parse('https://wa.me/919155790632?text=$text');
    if (await canLaunchUrl(url)) {
      await launchUrl(url, mode: LaunchMode.externalApplication);
    }
  }

  Widget _buildMilestoneStepper(String status) {
    final st = status.toUpperCase();
    int currentStep = 1;
    Color barColor = const Color(0xFFF59E0B);

    if (st == 'COMPLETED' || st == 'DONE') {
      currentStep = 4;
      barColor = const Color(0xFF00B774);
    } else if (st == 'APPROVED') {
      currentStep = 3;
      barColor = const Color(0xFF00B774);
    } else if (st == 'PROCESSING' || st == 'IN_PROGRESS' || st == 'FILING') {
      currentStep = 2;
      barColor = const Color(0xFF2563EB);
    } else if (st == 'REJECTED') {
      currentStep = 1;
      barColor = const Color(0xFFEF4444);
    }

    final steps = ['Intake', '26AS Review', 'CA Filing', 'Completed'];

    return Column(
      children: [
        Row(
          children: List.generate(steps.length * 2 - 1, (index) {
            if (index.isOdd) {
              final stepIndex = (index ~/ 2) + 1;
              final isPassed = stepIndex < currentStep;
              return Expanded(
                child: Container(
                  height: 2,
                  color: isPassed ? barColor : const Color(0xFFE2E8F0),
                ),
              );
            } else {
              final stepIndex = (index ~/ 2) + 1;
              final isActive = stepIndex <= currentStep;
              final isCurrent = stepIndex == currentStep;
              return Container(
                width: 20,
                height: 20,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isActive ? barColor : const Color(0xFFE2E8F0),
                  border: isCurrent ? Border.all(color: Colors.white, width: 2) : null,
                  boxShadow: isCurrent
                      ? [
                          BoxShadow(
                            color: barColor.withValues(alpha: 0.4),
                            blurRadius: 6,
                          ),
                        ]
                      : null,
                ),
                child: Center(
                  child: Text(
                    '$stepIndex',
                    style: TextStyle(
                      color: isActive ? Colors.white : const Color(0xFF8A94A3),
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              );
            }
          }),
        ),
        const SizedBox(height: 6),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: steps.map((s) {
            return SizedBox(
              width: 65,
              child: Text(
                s,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 9.5,
                  color: Color(0xFF6B7686),
                  fontWeight: FontWeight.w500,
                ),
              ),
            );
            }).toList(),
        ),
      ],
    );
  }

  Widget _buildStatusBadge(String status) {
    final st = status.toUpperCase();
    Color bg = const Color(0xFFFEF3C7);
    Color text = const Color(0xFFB45309);
    IconData icon = Icons.access_time;
    String label = 'Under Review';

    if (st == 'COMPLETED' || st == 'DONE') {
      bg = const Color(0xFFDCFCE7);
      text = const Color(0xFF15803D);
      icon = Icons.check_circle_outline;
      label = 'Completed & Delivered';
    } else if (st == 'APPROVED') {
      bg = const Color(0xFFECFDF5);
      text = const Color(0xFF047857);
      icon = Icons.done_all;
      label = 'Approved by CA';
    } else if (st == 'PROCESSING' || st == 'IN_PROGRESS') {
      bg = const Color(0xFFEFF6FF);
      text = const Color(0xFF1D4ED8);
      icon = Icons.sync;
      label = 'Filing In Progress';
    } else if (st == 'REJECTED') {
      bg = const Color(0xFFFEF2F2);
      text = const Color(0xFFB91C1C);
      icon = Icons.error_outline;
      label = 'Action Required';
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: text.withValues(alpha: 0.2)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: text, size: 12),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(color: text, fontSize: 10.5, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const blueAccent = Color(0xFF2563EB);

    final filtered = _requests.where((r) {
      if (_statusFilter == 'ALL') return true;
      final st = (r['status'] ?? 'PENDING').toString().toUpperCase();
      if (_statusFilter == 'ACTIVE') {
        return st == 'PENDING' || st == 'PROCESSING' || st == 'IN_PROGRESS';
      }
      if (_statusFilter == 'COMPLETED') {
        return st == 'COMPLETED' || st == 'APPROVED';
      }
      if (_statusFilter == 'REJECTED') {
        return st == 'REJECTED';
      }
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      body: RefreshIndicator(
        onRefresh: _loadRequests,
        color: blueAccent,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header & CTA
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'MY APPLICATIONS',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF6B7686),
                          letterSpacing: 0.5,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${filtered.length} application${filtered.length == 1 ? '' : 's'} on record',
                        style: const TextStyle(fontSize: 12, color: Color(0xFF8A94A3)),
                      ),
                    ],
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: navy,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                    ),
                    onPressed: () => context.push('/client/new-application'),
                    icon: const Icon(Icons.add, size: 14),
                    label: const Text(
                      'New Application',
                      style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Filter Tabs
              Row(
                children: [
                  _filterButton('ALL', 'All'),
                  const SizedBox(width: 8),
                  _filterButton('ACTIVE', 'Active'),
                  const SizedBox(width: 8),
                  _filterButton('COMPLETED', 'Done'),
                  const SizedBox(width: 8),
                  _filterButton('REJECTED', 'Action Needed'),
                ],
              ),
              const SizedBox(height: 16),

              // Requests List
              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 40),
                  child: Center(child: CircularProgressIndicator(color: blueAccent)),
                )
              else if (filtered.isEmpty)
                Container(
                  padding: const EdgeInsets.all(36),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    children: [
                      const Icon(Icons.description_outlined, size: 40, color: Color(0xFF8A94A3)),
                      const SizedBox(height: 12),
                      const Text(
                        'No applications found',
                        style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: navy),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'Browse our marketplace to apply for tax filing or compliance.',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 11.5, color: Color(0xFF6B7686)),
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: blueAccent,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                        ),
                        onPressed: () => context.go('/client/services'),
                        child: const Text('Browse Services', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                      ),
                    ],
                  ),
                )
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: filtered.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 14),
                  itemBuilder: (ctx, idx) {
                    final item = filtered[idx];
                    final reqId = (item['id'] ?? 'req_$idx').toString();
                    final shortId = reqId.startsWith('req_') ? reqId : '#REQ-${reqId.substring(0, reqId.length > 8 ? 8 : reqId.length)}';
                    final serviceName = item['serviceName'] ?? item['service']?['name'] ?? 'Statutory Filing';
                    final status = (item['status'] ?? 'PENDING').toString();
                    final amount = item['totalAmount'] ?? item['amount'] ?? 0;
                    final notes = item['notes'] as String?;

                    return Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.03),
                            blurRadius: 8,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Header: ID + Status
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                shortId,
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                  color: blueAccent,
                                  fontFamily: 'monospace',
                                ),
                              ),
                              _buildStatusBadge(status),
                            ],
                          ),
                          const SizedBox(height: 8),

                          // Service Name & Amount
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: Text(
                                  serviceName,
                                  style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                    color: navy,
                                  ),
                                ),
                              ),
                              Text(
                                '₹${NumberFormatHelper.format(amount)}',
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                  color: navy,
                                  fontFamily: 'monospace',
                                ),
                              ),
                            ],
                          ),

                          if (notes != null && notes.isNotEmpty) ...[
                            const SizedBox(height: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF8FAFC),
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                              ),
                              child: Row(
                                children: [
                                  const Icon(Icons.comment_outlined, size: 12, color: Color(0xFF64748B)),
                                  const SizedBox(width: 6),
                                  Expanded(
                                    child: Text(
                                      notes,
                                      style: const TextStyle(fontSize: 11, color: Color(0xFF475569)),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],

                          const SizedBox(height: 14),

                          // Milestone Stepper
                          _buildMilestoneStepper(status),
                          const SizedBox(height: 14),

                          // Actions
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              TextButton.icon(
                                style: TextButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  foregroundColor: const Color(0xFF16A34A),
                                ),
                                onPressed: () => _openWhatsAppInquiry(shortId, serviceName),
                                icon: const Icon(Icons.chat_bubble_outline, size: 14),
                                label: const Text('Inquire on WhatsApp', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600)),
                              ),
                              OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                  side: const BorderSide(color: Color(0xFFC9D0DA)),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
                                ),
                                onPressed: () => context.go('/client/vault'),
                                child: const Text('View Vault', style: TextStyle(fontSize: 11, color: navy, fontWeight: FontWeight.w600)),
                              ),
                            ],
                          ),
                        ],
                      ),
                    );
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _filterButton(String key, String label) {
    final isSelected = _statusFilter == key;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _statusFilter = key),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 6),
          decoration: BoxDecoration(
            color: isSelected ? const Color(0xFF0B192C) : Colors.white,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(
              color: isSelected ? const Color(0xFF0B192C) : const Color(0xFFC9D0DA),
            ),
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 11,
              fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
              color: isSelected ? Colors.white : const Color(0xFF3C4757),
            ),
          ),
        ),
      ),
    );
  }
}

class NumberFormatHelper {
  static String format(dynamic value) {
    if (value == null) return '0';
    try {
      final num n = num.parse(value.toString());
      return n.toStringAsFixed(0);
    } catch (_) {
      return value.toString();
    }
  }
}
