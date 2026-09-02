import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import '../widgets/client_360_sheet.dart';

class OperationsWorkspaceView extends StatelessWidget {
  const OperationsWorkspaceView({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Operations Header Card
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0C4A6E), Color(0xFF0369A1)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.lightBlue.withOpacity(0.3),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text('Tax Operations & CA Filing Engine', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                ),
                const SizedBox(height: 12),
                const Text('Filing Pipelines & SLA Tracking', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white)),
                const SizedBox(height: 16),
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _MiniOpsStat('Active Requests', '2'),
                    _MiniOpsStat('Avg Turnaround', '28.4 hrs'),
                    _MiniOpsStat('SLA Target', '48 hrs'),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // Service Requests Queue
          const Text('Live Service Requests Queue', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.applications.map((app) {
            final cust = os.customers.firstWhere((c) => c.id == app.customerId, orElse: () => os.customers.first);
            return Card(
              margin: const EdgeInsets.only(bottom: 12),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(app.id, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: OSTheme.blueAccent)),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: app.slaStatus == 'AT_RISK' ? OSTheme.amberWarning.withOpacity(0.1) : OSTheme.emeraldGreen.withOpacity(0.1),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            app.slaStatus,
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                              color: app.slaStatus == 'AT_RISK' ? OSTheme.amberWarning : OSTheme.emeraldGreen,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(app.customerName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                    Text(app.serviceName, style: const TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: OSTheme.slateBg,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: OSTheme.slateBorder),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('Stage: ${app.currentStageName}', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
                              Text('${app.stageProgressPercent}%', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                            ],
                          ),
                          const SizedBox(height: 6),
                          LinearProgressIndicator(
                            value: app.stageProgressPercent / 100,
                            backgroundColor: OSTheme.slateBorder,
                            color: Colors.lightBlue,
                            minHeight: 6,
                            borderRadius: BorderRadius.circular(4),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            style: OutlinedButton.styleFrom(
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                              padding: const EdgeInsets.symmetric(vertical: 8),
                            ),
                            onPressed: () => Client360Sheet.show(context, cust),
                            child: const Text('Client 360', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: OSTheme.blueAccent,
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                              padding: const EdgeInsets.symmetric(vertical: 8),
                            ),
                            onPressed: () {
                              final nextStage = app.currentStageNumber + 1;
                              final nextName = nextStage == 2 ? 'AIS & 26AS Tax Computation' : (nextStage == 3 ? 'CA E-Filing on Portal' : 'ITR-V Acknowledgement Delivered');
                              final progress = (nextStage * 25).clamp(0, 100);
                              os.dispatchEvent('application.stage_advanced', {
                                'appId': app.id,
                                'nextStageNumber': nextStage,
                                'nextStageName': nextName,
                                'progressPercent': progress,
                              });
                            },
                            child: Text(
                              app.stageProgressPercent < 100 ? 'Advance Stage →' : 'Completed ✓',
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          }),
        ],
      ),
    );
  }
}

class _MiniOpsStat extends StatelessWidget {
  final String label;
  final String value;
  const _MiniOpsStat(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(value, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
        Text(label, style: const TextStyle(color: Colors.white60, fontSize: 10)),
      ],
    );
  }
}
