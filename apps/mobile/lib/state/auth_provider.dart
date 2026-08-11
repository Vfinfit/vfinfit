import 'dart:async';
import 'package:flutter/foundation.dart';
import '../data/supabase_client.dart';
import '../data/profile.dart';

/// Ports lib/auth-context.tsx. Sets the profile synchronously from the
/// session FIRST (profileFromSession), then enriches it async via
/// linkCustomerRecord — waiting for the network before ever setting a
/// profile is what caused an infinite index<->login redirect loop in the
/// original app, so keep this ordering.
class AuthProvider extends ChangeNotifier {
  Session? session;
  Profile? profile;
  bool loading = true;

  StreamSubscription<AuthState>? _sub;

  AuthProvider() {
    _init();
  }

  Future<void> _init() async {
    // Bypass login: immediately set a mock Admin profile.
    profile = const Profile(
      id: 'mock-admin-id',
      name: 'Admin User',
      email: 'singh.variz19@gmail.com',
      phone: '+910000000000',
      role: Role.admin,
    );
    loading = false;
    notifyListeners();

    // The stream listener is still kept but won't trigger the initial login flow.
    _sub = supabase.auth.onAuthStateChange.listen((data) {
      if (data.session == null) {
        // Even if the session is null, we keep our mock admin for now
        // so the user can explore the UI without interruption.
        return;
      }
      session = data.session;
      _loadProfile(data.session!);
    });
  }

  Future<void> _loadProfile(Session s) async {
    final base = profileFromSession(s);
    profile = base;
    notifyListeners();
    final enriched = await linkCustomerRecord(base);
    profile = enriched;
    notifyListeners();
  }

  Future<void> signOut() async {
    await supabase.auth.signOut();
    session = null;
    profile = null;
    notifyListeners();
  }

  Future<void> refreshProfile() async {
    if (session != null) await _loadProfile(session!);
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }
}
