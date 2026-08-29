import 'dart:async';
import 'package:flutter/foundation.dart';
import '../data/supabase_client.dart';
import '../data/profile.dart';

class AuthProvider extends ChangeNotifier {
  Session? session;
  Profile? profile;
  bool loading = true;

  StreamSubscription<AuthState>? _sub;

  AuthProvider() {
    _init();
  }

  Future<void> _init() async {
    final currentSession = supabase.auth.currentSession;
    if (currentSession != null) {
      session = currentSession;
      await _loadProfile(currentSession);
    } else {
      loading = false;
      notifyListeners();
    }

    _sub = supabase.auth.onAuthStateChange.listen((data) {
      session = data.session;
      if (data.session != null) {
        _loadProfile(data.session!);
      } else {
        profile = null;
        loading = false;
        notifyListeners();
      }
    });
  }

  Future<void> _loadProfile(Session s) async {
    final base = profileFromSession(s);
    profile = base;
    loading = false;
    notifyListeners();
    final enriched = await linkCustomerRecord(base);
    profile = enriched;
    notifyListeners();
  }

  Future<void> signOut() async {
    await supabase.auth.signOut();
    session = null;
    profile = null;
    loading = false;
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
