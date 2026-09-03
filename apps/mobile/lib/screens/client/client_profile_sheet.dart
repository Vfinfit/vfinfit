import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../data/supabase_client.dart';
import '../../state/auth_provider.dart';

class ClientProfileSheet extends StatefulWidget {
  const ClientProfileSheet({super.key});

  @override
  State<ClientProfileSheet> createState() => _ClientProfileSheetState();
}

class _ClientProfileSheetState extends State<ClientProfileSheet> {
  bool _changingPass = false;
  final _newPassCtrl = TextEditingController();

  @override
  void dispose() {
    _newPassCtrl.dispose();
    super.dispose();
  }

  Future<void> _updatePassword() async {
    final pass = _newPassCtrl.text.trim();
    if (pass.length < 6) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Password must be at least 6 characters long.'), backgroundColor: Color(0xFFEF4444)),
      );
      return;
    }
    try {
      await supabase.auth.updateUser(UserAttributes(password: pass));
      if (mounted) {
        setState(() => _changingPass = false);
        _newPassCtrl.clear();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Password updated successfully!'), backgroundColor: Color(0xFF00B774)),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update password: $e'), backgroundColor: const Color(0xFFEF4444)),
        );
      }
    }
  }

  Future<void> _handleSignOut() async {
    final auth = context.read<AuthProvider>();
    Navigator.of(context).pop();
    await auth.signOut();
    // GoRouter will automatically redirect to /login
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
                decoration: BoxDecoration(
                  color: const Color(0xFFCBD5E1),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 18),

            // Profile info header
            Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: const Color(0xFF1E3A8A),
                  child: Text(
                    (user?.name.isNotEmpty == true)
                        ? user!.name.substring(0, 1).toUpperCase()
                        : 'C',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user?.name ?? 'Valued Client',
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: navy),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        user?.email ?? 'client@finfit.io',
                        style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                      ),
                      const SizedBox(height: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFECFDF5),
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(color: const Color(0xFFA7F3D0)),
                        ),
                        child: const Text(
                          'Verified Client Account',
                          style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w700, color: Color(0xFF047857)),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            const Divider(color: Color(0xFFE2E8F0)),
            const SizedBox(height: 10),

            if (_changingPass) ...[
              const Text('Set New Password', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: navy)),
              const SizedBox(height: 6),
              TextField(
                controller: _newPassCtrl,
                obscureText: true,
                decoration: InputDecoration(
                  hintText: 'Enter new password (min 6 chars)',
                  filled: true,
                  fillColor: const Color(0xFFF8FAFC),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFC9D0DA))),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton(
                    onPressed: () => setState(() => _changingPass = false),
                    child: const Text('Cancel', style: TextStyle(fontSize: 12)),
                  ),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: navy, foregroundColor: Colors.white),
                    onPressed: _updatePassword,
                    child: const Text('Update Password', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
              const SizedBox(height: 14),
            ] else ...[
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.lock_reset, color: Color(0xFF475569)),
                title: const Text('Change Account Password', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: navy)),
                trailing: const Icon(Icons.chevron_right, size: 18, color: Color(0xFF8A94A3)),
                onTap: () => setState(() => _changingPass = true),
              ),
            ],

            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.support_agent, color: Color(0xFF475569)),
              title: const Text('Direct Help & Support Desk', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: navy)),
              subtitle: const Text('9155790632 · finfitmr@gmail.com', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
              trailing: const Icon(Icons.chevron_right, size: 18, color: Color(0xFF8A94A3)),
              onTap: () {},
            ),

            const SizedBox(height: 20),

            // Sign out button
            SizedBox(
              height: 46,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFFFEE2E2),
                  foregroundColor: const Color(0xFFDC2626),
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
                onPressed: _handleSignOut,
                icon: const Icon(Icons.logout, size: 16),
                label: const Text('Sign Out from Client Portal', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
              ),
            ),
            const SizedBox(height: 10),
          ],
        ),
      ),
    );
  }
}
