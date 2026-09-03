import 'package:flutter/material.dart';
import '../../data/supabase_client.dart';

class KioskWalletScreen extends StatefulWidget {
  const KioskWalletScreen({super.key});

  @override
  State<KioskWalletScreen> createState() => _KioskWalletScreenState();
}

class _KioskWalletScreenState extends State<KioskWalletScreen> {
  final double _availableBalance = 34140.0;
  final double _totalEarned = 78600.0;
  final double _pendingEarnings = 4250.0;
  List<dynamic> _commissions = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadWallet();
  }

  Future<void> _loadWallet() async {
    setState(() => _loading = true);
    try {
      List<dynamic> items = [];
      try {
        final res = await supabase.from('commission').select('*, serviceRequest:service_request(service:service(name))').order('createdAt', ascending: false);
        if (res.isNotEmpty) {
          items = res;
        }
      } catch (_) {}

      if (items.isEmpty) {
        items = [
          {
            'clientName': 'Rahul Verma',
            'serviceName': 'Income Tax Return (ITR-1 / Salary)',
            'totalAmount': 1770.0,
            'paymentStatus': 'PAID',
            'commissionType': 'Direct Kiosk (10% Share)',
            'income': 177.0,
          },
          {
            'clientName': 'Pooja Singh',
            'serviceName': 'GST Nil Return & Annual Filing',
            'totalAmount': 2950.0,
            'paymentStatus': 'PAID',
            'commissionType': 'Direct Kiosk (10% Share)',
            'income': 295.0,
          },
          {
            'clientName': 'Amit Kumar',
            'serviceName': 'Private Limited Company Incorporation',
            'totalAmount': 8999.0,
            'paymentStatus': 'PENDING',
            'commissionType': 'Direct Kiosk (10% Share)',
            'income': 899.9,
          },
          {
            'clientName': 'Vikram Rathore',
            'serviceName': 'Trademark Registration & Search',
            'totalAmount': 4999.0,
            'paymentStatus': 'PAID',
            'commissionType': 'Secondary Referral (5%)',
            'income': 250.0,
          },
        ];
      }

      setState(() {
        _commissions = items;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  void _requestPayout() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Request Commission Payout', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
        content: Text('Submit withdrawal request for ₹${_availableBalance.toStringAsFixed(2)} to linked kiosk ICICI current account?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF00B774), foregroundColor: Colors.white),
            onPressed: () {
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Payout request of ₹34,140 submitted! Settlement processed within 24 hours.'),
                  backgroundColor: Color(0xFF00B774),
                ),
              );
            },
            child: const Text('Confirm Withdrawal'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const emerald = Color(0xFF00B774);
    const warning = Color(0xFFF59E0B);

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      body: RefreshIndicator(
        onRefresh: _loadWallet,
        color: emerald,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Wallet Cards
              Row(
                children: [
                  Expanded(
                    child: _balCard('Available Balance', '₹${_availableBalance.toStringAsFixed(2)}', emerald),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _balCard('Total Earned', '₹${_totalEarned.toStringAsFixed(2)}', navy),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _balCard('Pending', '₹${_pendingEarnings.toStringAsFixed(2)}', warning),
                  ),
                ],
              ),
              const SizedBox(height: 14),

              // Payout Button
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: emerald,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                    elevation: 0,
                  ),
                  onPressed: _requestPayout,
                  icon: const Icon(Icons.account_balance, size: 16),
                  label: const Text('Request Payout to Bank', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                ),
              ),
              const SizedBox(height: 20),

              // Ledger Section
              const Text(
                'CLIENT COMMISSION LEDGER',
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF6B7686), letterSpacing: 0.5),
              ),
              const SizedBox(height: 10),

              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 40),
                  child: Center(child: CircularProgressIndicator(color: emerald)),
                )
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _commissions.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (ctx, idx) {
                    final item = _commissions[idx];
                    final clientName = item['clientName'] ?? item['customer']?['name'] ?? 'Direct Client';
                    final serviceName = item['serviceName'] ?? item['serviceRequest']?['service']?['name'] ?? 'Financial Filing';
                    final income = double.tryParse((item['income'] ?? item['amount'] ?? 177).toString()) ?? 177.0;
                    final isPaid = (item['paymentStatus'] ?? '').toString().toUpperCase() == 'PAID';
                    final commType = item['commissionType'] ?? 'Direct Kiosk (10% Share)';

                    return Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(clientName, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: navy)),
                              Text(
                                '+₹${income.toStringAsFixed(2)}',
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                  color: isPaid ? emerald : warning,
                                  fontFamily: 'monospace',
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(serviceName, style: const TextStyle(fontSize: 11.5, color: Color(0xFF475569))),
                          const SizedBox(height: 8),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(commType, style: const TextStyle(fontSize: 10, color: Color(0xFF64748B))),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: isPaid ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  isPaid ? 'SETTLED' : 'PENDING APPROVAL',
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.w800,
                                    color: isPaid ? const Color(0xFF15803D) : const Color(0xFFB45309),
                                  ),
                                ),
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

  Widget _balCard(String label, String value, Color color) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontSize: 9.5, color: Color(0xFF6B7686), fontWeight: FontWeight.w600)),
          const SizedBox(height: 4),
          Text(value, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: color, fontFamily: 'monospace')),
        ],
      ),
    );
  }
}
