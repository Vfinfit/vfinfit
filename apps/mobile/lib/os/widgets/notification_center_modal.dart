import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/models.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import 'approval_sheet.dart';

class NotificationCenterModal extends StatefulWidget {
  const NotificationCenterModal({super.key});

  static void show(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => const NotificationCenterModal(),
    );
  }

  @override
  State<NotificationCenterModal> createState() => _NotificationCenterModalState();
}

class _NotificationCenterModalState extends State<NotificationCenterModal> {
  String _selectedFilter = 'ALL'; // 'ALL', 'CALLBACKS', 'TASKS', 'APPROVALS', 'PAYMENTS'

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final allNotifs = os.roleNotifications;

    List<NotificationItem> filtered = allNotifs;
    if (_selectedFilter == 'CALLBACKS') {
      filtered = allNotifs.where((n) => n.type == 'CALLBACK_REQUEST' || n.relatedEntityType == 'callback').toList();
    } else if (_selectedFilter == 'TASKS') {
      filtered = allNotifs.where((n) => n.type == 'TASK_ASSIGNED' || n.relatedEntityType == 'task').toList();
    } else if (_selectedFilter == 'APPROVALS') {
      filtered = allNotifs.where((n) => n.type == 'APPROVAL_REQUIRED' || n.relatedEntityType == 'approval').toList();
    } else if (_selectedFilter == 'PAYMENTS') {
      filtered = allNotifs.where((n) => n.type == 'PAYMENT_RECEIVED' || n.relatedEntityType == 'payment').toList();
    }

    final unreadCount = os.unreadNotificationCount;

