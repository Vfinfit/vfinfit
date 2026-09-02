import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';

class ActivityStreamSheet extends StatelessWidget {
  const ActivityStreamSheet({super.key});

  static void show(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => const ActivityStreamSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return SizedBox(
      height: MediaQuery.of(context).size.height * 0.75,
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Company Activity Stream', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17, color: OSTheme.navyPrimary)),
                    Text('Chronological event bus ledger', style: TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
                  ],
                ),
                IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () => Navigator.pop(context),
                ),
              ],
            ),
            const Divider(height: 20),
            Expanded(
              child: ListView.separated(
                itemCount: os.activityLogs.length,
                separatorBuilder: (_, __) => const Divider(height: 1),
                itemBuilder: (_, idx) {
                  final log = os.activityLogs[idx];
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(6),
                          decoration: BoxDecoration(
                            color: OSTheme.blueAccent.withOpacity(0.1),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.bolt, size: 16, color: OSTheme.blueAccent),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text('${log.actor} (${log.actorRole})', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                                  Text(log.timestamp, style: const TextStyle(fontSize: 10, color: OSTheme.textSecondary)),
                                ],
                              ),
                              const SizedBox(height: 2),
                              Text(log.details, style: const TextStyle(fontSize: 12, color: OSTheme.textPrimary)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
