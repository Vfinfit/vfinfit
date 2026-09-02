import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../models/models.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';
import '../../widgets/approval_sheet.dart';

class CEOAlertsScreen extends StatelessWidget {
  const CEOAlertsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();

    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Alerts & Approvals', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          automaticallyImplyLeading: false,
          actions: [
            IconButton(icon: const Icon(Icons.search, color: Colors.white), onPressed: () {}),
            IconButton(icon: const Icon(Icons.filter_list, color: Colors.white), onPressed: () {}),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(38),
            child: Container(
              color: Colors.white,
              child: const TabBar(
                isScrollable: false,
                labelColor: OSTheme.navyPrimary,
                unselectedLabelColor: Colors.grey,
                indicatorColor: OSTheme.navyPrimary,
                labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                unselectedLabelStyle: TextStyle(fontSize: 12),
                tabs: [
                  Tab(text: 'Notifications'),
                  Tab(text: 'Approvals'),
                  Tab(text: 'Activity'),
                  Tab(text: 'System'),
                ],
              ),
            ),
          ),
        ),
        body: TabBarView(
          children: [
            _buildNotifications(os),
            _buildApprovals(context, os),
            _buildActivity(os),
            _buildSystem(),
          ],
        ),
      ),
    );
  }

  Widget _buildNotifications(OSProvider os) {
    if (os.notifications.isEmpty) {
      return const Center(child: Text('No notifications', style: TextStyle(color: Colors.grey)));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: os.notifications.length,
      itemBuilder: (_, i) {
        final n = os.notifications[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: ListTile(
            leading: CircleAvatar(
              radius: 18,
              backgroundColor: n.isRead ? Colors.grey.withValues(alpha: 0.1) : OSTheme.blueAccent.withValues(alpha: 0.1),
              child: Icon(
                n.isRead ? Icons.notifications_none : Icons.notifications_active,
                color: n.isRead ? Colors.grey : OSTheme.blueAccent,
                size: 18,
              ),
            ),
            title: Text(n.title, style: TextStyle(fontWeight: n.isRead ? FontWeight.normal : FontWeight.bold, fontSize: 13)),
            subtitle: Text(n.message, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
            trailing: Text(n.timestamp, style: TextStyle(fontSize: 10, color: Colors.grey[400])),
          ),
        );
      },
    );
  }

  Widget _buildApprovals(BuildContext context, OSProvider os) {
    final pending = os.approvals.where((a) => a.status == 'PENDING').toList();
    final approved = os.approvals.where((a) => a.status == 'APPROVED').toList();
    final rejected = os.approvals.where((a) => a.status == 'REJECTED').toList();

    return DefaultTabController(
      length: 3,
      child: Column(
        children: [
          Container(
            color: OSTheme.slateBg,
            child: const TabBar(
              labelColor: OSTheme.navyPrimary,
              unselectedLabelColor: Colors.grey,
              indicatorColor: OSTheme.navyPrimary,
              labelStyle: TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
              tabs: [Tab(text: 'Pending (3)'), Tab(text: 'Approved'), Tab(text: 'Rejected')],
            ),
          ),
          Expanded(
            child: TabBarView(
              children: [
                _approvalList(context, pending, os),
                _approvalList(context, approved, os),
                _approvalList(context, rejected, os),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _approvalList(BuildContext context, List<ApprovalItem> items, OSProvider os) {
    if (items.isEmpty) return const Center(child: Text('No items', style: TextStyle(color: Colors.grey)));
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: items.length,
      itemBuilder: (_, i) {
        final a = items[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(child: Text(a.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14))),
                    Text('₹${a.amount.toStringAsFixed(0)}', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15, color: OSTheme.navyPrimary)),
                  ],
                ),
                const SizedBox(height: 4),
                Text('Requested by ${a.requester}', style: TextStyle(fontSize: 12, color: Colors.grey[500])),
                Text('May 20, 2025', style: TextStyle(fontSize: 11, color: Colors.grey[400])),
                if (a.status == 'PENDING') ...[
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            side: const BorderSide(color: OSTheme.blueAccent),
                          ),
                          onPressed: () => ApprovalSheet.show(context, a),
                          child: const Text('Review', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            side: const BorderSide(color: OSTheme.roseDanger),
                            foregroundColor: OSTheme.roseDanger,
                          ),
                          onPressed: () {
                            os.dispatchEvent('approval.decided', {'approvalId': a.id, 'decision': 'REJECTED'});
                          },
                          child: const Text('Reject', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildActivity(OSProvider os) {
    return DefaultTabController(
      length: 4,
      child: Column(
        children: [
          Container(
            color: OSTheme.slateBg,
            child: const TabBar(
              labelColor: OSTheme.navyPrimary,
              unselectedLabelColor: Colors.grey,
              indicatorColor: OSTheme.navyPrimary,
              labelStyle: TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
              tabs: [Tab(text: 'All'), Tab(text: 'Tasks'), Tab(text: 'Applications'), Tab(text: 'Payments')],
            ),
          ),
          Expanded(
            child: TabBarView(
              children: List.generate(4, (_) => _activityList(os)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _activityList(OSProvider os) {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: os.activityLogs.length.clamp(0, 20),
      itemBuilder: (_, i) {
        final log = os.activityLogs[i];
        final color = log.action.contains('payment') ? OSTheme.emeraldGreen
            : (log.action.contains('task') ? OSTheme.blueAccent
            : (log.action.contains('approval') ? OSTheme.purpleAccent : OSTheme.navyPrimary));
        return Container(
          margin: const EdgeInsets.only(bottom: 8),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Column(
                children: [
                  Container(
                    width: 10, height: 10,
                    decoration: BoxDecoration(color: color, shape: BoxShape.circle),
                  ),
                  Container(width: 1, height: 40, color: OSTheme.slateBorder),
                ],
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(log.details, style: const TextStyle(fontSize: 12)),
                    Text(log.timestamp, style: TextStyle(fontSize: 10, color: Colors.grey[400])),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildSystem() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _sysAlert('System update completed', 'VFinFit v2.4.0 deployed', '2h ago', OSTheme.emeraldGreen),
        _sysAlert('Database backup success', 'Daily automated backup', '6h ago', OSTheme.emeraldGreen),
        _sysAlert('High API response time', 'API Gateway latency spike', '1d ago', OSTheme.amberWarning),
        _sysAlert('SSL certificate renewal', 'Auto-renewed for vfinfit.com', '2d ago', OSTheme.blueAccent),
      ],
    );
  }

  Widget _sysAlert(String title, String subtitle, String time, Color color) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ListTile(
        leading: CircleAvatar(
          radius: 18,
          backgroundColor: color.withValues(alpha: 0.1),
          child: Icon(Icons.info_outline, color: color, size: 18),
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        subtitle: Text(subtitle, style: TextStyle(fontSize: 11, color: Colors.grey[500])),
        trailing: Text(time, style: TextStyle(fontSize: 10, color: Colors.grey[400])),
      ),
    );
  }
}