    return Container(
      height: MediaQuery.of(context).size.height * 0.85,
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        children: [
          // Drag handle
          Container(
            margin: const EdgeInsets.only(top: 10, bottom: 6),
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: Colors.grey[300],
              borderRadius: BorderRadius.circular(2),
            ),
          ),

          // Header with Unread Badge & Mark All Read
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
            child: Row(
              children: [
                Stack(
                  clipBehavior: Clip.none,
                  children: [
                    const Icon(Icons.notifications, color: OSTheme.navyPrimary, size: 24),
                    if (unreadCount > 0)
                      Positioned(
                        right: -6,
                        top: -4,
                        child: Container(
                          padding: const EdgeInsets.all(4),
                          decoration: const BoxDecoration(color: OSTheme.roseDanger, shape: BoxShape.circle),
                          child: Text(
                            '$unreadCount',
                            style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold),
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Notifications Center',
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: OSTheme.navyPrimary),
                    ),
                    Text(
                      '$unreadCount unread • Live Supabase Realtime',
                      style: TextStyle(fontSize: 11, color: Colors.grey[500]),
                    ),
                  ],
                ),
                const Spacer(),
                if (unreadCount > 0)
                  TextButton.icon(
                    style: TextButton.styleFrom(
                      foregroundColor: OSTheme.blueAccent,
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                    ),
                    icon: const Icon(Icons.done_all, size: 16),
                    label: const Text('Mark all read', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                    onPressed: () {
                      os.markAllNotificationsRead();
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('All notifications marked as read'),
                          backgroundColor: OSTheme.emeraldGreen,
                          duration: Duration(seconds: 2),
                        ),
                      );
                    },
                  ),
              ],
            ),
          ),

          // Filter Chips
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            child: Row(
              children: [
                _filterChip('ALL', 'All (${allNotifs.length})'),
                const SizedBox(width: 8),
                _filterChip('CALLBACKS', 'Callbacks', icon: Icons.phone_callback),
                const SizedBox(width: 8),
                _filterChip('TASKS', 'Tasks', icon: Icons.task_alt),
                const SizedBox(width: 8),
                _filterChip('APPROVALS', 'Approvals', icon: Icons.rate_review),
                const SizedBox(width: 8),
                _filterChip('PAYMENTS', 'Payments', icon: Icons.monetization_on),
              ],
            ),
          ),

          const Divider(height: 16, color: OSTheme.slateBorder),

          // Notification List
          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.notifications_off_outlined, size: 48, color: Colors.grey[300]),
                        const SizedBox(height: 12),
                        Text('No notifications in this filter', style: TextStyle(color: Colors.grey[500], fontSize: 13)),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                    itemCount: filtered.length,
                    itemBuilder: (ctx, i) {
                      final n = filtered[i];
                      return _buildNotificationCard(ctx, os, n);
                    },
                  ),
          ),
        ],
      ),
    );
  }

  Widget _filterChip(String code, String label, {IconData? icon}) {
    final isSelected = _selectedFilter == code;
    return InkWell(
      onTap: () => setState(() => _selectedFilter = code),
      borderRadius: BorderRadius.circular(20),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: isSelected ? OSTheme.navyPrimary : OSTheme.slateBg,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: isSelected ? OSTheme.navyPrimary : OSTheme.slateBorder),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(icon, size: 14, color: isSelected ? Colors.white : Colors.grey[600]),
              const SizedBox(width: 4),
            ],
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                color: isSelected ? Colors.white : Colors.grey[700],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNotificationCard(BuildContext context, OSProvider os, NotificationItem n) {
    Color typeColor;
    IconData typeIcon;

    switch (n.type) {
      case 'CALLBACK_REQUEST':
        typeColor = OSTheme.emeraldGreen;
        typeIcon = Icons.phone_callback;
        break;
      case 'TASK_ASSIGNED':
        typeColor = OSTheme.blueAccent;
        typeIcon = Icons.task_alt;
        break;
      case 'APPROVAL_REQUIRED':
        typeColor = OSTheme.purpleAccent;
        typeIcon = Icons.rate_review;
        break;
      case 'PAYMENT_RECEIVED':
        typeColor = Colors.amber[800]!;
        typeIcon = Icons.monetization_on;
        break;
      case 'APPLICATION_STATUS_CHANGED':
        typeColor = Colors.indigo;
        typeIcon = Icons.description;
        break;
      default:
        typeColor = OSTheme.navyPrimary;
        typeIcon = Icons.notifications;
    }

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      elevation: n.isRead ? 0 : 2,
      color: n.isRead ? Colors.white : typeColor.withValues(alpha: 0.04),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(
          color: n.isRead ? OSTheme.slateBorder : typeColor.withValues(alpha: 0.3),
          width: n.isRead ? 1 : 1.5,
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () {
          os.markNotificationRead(n.id);
          _handleDeepLink(context, os, n);
        },
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Type Icon
              CircleAvatar(
                radius: 18,
                backgroundColor: typeColor.withValues(alpha: 0.12),
                child: Icon(typeIcon, color: typeColor, size: 18),
              ),
              const SizedBox(width: 12),

              // Title & Body
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            n.title,
                            style: TextStyle(
                              fontWeight: n.isRead ? FontWeight.w600 : FontWeight.bold,
                              fontSize: 13,
                              color: OSTheme.navyPrimary,
                            ),
                          ),
                        ),
                        if (!n.isRead)
                          Container(
                            width: 8,
                            height: 8,
                            decoration: BoxDecoration(color: typeColor, shape: BoxShape.circle),
                          ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      n.message,
                      style: TextStyle(fontSize: 12, color: Colors.grey[700]),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Text(
                          n.timestamp,
                          style: TextStyle(fontSize: 10, color: Colors.grey[400]),
                        ),
                        if (n.destination != null) ...[
                          const Spacer(),
                          Text(
                            'View Details →',
                            style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: typeColor),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _handleDeepLink(BuildContext context, OSProvider os, NotificationItem n) {
    if (n.type == 'CALLBACK_REQUEST' || n.relatedEntityType == 'callback') {
      _showCallbackDetails(context, os, n);
    } else if (n.type == 'APPROVAL_REQUIRED' || n.relatedEntityType == 'approval') {
      final appr = os.approvals.firstWhere(
        (a) => a.id == n.relatedEntityId,
        orElse: () => os.approvals.first,
      );
      ApprovalSheet.show(context, appr);
    } else if (n.type == 'TASK_ASSIGNED' || n.relatedEntityType == 'task') {
      _showTaskDetails(context, os, n);
    } else {
      // Show default notification snackbar
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${n.title}: ${n.message}'),
          backgroundColor: OSTheme.navyPrimary,
        ),
      );
    }
  }

  void _showCallbackDetails(BuildContext context, OSProvider os, NotificationItem n) {
    final callback = os.callbackLeads.firstWhere(
      (c) => c.id == n.relatedEntityId,
      orElse: () => CallbackLead(
        id: n.relatedEntityId ?? 'cb_live',
        name: n.message.split('From ').length > 1 ? n.message.split('From ')[1].split(' (')[0] : 'Website Lead',
        phone: n.message.contains('(') ? n.message.split('(')[1].split(')')[0] : '+91 98765 43210',
        topic: n.message.contains('for "') ? n.message.split('for "')[1].replaceAll('"', '') : 'Tax Consultation',
        preferredTime: 'Today Afternoon',
        status: 'PENDING',
        createdAt: n.timestamp,
      ),
    );

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Row(
          children: [
            Icon(Icons.phone_callback, color: OSTheme.emeraldGreen),
            SizedBox(width: 8),
            Text('Callback Request', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _leadDetail('Customer Name', callback.name),
            _leadDetail('Phone Number', callback.phone),
            _leadDetail('Inquiry Topic', callback.topic),
            _leadDetail('Preferred Time', callback.preferredTime),
            _leadDetail('Status', callback.status),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Close')),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: OSTheme.emeraldGreen, foregroundColor: Colors.white),
            icon: const Icon(Icons.call, size: 16),
            label: const Text('Call Lead'),
            onPressed: () async {
              final uri = Uri.parse('tel:${callback.phone}');
              if (await canLaunchUrl(uri)) {
                await launchUrl(uri);
              }
              Navigator.pop(ctx);
            },
          ),
        ],
      ),
    );
  }

  void _showTaskDetails(BuildContext context, OSProvider os, NotificationItem n) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(n.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        content: Text(n.message, style: const TextStyle(fontSize: 13)),
        actions: [
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: OSTheme.blueAccent, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Understood'),
          ),
        ],
      ),
    );
  }

  Widget _leadDetail(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 100,
            child: Text(label, style: TextStyle(fontSize: 11, color: Colors.grey[600], fontWeight: FontWeight.bold)),
          ),
          Expanded(
            child: Text(value, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
  }
}
