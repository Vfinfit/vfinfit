import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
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
        const SnackBar(
          content: Text('Password must be at least 6 characters long.'),
          backgroundColor: Color(0xFFEF4444),
        ),
      );
      return;
    }
    try {
      await supabase.auth.updateUser(UserAttributes(password: pass));
      if (mounted) {
        setState(() => _changingPass = false);
        _newPassCtrl.clear();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Password updated successfully!'),
            backgroundColor: Color(0xFF059669),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Could not update password: $e'),
            backgroundColor: const Color(0xFFEF4444),
          ),
        );
      }
    }
  }

  Future<void> _openWhatsAppSupport() async {
    final text = Uri.encodeComponent(
      'Hello Vfinfit Support Team, I am reaching out from my Client Portal app for assistance.',
    );
    final url = Uri.parse('https://wa.me/919155790632?text=$text');
    if (await canLaunchUrl(url)) {
      await launchUrl(url, mode: LaunchMode.externalApplication);
    }
  }

  Future<void> _handleSignOut() async {
    final auth = context.read<AuthProvider>();
    Navigator.of(context).pop();
    await auth.signOut();
  }

  @override
  Widget build(BuildContext context) {
    const primaryBlue = Color(0xFF1D24AB);
    const darkNavy = Color(0xFF0F172A);
    const slateBg = Color(0xFFF8FAFC);
    final user = context.watch<AuthProvider>().profile;

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      child: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // iOS Grab Handle
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 18),

              // Profile Inset Header Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: slateBg,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 28,
                      backgroundColor: primaryBlue,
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
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: darkNavy,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            user?.email ?? 'client@vfinfit.com',
                            style: const TextStyle(
                              fontSize: 12,
                              color: Color(0xFF64748B),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(
                              color: const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(color: const Color(0xFFA7F3D0)),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.verified, color: Color(0xFF059669), size: 12),
                                SizedBox(width: 4),
                                Text(
                                  'Verified Client Account',
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700,
                                    color: Color(0xFF059669),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Group 1: Security & Password
              _buildSectionTitle('SECURITY & ACCESS'),
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    if (_changingPass)
                      Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Set New Password',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: darkNavy,
                              ),
                            ),
                            const SizedBox(height: 8),
                            TextField(
                              controller: _newPassCtrl,
                              obscureText: true,
                              decoration: InputDecoration(
                                hintText: 'Enter new password (min 6 chars)',
                                filled: true,
                                fillColor: slateBg,
                                contentPadding:
                                    const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(8),
                                  borderSide: const BorderSide(color: Color(0xFFCBD5E1)),
                                ),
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
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: primaryBlue,
                                    foregroundColor: Colors.white,
                                  ),
                                  onPressed: _updatePassword,
                                  child: const Text(
                                    'Update Password',
                                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      )
                    else
                      _buildSettingsTile(
                        icon: Icons.lock_outline_rounded,
                        title: 'Change Password',
                        subtitle: 'Update your account security credential',
                        onTap: () => setState(() => _changingPass = true),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Group 2: Support & Direct CA Help
              _buildSectionTitle('SUPPORT & ASSISTANCE'),
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    _buildSettingsTile(
                      icon: Icons.chat_bubble_outline_rounded,
                      iconColor: const Color(0xFF059669),
                      title: 'WhatsApp Chartered Accountant Desk',
                      subtitle: '+91 9155790632 · Instant Response',
                      onTap: _openWhatsAppSupport,
                    ),
                    const Divider(height: 1, indent: 48, color: Color(0xFFF1F5F9)),
                    _buildSettingsTile(
                      icon: Icons.email_outlined,
                      title: 'Email Compliance Desk',
                      subtitle: 'finfitmr@gmail.com',
                      onTap: () {},
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Group 3: Corporate Registration Badges
              _buildSectionTitle('CORPORATE CREDENTIALS'),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: slateBg,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: const Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('CIN', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                        Text('U69202BR2025OPC073702',
                            style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: darkNavy, fontFamily: 'monospace')),
                      ],
                    ),
                    SizedBox(height: 6),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Company PAN', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                        Text('AAGCF2429R',
                            style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: darkNavy, fontFamily: 'monospace')),
                      ],
                    ),
                    SizedBox(height: 6),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('TAN', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                        Text('PTNF01294G',
                            style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: darkNavy, fontFamily: 'monospace')),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Sign Out Button
              SizedBox(
                height: 48,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFFEE2E2),
                    foregroundColor: const Color(0xFFDC2626),
                    elevation: 0,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: _handleSignOut,
                  icon: const Icon(Icons.logout_rounded, size: 18),
                  label: const Text('Sign Out from Client Portal',
                      style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Padding(
      padding: const EdgeInsets.only(left: 4, bottom: 6),
      child: Text(
        title,
        style: const TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w800,
          color: Color(0xFF64748B),
          letterSpacing: 0.6,
        ),
      ),
    );
  }

  Widget _buildSettingsTile({
    required IconData icon,
    Color iconColor = const Color(0xFF1D24AB),
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return ListTile(
      onTap: onTap,
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: iconColor.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: iconColor, size: 20),
      ),
      title: Text(
        title,
        style: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
          color: Color(0xFF0F172A),
        ),
      ),
      subtitle: Text(
        subtitle,
        style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
      ),
      trailing: const Icon(Icons.chevron_right_rounded, size: 18, color: Color(0xFF94A3B8)),
    );
  }
}
