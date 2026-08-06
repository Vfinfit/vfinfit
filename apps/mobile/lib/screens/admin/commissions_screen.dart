import 'package:flutter/material.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';

/// Ports app/(admin)/commissions.tsx.
class AdminCommissionsScreen extends StatefulWidget {
  const AdminCommissionsScreen({super.key});

  @override
  State<AdminCommissionsScreen> createState() => _AdminCommissionsScreenState();
}

class _AdminCommissionsScreenState extends State<AdminCommissionsScreen> {
  List<Map<String, dynamic>> _ledger = [];
  List<Map<String, dynamic>> _rules = [];
  List<Map<String, dynamic>> _wallets = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchCommissionsData();
    if (!mounted) return;
    setState(() {
      _ledger = List<Map<String, dynamic>>.from(res['ledger'] ?? []);
      _rules = List<Map<String, dynamic>>.from(res['rules'] ?? []);
      _wallets = List<Map<String, dynamic>>.from(res['wallets'] ?? []);
      _loading = false;
    });
  }

  Future<void> _updateStatus(String id, String status) async {
    await BackendAPI.updateCommissionStatus(id, status);
    _load();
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
                const DetailHeader(title: 'Commissions & Payouts'),
                const Spacer(),
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: TextButton(
                    onPressed: () => ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Bulk payout queued (demo).'))),
                    child: Text('Bulk Pay', style: TextStyle(color: colors.accent, fontWeight: FontWeight.bold)),
                  ),
                ),
              ],
            ),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: colors.accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView(
                        padding: const EdgeInsets.all(16),
                        children: [
                          SizedBox(
                            height: 90,
                            child: ListView(
                              scrollDirection: Axis.horizontal,
                              children: [
                                for (final w in _wallets)
                                  Container(
                                    width: 170,
                                    margin: const EdgeInsets.only(right: 10),
                                    padding: const EdgeInsets.all(12),
                                    decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(14), border: Border.all(color: colors.border)),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        Text(w['agentName']?.toString() ?? '', style: TextStyle(color: colors.text, fontSize: 12, fontWeight: FontWeight.w600)),
                                        const SizedBox(height: 4),
                                        Text('₹${w['balance']}', style: TextStyle(color: colors.success, fontSize: 16, fontWeight: FontWeight.bold)),
                                        Text('Pending ₹${w['pendingPayout']}', style: TextStyle(color: colors.warning, fontSize: 10)),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 20),
                          Text('Commission Ledger', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14)),
                          const SizedBox(height: 8),
                          for (final c in _ledger)
                            Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(12), border: Border.all(color: colors.border)),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text(c['agentName']?.toString() ?? '', style: TextStyle(color: colors.text, fontWeight: FontWeight.w600, fontSize: 13)),
                                      Text('₹${c['amount']}', style: TextStyle(color: colors.success, fontWeight: FontWeight.bold, fontSize: 13)),
                                    ],
                                  ),
                                  Text('${c['kioskName']} · ${c['date']}', style: TextStyle(color: colors.subtle, fontSize: 11)),
                                  const SizedBox(height: 8),
                                  Row(
                                    children: [
                                      if (c['status'] == 'PENDING')
                                        TextButton(
                                          onPressed: () => _updateStatus(c['id'].toString(), 'APPROVED'),
                                          child: Text('Approve', style: TextStyle(color: colors.accent, fontSize: 12, fontWeight: FontWeight.bold)),
                                        ),
                                      if (c['status'] == 'APPROVED')
                                        TextButton(
                                          onPressed: () => _updateStatus(c['id'].toString(), 'PAID'),
                                          child: Text('Pay Out', style: TextStyle(color: colors.success, fontSize: 12, fontWeight: FontWeight.bold)),
                                        ),
                                      Text(c['status']?.toString() ?? '', style: TextStyle(color: colors.muted, fontSize: 11)),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          const SizedBox(height: 20),
                          Text('Commission Rule Engine', style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14)),
                          const SizedBox(height: 8),
                          for (final r in _rules)
                            Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(12), border: Border.all(color: colors.border)),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(r['serviceCategory']?.toString() ?? '', style: TextStyle(color: colors.text, fontSize: 13)),
                                  Text('${r['commissionRate']}%', style: TextStyle(color: colors.purple, fontSize: 13, fontWeight: FontWeight.bold)),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
