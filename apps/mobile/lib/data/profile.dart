import 'supabase_client.dart';

enum Role { admin, agent, customer }

Role roleFromString(String? s) {
  switch (s) {
    case 'ADMIN':
      return Role.admin;
    case 'AGENT':
      return Role.agent;
    default:
      return Role.customer;
  }
}

String roleToString(Role r) {
  switch (r) {
    case Role.admin:
      return 'ADMIN';
    case Role.agent:
      return 'AGENT';
    case Role.customer:
      return 'CUSTOMER';
  }
}

class Profile {
  final String id;
  final String name;
  final String email;
  final String phone;
  final Role role;
  final String? image;

  const Profile({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.role,
    this.image,
  });

  bool get isClient => role == Role.customer;
  bool get isKioskOrEmployee => role == Role.agent || role == Role.admin;

  Profile copyWith({String? name, String? phone, Role? role, String? image}) => Profile(
        id: id,
        name: name ?? this.name,
        email: email,
        phone: phone ?? this.phone,
        role: role ?? this.role,
        image: image ?? this.image,
      );
}

/// Placeholder guess (defaults to CUSTOMER) used for the first paint before
/// linkCustomerRecord() resolves the real role. Never authoritative.
Profile profileFromSession(Session session) {
  final user = session.user;
  final meta = user.userMetadata ?? {};
  final name = (meta['name'] as String?) ??
      (meta['full_name'] as String?) ??
      (user.email != null ? user.email!.split('@').first : 'User');
  return Profile(
    id: user.id,
    name: name,
    email: user.email ?? '',
    phone: (user.phone?.isNotEmpty ?? false) ? user.phone! : (meta['phone'] as String? ?? ''),
    role: Role.customer,
  );
}

/// Links this login to any pre-registered `customer` row matching the same
/// email, then pulls that record's name/phone into the profile. Also
/// resolves the real role from the Prisma `user` row. Best-effort — failures
/// don't block login. Mirrors lib/profile.ts's linkCustomerRecord().
Future<Profile> linkCustomerRecord(Profile profile) async {
  try {
    final own = await supabase
        .from('user')
        .select('role, name, phone, image')
        .eq('id', profile.id)
        .maybeSingle();

    var p = profile;
    if (own != null) {
      p = Profile(
        id: p.id,
        email: p.email,
        role: own['role'] != null ? roleFromString(own['role'] as String) : p.role,
        name: (own['name'] as String?)?.isNotEmpty == true ? own['name'] as String : p.name,
        phone: (own['phone'] as String?)?.isNotEmpty == true ? own['phone'] as String : p.phone,
        image: own['image'] as String? ?? p.image,
      );
    }

    await supabase.from('user').upsert({
      'id': p.id,
      'name': p.name,
      'email': p.email,
      'phone': p.phone.isNotEmpty ? p.phone : null,
      'updatedAt': DateTime.now().toIso8601String(),
    }, onConflict: 'id');

    await supabase
        .from('customer')
        .update({'userId': p.id, 'updatedAt': DateTime.now().toIso8601String()})
        .eq('email', p.email)
        .isFilter('userId', null);

    final cust = await supabase
        .from('customer')
        .select('name, phone')
        .eq('userId', p.id)
        .order('createdAt', ascending: false)
        .limit(1)
        .maybeSingle();

    // Check if user is in employee table or is an admin email
    final emailLower = p.email.toLowerCase().trim();
    final isAdmin = emailLower.contains('admin') ||
        emailLower.contains('ceo') ||
        ['singh.variz19@gmail.com', 'admin@finfit.in', 'support@finfit.in', 'ceo@finfit.in', 'admin@mrfinfit.in'].contains(emailLower);

    if (isAdmin) {
      p = p.copyWith(role: Role.admin);
    } else {
      try {
        final emp = await supabase
            .from('employee')
            .select('fullName, designation, department')
            .eq('auth_id', p.id)
            .maybeSingle();
        if (emp != null) {
          p = p.copyWith(
            role: Role.agent,
            name: (emp['fullName'] as String?)?.isNotEmpty == true ? emp['fullName'] as String : p.name,
          );
        }
      } catch (_) {}
    }

    if (cust != null) {
      return p.copyWith(
        name: (cust['name'] as String?)?.isNotEmpty == true ? cust['name'] as String : p.name,
        phone: (cust['phone'] as String?)?.isNotEmpty == true ? cust['phone'] as String : p.phone,
      );
    }
    return p;
  } catch (_) {
    return profile;
  }
}
