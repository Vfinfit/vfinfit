import 'package:flutter/material.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/detail_header.dart';
import '../../widgets/list_row.dart';
import '../../widgets/pill_button.dart';

const _roleCycle = ['ADMIN', 'AGENT', 'CUSTOMER'];

Color _roleBadgeColor(BuildContext context, String role) {
  final colors = context.colors;
  switch (role) {
    case 'ADMIN':
      return colors.danger;
    case 'AGENT':
      return colors.warning;
    default:
      return colors.accent;
  }
}

/// Ports app/(admin)/users.tsx.
class AdminUsersScreen extends StatefulWidget {
  const AdminUsersScreen({super.key});

  @override
  State<AdminUsersScreen> createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends State<AdminUsersScreen> {
  final _search = TextEditingController();
  List<Map<String, dynamic>> _users = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await BackendAPI.fetchUsers(search: _search.text.trim().isEmpty ? null : _search.text.trim());
    if (!mounted) return;
    setState(() {
      _users = List<Map<String, dynamic>>.from(res['items'] ?? []);
      _loading = false;
    });
  }

  Future<void> _cycleRole(Map<String, dynamic> u) async {
    final next = _roleCycle[(_roleCycle.indexOf(u['role']) + 1) % _roleCycle.length];
    await BackendAPI.updateUserRole(u['id'].toString(), next);
    _load();
  }

  Future<void> _delete(String id) async {
    await BackendAPI.deleteUser(id);
    _load();
  }

  void _openCreateModal() {
    final accent = context.colors.accent;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _CreateUserSheet(accentColor: accent, onCreated: _load),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Row(
              children: [
                const DetailHeader(title: 'Users & Roles'),
                const Spacer(),
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: IconButton(icon: Icon(Icons.person_add_alt_1, color: colors.accent), onPressed: _openCreateModal),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: TextField(
                controller: _search,
                onChanged: (_) => _load(),
                style: TextStyle(color: colors.text, fontSize: 13),
                decoration: InputDecoration(
                  hintText: 'Search users…',
                  hintStyle: TextStyle(color: colors.muted),
                  prefixIcon: Icon(Icons.search, color: colors.muted, size: 18),
                  filled: true,
                  fillColor: colors.surface2,
                  contentPadding: const EdgeInsets.symmetric(vertical: 10),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(999), borderSide: BorderSide(color: colors.border)),
                ),
              ),
            ),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: colors.accent))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _users.length,
                        itemBuilder: (context, i) {
                          final u = _users[i];
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: Row(
                              children: [
                                Expanded(
                                  child: ListRow(
                                    initials: (u['name']?.toString().isNotEmpty ?? false) ? u['name'].toString().substring(0, 1).toUpperCase() : '?',
                                    iconColor: colors.accent,
                                    title: u['name']?.toString() ?? '',
                                    subtitle: '${u['email'] ?? ''} · ${u['phone'] ?? ''}',
                                    chevron: false,
                                    statusPill: GestureDetector(
                                      onTap: () => _cycleRole(u),
                                      child: StatusPill(label: u['role']?.toString() ?? '', color: _roleBadgeColor(context, u['role']?.toString() ?? '')),
                                    ),
                                  ),
                                ),
                                IconButton(icon: Icon(Icons.delete_outline, color: colors.danger, size: 18), onPressed: () => _delete(u['id'].toString())),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CreateUserSheet extends StatefulWidget {
  final Color accentColor;
  final VoidCallback onCreated;
  const _CreateUserSheet({required this.accentColor, required this.onCreated});

  @override
  State<_CreateUserSheet> createState() => _CreateUserSheetState();
}

class _CreateUserSheetState extends State<_CreateUserSheet> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  String _role = 'CUSTOMER';
  bool _busy = false;

  Future<void> _submit() async {
    if (_name.text.trim().isEmpty || _email.text.trim().isEmpty || _password.text.isEmpty) return;
    setState(() => _busy = true);
    await BackendAPI.createUser({
      'name': _name.text.trim(),
      'email': _email.text.trim(),
      'phone': _phone.text.trim(),
      'password': _password.text,
      'role': _role,
    });
    widget.onCreated();
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
        decoration: BoxDecoration(color: colors.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(24))),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Create New Account', style: TextStyle(color: colors.text, fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              _field(colors, 'Name', _name),
              const SizedBox(height: 10),
              _field(colors, 'Email', _email, keyboardType: TextInputType.emailAddress),
              const SizedBox(height: 10),
              _field(colors, 'Phone (optional)', _phone, keyboardType: TextInputType.phone),
              const SizedBox(height: 10),
              _field(colors, 'Password', _password, obscure: true),
              const SizedBox(height: 14),
              Row(
                children: [
                  for (final r in _roleCycle)
                    Expanded(
                      child: GestureDetector(
                        onTap: () => setState(() => _role = r),
                        child: Container(
                          margin: const EdgeInsets.only(right: 6),
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          decoration: BoxDecoration(
                            color: _role == r ? widget.accentColor : colors.surface2,
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: colors.border),
                          ),
                          alignment: Alignment.center,
                          child: Text(r, style: TextStyle(color: _role == r ? colors.onAccent : colors.subtle, fontSize: 11, fontWeight: FontWeight.bold)),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 20),
              PillButton(label: 'Create Account', onPressed: _submit, busy: _busy, accentColor: widget.accentColor),
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(AppColors colors, String label, TextEditingController controller, {bool obscure = false, TextInputType? keyboardType}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(color: colors.subtle, fontSize: 12)),
        const SizedBox(height: 4),
        TextField(
          controller: controller,
          obscureText: obscure,
          keyboardType: keyboardType,
          style: TextStyle(color: colors.text, fontSize: 14),
          decoration: InputDecoration(
            filled: true,
            fillColor: colors.surface2,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: colors.border)),
          ),
        ),
      ],
    );
  }
}
