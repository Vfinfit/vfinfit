import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';

class ApprovalSheet extends StatelessWidget {
  final ApprovalItem approval;

  const ApprovalSheet({super.key, required this.approval});

  static void show(BuildContext context, ApprovalItem approval) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => ApprovalSheet(approval: approval),
    );
  }

  @override
  Widget build(BuildContext context) {
    final os = context.read<OSProvider>();

    return Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: OSTheme.purpleAccent.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: OSTheme.purpleAccent.withOpacity(0.3)),
                ),
                child: Text(
                  approval.type,
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: OSTheme.purpleAccent),
                ),
              ),
              IconButton(
                icon: const Icon(Icons.close),
                onPressed: () => Navigator.pop(context),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            approval.title,
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary),
          ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: OSTheme.slateBg,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: OSTheme.slateBorder),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Requester: ${approval.requester} (${approval.requesterRole})', style: const TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
                    if (approval.amount > 0)
                      Text(
                        '₹${approval.amount.toStringAsFixed(0)}',
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary),
                      ),
                  ],
                ),
                const SizedBox(height: 6),
                Text('Reason: ${approval.reason}', style: const TextStyle(fontSize: 13, color: OSTheme.textPrimary)),
              ],
            ),
          ),
          const SizedBox(height: 20),
          if (approval.status == 'PENDING') ...[
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: OSTheme.roseDanger,
                      side: const BorderSide(color: OSTheme.roseDanger),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                    ),
                    onPressed: () {
                      os.dispatchEvent('approval.decided', {
                        'approvalId': approval.id,
                        'decision': 'REJECTED',
                      });
                      Navigator.pop(context);
                    },
                    child: const Text('Reject', style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: OSTheme.emeraldGreen,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                    ),
                    onPressed: () {
                      os.dispatchEvent('approval.decided', {
                        'approvalId': approval.id,
                        'decision': 'APPROVED',
                      });
                      Navigator.pop(context);
                    },
                    child: const Text('Approve & Execute', style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ),
              ],
            ),
          ] else ...[
            Center(
              child: Text(
                'Status: ${approval.status} by ${approval.approvedBy ?? "Executive"}',
                style: const TextStyle(fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
