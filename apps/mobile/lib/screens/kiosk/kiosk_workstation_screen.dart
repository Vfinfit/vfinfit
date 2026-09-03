import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../data/api_client.dart';
import '../../data/supabase_client.dart';
import '../../state/auth_provider.dart';
import 'kiosk_pos_modal.dart';
import 'kiosk_ekyc_modal.dart';

class KioskWorkstationScreen extends StatefulWidget {
  const KioskWorkstationScreen({super.key});

  @override
  State<KioskWorkstationScreen> createState() => _KioskWorkstationScreenState();
}

class _KioskWorkstationScreenState extends State<KioskWorkstationScreen> {
  int _tokenCount = 14;
  List<dynamic> _requests = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadDashboard();
  }

  Future<void> _loadDashboard() async {
    setState(() => _loading = true);
    try {
      final reqs = await BackendAPI.getRequests();
      setState(() {
        _requests = reqs;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  void _issueQueueToken() {
    setState(() => _tokenCount++);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Token #A-$_tokenCount issued! SMS alert sent to walk-in client.'),
        backgroundColor: const Color(0xFF00B774),
      ),
    );
  }

  void _openPOSModal() {
    showDialog(
      context: context,
      builder: (_) => const KioskPOSModal(),
    );
  }

  void _openEKYCModal() {
    showDialog(
      context: context,
      builder: (_) => KioskEKYCModal(onClientRegistered: _loadDashboard),
    );
  }

  void _openHQCallDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Row(
          children: [
            Icon(Icons.headset_mic, color: Color(0xFF0B192C), size: 20),
            SizedBox(width: 8),
            Text('HQ Tax Expert Escalation', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircleAvatar(
              radius: 28,
              backgroundColor: const Color(0xFFEDF1F6),
              child: const Icon(Icons.person, color: Color(0xFF0B192C), size: 32),
            ),
            const SizedBox(height: 10),
            const Text('CA Vikram Malhotra (Head Office)', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
            const SizedBox(height: 2),
            const Text('Status: Online · Senior Tax Consultant', style: TextStyle(color: Color(0xFF00B774), fontSize: 11, fontWeight: FontWeight.w600)),
            const SizedBox(height: 8),
            const Text('Dial direct escalation hotline for complex filings or rejection appeals.', textAlign: TextAlign.center, style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF00B774), foregroundColor: Colors.white),
            onPressed: () async {
              Navigator.pop(ctx);
              final url = Uri.parse('tel:+919155790632');
              if (await canLaunchUrl(url)) await launchUrl(url);
            },
            icon: const Icon(Icons.call, size: 16),
            label: const Text('Call Senior CA'),
          ),
        ],
      ),
    );
  }

  Future<void> _deleteRequest(String reqId) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Request?', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
        content: const Text('Are you sure you want to remove this service request record?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete', style: TextStyle(color: Color(0xFFDC2626))),
          ),
        ],
      ),
    );

    if (confirm == true) {
      try {
        await supabase.from('service_request').delete().eq('id', reqId);
        _loadDashboard();
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Request deleted successfully.'), backgroundColor: Color(0xFF00B774)),
          );
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Could not delete: $e'), backgroundColor: const Color(0xFFEF4444)),
          );
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const blueAccent = Color(0xFF2563EB);
    const emerald = Color(0xFF00B774);
    final user = context.watch<AuthProvider>().profile;

    final totalReqs = _requests.length;
    final approvedReqs = _requests.where((r) => (r['status'] ?? '').toString().toUpperCase() == 'APPROVED' || (r['status'] ?? '').toString().toUpperCase() == 'COMPLETED').length;
    final pendingReqs = _requests.where((r) => (r['status'] ?? '').toString().toUpperCase() == 'PENDING' || (r['status'] ?? '').toString().toUpperCase() == 'PROCESSING').length;
    final rejectedReqs = _requests.where((r) => (r['status'] ?? '').toString().toUpperCase() == 'REJECTED').toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      body: RefreshIndicator(
        onRefresh: _loadDashboard,
        color: blueAccent,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Terminal Banner
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF071747), Color(0xFF1E3A8A)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.1),
                      blurRadius: 16,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.blue.withValues(alpha: 0.25),
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: Colors.blue.withValues(alpha: 0.4)),
                          ),
                          child: const Text(
                            'KIOSK WORKSTATION #KSK-CHD-01',
                            style: TextStyle(
                              color: Color(0xFF38BDF8),
                              fontSize: 9.5,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.5,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(
                            children: [
                              Container(width: 6, height: 6, decoration: const BoxDecoration(color: emerald, shape: BoxShape.circle)),
                              const SizedBox(width: 5),
                              const Text('ONLINE', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      user?.name ?? 'Counter Operator',
                      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white),
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      'Patna Maurya Lok Hub Counter · Frontline Citizen Service Desk',
                      style: TextStyle(fontSize: 11.5, color: Color(0xFFCBD5E1)),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        _miniTerminalStat('Today Walk-ins', '$_tokenCount Served'),
                        const SizedBox(width: 12),
                        _miniTerminalStat('Queue Status', 'Normal Flow'),
                        const SizedBox(width: 12),
                        _miniTerminalStat('Direct Comm.', '10% Share'),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              // KPI Stats Grid
              GridView.count(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisCount: 2,
                childAspectRatio: 2.1,
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                children: [
                  _statCard('TOTAL CLIENTS', '14 Active', Icons.people_outline, navy),
                  _statCard('APPROVED FILINGS', '$approvedReqs Done', Icons.check_circle_outline, emerald),
                  _statCard('PENDING INTAKE', '$pendingReqs Under CA', Icons.pending_actions, const Color(0xFFF59E0B)),
                  _statCard('TOTAL REQUESTS', '$totalReqs Recorded', Icons.assignment_outlined, blueAccent),
                ],
              ),
              const SizedBox(height: 20),

              // Quick Actions Grid
              const Text(
                'FRONTLINE QUICK ACTIONS',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF6B7686),
                  letterSpacing: 0.5,
                ),
              ),
              const SizedBox(height: 10),

              Row(
                children: [
                  Expanded(
                    child: _actionButton(
                      label: 'Express Intake',
                      icon: Icons.flash_on,
                      color: navy,
                      onTap: () => context.go('/kiosk/new-request'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _actionButton(
                      label: 'Instant eKYC',
                      icon: Icons.badge_outlined,
                      color: const Color(0xFF0F766E),
                      onTap: _openEKYCModal,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _actionButton(
                      label: 'POS Cash & UPI',
                      icon: Icons.qr_code_scanner,
                      color: const Color(0xFF7C3AED),
                      onTap: _openPOSModal,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: _actionButton(
                      label: 'Issue Token (#A-$_tokenCount)',
                      icon: Icons.confirmation_number_outlined,
                      color: const Color(0xFFB45309),
                      onTap: _issueQueueToken,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _actionButton(
                      label: 'Call HQ Expert',
                      icon: Icons.headset_mic_outlined,
                      color: const Color(0xFFDC2626),
                      onTap: _openHQCallDialog,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 22),

              // Rejection & Revision Resolution Desk (if any)
              if (rejectedReqs.isNotEmpty) ...[
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFFCA5A5)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.warning_amber_rounded, color: Color(0xFFDC2626), size: 18),
                          const SizedBox(width: 6),
                          Text(
                            'REJECTION DESK · ACTION REQUIRED (${rejectedReqs.length})',
                            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: Color(0xFFDC2626)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      ...rejectedReqs.map((r) {
                        return Container(
                          margin: const EdgeInsets.only(bottom: 6),
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(r['serviceName'] ?? 'Filing', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12, color: navy)),
                                  Text('Reason: Needs clearer PAN scan', style: const TextStyle(fontSize: 10.5, color: Color(0xFF64748B))),
                                ],
                              ),
                              ElevatedButton(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: const Color(0xFFDC2626),
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
                                ),
                                onPressed: () => context.go('/kiosk/new-request'),
                                child: const Text('Re-upload', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                              ),
                            ],
                          ),
                        );
                      }),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
              ],

              // Recent Service Requests
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'RECENT COUNTER FILINGS',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF6B7686),
                      letterSpacing: 0.5,
                    ),
                  ),
                  TextButton(
                    onPressed: () => context.go('/kiosk/new-request'),
                    child: const Text('+ New Intake', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: blueAccent)),
                  ),
                ],
              ),
              const SizedBox(height: 8),

              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 24),
                  child: Center(child: CircularProgressIndicator(color: blueAccent)),
                )
              else if (_requests.isEmpty)
                Container(
                  padding: const EdgeInsets.all(24),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: const Text('No recent filings. Tap Express Intake to register a walk-in application.', style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                )
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _requests.take(8).length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (ctx, idx) {
                    final item = _requests[idx];
                    final reqId = (item['id'] ?? '').toString();
                    final shortId = reqId.startsWith('req_') ? reqId : '#REQ-${reqId.substring(0, reqId.length > 8 ? 8 : reqId.length)}';
                    final clientName = item['customerName'] ?? item['customer']?['name'] ?? 'Direct Client';
                    final serviceName = item['serviceName'] ?? item['service']?['name'] ?? 'Filing';
                    final st = (item['status'] ?? 'PENDING').toString().toUpperCase();

                    return Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Text(shortId, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: blueAccent, fontFamily: 'monospace')),
                                    const SizedBox(width: 8),
                                    Text(clientName, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: navy)),
                                  ],
                                ),
                                const SizedBox(height: 2),
                                Text(serviceName, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                            decoration: BoxDecoration(
                              color: st == 'COMPLETED' ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              st,
                              style: TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                color: st == 'COMPLETED' ? const Color(0xFF15803D) : const Color(0xFFB45309),
                              ),
                            ),
                          ),
                          const SizedBox(width: 6),
                          IconButton(
                            icon: const Icon(Icons.delete_outline, size: 16, color: Color(0xFF94A3B8)),
                            onPressed: () => _deleteRequest(reqId),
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

  Widget _miniTerminalStat(String label, String value) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontSize: 9, color: Color(0xFF94A3B8))),
            const SizedBox(height: 2),
            Text(value, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Colors.white)),
          ],
        ),
      ),
    );
  }

  Widget _statCard(String label, String value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, color: color, size: 18),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(label, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: Color(0xFF6B7686))),
                const SizedBox(height: 2),
                Text(value, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: color)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _actionButton({required String label, required IconData icon, required Color color, required VoidCallback onTap}) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.02),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(height: 6),
            Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: color),
            ),
          ],
        ),
      ),
    );
  }
}
