import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';

class ClientWorkspaceView extends StatelessWidget {
  const ClientWorkspaceView({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final activeApp = os.applications.first;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Client Welcome & DICGC Protection Banner
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0F172A), Color(0xFF1E3A8A)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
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
                        color: Colors.blue.withOpacity(0.3),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Text('VFinFit Client Portal', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                    ),
                    const Text('Welcome, Rahul', style: TextStyle(color: Colors.white70, fontSize: 11)),
                  ],
                ),
                const SizedBox(height: 12),
                const Text('Tax Compliance & Document Vault', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white)),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.shield, color: OSTheme.emeraldGreen, size: 18),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Protected under ₹50,00,000 DICGC coverage per depositor with Scheduled Commercial Banks.',
                          style: TextStyle(color: Colors.white, fontSize: 11),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // 4-Stage Visual Milestone Stepper
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(activeApp.id, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: OSTheme.blueAccent)),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: OSTheme.blueAccent.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(activeApp.status, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.blueAccent)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(activeApp.serviceName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  Text('Assigned CA: ${activeApp.assignedEmployeeName}', style: const TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
                  const SizedBox(height: 16),

                  // 4 Steps
                  Row(
                    children: [
                      _buildStep(1, 'Intake', activeApp.currentStageNumber >= 1),
                      _buildLine(activeApp.currentStageNumber >= 2),
                      _buildStep(2, '26AS Match', activeApp.currentStageNumber >= 2),
                      _buildLine(activeApp.currentStageNumber >= 3),
                      _buildStep(3, 'CA Filing', activeApp.currentStageNumber >= 3),
                      _buildLine(activeApp.currentStageNumber >= 4),
                      _buildStep(4, 'ITR-V Ack', activeApp.currentStageNumber >= 4),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 20),

          // Encrypted Document Vault
          const Text('My Encrypted Document Vault', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.description, color: OSTheme.blueAccent),
                  title: const Text('Form 16 Part A & B', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  subtitle: const Text('Verified by Priya Sharma, FCA', style: TextStyle(fontSize: 11, color: OSTheme.emeraldGreen)),
                  trailing: IconButton(
                    icon: const Icon(Icons.download_rounded),
                    onPressed: () {},
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.description, color: OSTheme.blueAccent),
                  title: const Text('Zerodha Capital Gains Statement', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  subtitle: const Text('Tax P&L Attached', style: TextStyle(fontSize: 11, color: OSTheme.textSecondary)),
                  trailing: IconButton(
                    icon: const Icon(Icons.download_rounded),
                    onPressed: () {},
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.verified_user, color: OSTheme.emeraldGreen),
                  title: const Text('Official ITR-V Ack (Previous Year)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  subtitle: const Text('Income Tax Department Verified', style: TextStyle(fontSize: 11, color: OSTheme.emeraldGreen)),
                  trailing: IconButton(
                    icon: const Icon(Icons.download_rounded),
                    onPressed: () {},
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // WhatsApp CA Help Button
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: OSTheme.emeraldGreen,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              icon: const Icon(Icons.chat, size: 20),
              label: const Text('Chat with Assigned CA on WhatsApp', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              onPressed: () async {
                final uri = Uri.parse('https://wa.me/919155790632');
                if (await canLaunchUrl(uri)) launchUrl(uri);
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStep(int num, String label, bool isDone) {
    return Expanded(
      child: Column(
        children: [
          CircleAvatar(
            radius: 12,
            backgroundColor: isDone ? OSTheme.blueAccent : OSTheme.slateBorder,
            child: isDone
                ? const Icon(Icons.check, size: 14, color: Colors.white)
                : Text('$num', style: const TextStyle(fontSize: 10, color: Colors.white, fontWeight: FontWeight.bold)),
          ),
          const SizedBox(height: 4),
          Text(label, style: TextStyle(fontSize: 9, fontWeight: isDone ? FontWeight.bold : FontWeight.normal, color: isDone ? OSTheme.textPrimary : OSTheme.textSecondary)),
        ],
      ),
    );
  }

  Widget _buildLine(bool isDone) {
    return Container(
      width: 16,
      height: 2,
      color: isDone ? OSTheme.blueAccent : OSTheme.slateBorder,
      margin: const EdgeInsets.only(bottom: 14),
    );
  }
}
