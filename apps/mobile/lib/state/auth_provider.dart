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
    final current = supabase.auth.currentSession;
    session = current;
    if (current != null) await _loadProfile(current);
    loading = false;
    notifyListeners();

    _sub = supabase.auth.onAuthStateChange.listen((data) {
      session = data.session;
      if (data.session != null) {
        _loadProfile(data.session!);
      } else {
        profile = null;
        notifyListeners();
      }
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
