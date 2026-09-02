import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import '../widgets/universal_task_sheet.dart';
import '../widgets/approval_sheet.dart';

class CEOWorkspaceView extends StatelessWidget {
  const CEOWorkspaceView({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final pendingApprovals = os.approvals.where((a) => a.status == 'PENDING').toList();
    final atRiskApps = os.applications.where((a) => a.slaStatus == 'AT_RISK' || a.slaStatus == 'OVERDUE').toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Executive Header Card
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [OSTheme.navyDark, OSTheme.navyPrimary],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
              boxShadow: [
                BoxShadow(
                  color: OSTheme.navyDark.withOpacity(0.3),
                  blurRadius: 10,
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
                        color: Colors.white.withOpacity(0.15),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Text('CEO Strategic Command Center', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                    ),
                    const Text('FY25-26 Live', style: TextStyle(color: Colors.white70, fontSize: 11)),
                  ],
                ),
                const SizedBox(height: 12),
                const Text('₹18,48,200', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white)),
                const Text('Total Attributed Revenue Inflow', style: TextStyle(fontSize: 12, color: Colors.white70)),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _buildMiniKpi('1,000 Leads', 'Meta & Search'),
                    _buildMiniKpi('142 Clients', 'Patna & Kolkata'),
                    _buildMiniKpi('6.8x ROAS', 'Top Performer'),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // Needs Your Executive Attention Radar
          if (pendingApprovals.isNotEmpty || atRiskApps.isNotEmpty) ...[
            const Row(
              children: [
                Icon(Icons.warning_amber_rounded, color: OSTheme.amberWarning, size: 20),
                SizedBox(width: 6),
                Text('Needs Your Executive Attention', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
              ],
            ),
            const SizedBox(height: 10),
            ...pendingApprovals.map((appr) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(color: OSTheme.purpleAccent.withOpacity(0.1), shape: BoxShape.circle),
                  child: const Icon(Icons.rate_review, color: OSTheme.purpleAccent, size: 20),
                ),
                title: Text(appr.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                subtitle: Text('Requester: ${appr.requester} • Amount: ₹${appr.amount.toStringAsFixed(0)}', style: const TextStyle(fontSize: 11)),
                trailing: const Icon(Icons.arrow_forward_ios, size: 14),
                onTap: () => ApprovalSheet.show(context, appr),
              ),
            )),
            const SizedBox(height: 16),
          ],

          // Quick Action Bar
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: OSTheme.blueAccent,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                  icon: const Icon(Icons.add_task, size: 18),
                  label: const Text('Assign Task', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  onPressed: () => UniversalTaskSheet.show(context),
                ),
              ),
            ],
          ),

          const SizedBox(height: 24),

          // Filing Operations Pipeline
          const Text('Live Operations Pipeline', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.applications.map((app) => Card(
            margin: const EdgeInsets.only(bottom: 10),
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
                  const SizedBox(height: 6),
                  Text(app.customerName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  Text(app.serviceName, style: const TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
                  const SizedBox(height: 10),
                  LinearProgressIndicator(
                    value: app.stageProgressPercent / 100,
                    backgroundColor: OSTheme.slateBorder,
                    color: OSTheme.blueAccent,
                    minHeight: 6,
                    borderRadius: BorderRadius.circular(4),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Stage: ${app.currentStageName}', style: const TextStyle(fontSize: 11, color: OSTheme.textSecondary)),
                      Text('${app.stageProgressPercent}%', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ],
                  ),
                ],
              ),
            ),
          )),
        ],
      ),
    );
  }

  Widget _buildMiniKpi(String value, String label) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white)),
        Text(label, style: const TextStyle(fontSize: 10, color: Colors.white60)),
      ],
    );
  }
}
