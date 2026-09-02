import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import '../widgets/universal_task_sheet.dart';

class CTOWorkspaceView extends StatelessWidget {
  const CTOWorkspaceView({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // CTO Header Banner
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0F172A), Color(0xFF1E1B4B)],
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
                    color: Colors.indigo.withOpacity(0.3),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text('CTO Technology & Engineering Command', style: TextStyle(color: Colors.indigoAccent, fontSize: 10, fontWeight: FontWeight.bold)),
                ),
                const SizedBox(height: 12),
                const Text('Infrastructure & Development', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white)),
                const SizedBox(height: 16),
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _MiniStat('Supabase Pool', '42 ms (Healthy)'),
                    _MiniStat('Deploy Status', 'LIVE (Vercel)'),
                    _MiniStat('CI Workflows', '100% Passing'),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // Engineering Projects
          const Text('Active Technical Projects', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.projects.map((p) => Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(p.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: OSTheme.emeraldGreen.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(p.status, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(p.description, style: const TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
                  const SizedBox(height: 10),
                  LinearProgressIndicator(
                    value: p.progress / 100,
                    backgroundColor: OSTheme.slateBorder,
                    color: Colors.indigo,
                    minHeight: 6,
                    borderRadius: BorderRadius.circular(4),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Env: ${p.environment}', style: const TextStyle(fontSize: 11, color: OSTheme.textSecondary)),
                      Text('${p.progress}% Complete', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.indigo)),
                    ],
                  ),
                ],
              ),
            ),
          )),

          const SizedBox(height: 20),

          // Defects & Bug Triage
          const Text('Defect Backlog & Bug Triage', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary)),
          const SizedBox(height: 10),
          ...os.bugs.map((b) => Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: OSTheme.roseDanger.withOpacity(0.1), shape: BoxShape.circle),
                child: const Icon(Icons.bug_report, color: OSTheme.roseDanger, size: 20),
              ),
              title: Text(b.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              subtitle: Text('Severity: ${b.severity} • Assigned: ${b.assignedTo}', style: const TextStyle(fontSize: 11)),
              trailing: IconButton(
                icon: const Icon(Icons.open_in_new, size: 16),
                onPressed: () async {
                  final uri = Uri.parse(b.githubIssueUrl);
                  if (await canLaunchUrl(uri)) launchUrl(uri);
                },
              ),
            ),
          )),

          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
              icon: const Icon(Icons.add),
              label: const Text('Log Defect / Create Tech Task'),
              onPressed: () => UniversalTaskSheet.show(context),
            ),
          ),
        ],
      ),
    );
  }
}

class _MiniStat extends StatelessWidget {
  final String label;
  final String value;
  const _MiniStat(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(value, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12)),
        Text(label, style: const TextStyle(color: Colors.white60, fontSize: 10)),
      ],
    );
  }
}
