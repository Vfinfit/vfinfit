import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/auth_provider.dart';

class KioskProfileSheet extends StatelessWidget {
  const KioskProfileSheet({super.key});

  Future<void> _handleSignOut(BuildContext context) async {
    Navigator.of(context).pop();
    final auth = context.read<AuthProvider>();
    await auth.signOut();
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    final user = context.watch<AuthProvider>().profile;

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
      child: SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(color: const Color(0xFFCBD5E1), borderRadius: BorderRadius.circular(2)),
              ),
            ),
            const SizedBox(height: 18),

            Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: const Color(0xFF064E3B),
                  child: Text(
                    (user?.name.isNotEmpty == true) ? user!.name.substring(0, 1).toUpperCase() : 'K',
                    style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(user?.name ?? 'Counter Operator', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: navy)),
                      const SizedBox(height: 2),
                      Text(user?.email ?? 'kiosk@finfit.io', style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                      const SizedBox(height: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFECFDF5),
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(color: const Color(0xFFA7F3D0)),
                        ),
                        child: Text(
                          user?.isKioskOrEmployee == true ? 'KIOSK COUNTER OPERATOR' : 'STAFF WORKSTATION',
                          style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w700, color: Color(0xFF047857)),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: const Column(
                children: [
                  Row(
                    children: [
                      Icon(Icons.storefront, size: 14, color: Color(0xFF047857)),
                      SizedBox(width: 6),
                      Text('Terminal ID: KSK-CHD-01', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: navy)),
                    ],
                  ),
                  SizedBox(height: 4),
                  Row(
                    children: [
                      Icon(Icons.location_on_outlined, size: 14, color: Color(0xFF64748B)),
                      SizedBox(width: 6),
                      Text('Patna Maurya Lok Hub Counter', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            const Divider(color: Color(0xFFE2E8F0)),
            const SizedBox(height: 10),

            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.support_agent, color: Color(0xFF475569)),
              title: const Text('HQ Support Line', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: navy)),
              subtitle: const Text('+91 9155790532 · finfitmr@gmail.com', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
            ),
            const SizedBox(height: 20),

            SizedBox(
              height: 46,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFFFEE2E2),
                  foregroundColor: const Color(0xFFDC2626),
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
                onPressed: () => _handleSignOut(context),
                icon: const Icon(Icons.logout, size: 16),
                label: const Text('Sign Out from Kiosk Panel', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
              ),
            ),
            const SizedBox(height: 10),
          ],
        ),
      ),
    );
  }
}
