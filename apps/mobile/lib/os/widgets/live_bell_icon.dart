import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import 'notification_center_modal.dart';

class LiveBellIcon extends StatelessWidget {
  final Color iconColor;
  const LiveBellIcon({super.key, this.iconColor = Colors.white});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    final unread = os.unreadNotificationCount;

    return IconButton(
      tooltip: 'Notifications ($unread unread)',
      icon: Stack(
        clipBehavior: Clip.none,
        children: [
          Icon(Icons.notifications_outlined, color: iconColor, size: 22),
          if (unread > 0)
            Positioned(
              right: -4,
              top: -4,
              child: Container(
                padding: const EdgeInsets.all(3),
                decoration: const BoxDecoration(
                  color: OSTheme.roseDanger,
                  shape: BoxShape.circle,
                ),
                constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
                alignment: Alignment.center,
                child: Text(
                  unread > 99 ? '99+' : '$unread',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 9,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ),
        ],
      ),
      onPressed: () => NotificationCenterModal.show(context),
    );
  }
}
