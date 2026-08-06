import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/auth_provider.dart';
import '../theme/theme_provider.dart';

/// Ports app/index.tsx — plain loading state; actual redirect logic lives in
/// the router's `redirect` callback (router.dart) since go_router handles
/// redirects centrally rather than per-screen `<Redirect>` components.
class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    context.watch<AuthProvider>();
    return Scaffold(
      backgroundColor: colors.bg,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(color: colors.accent),
            const SizedBox(height: 12),
            Text('Loading Mr Finfit…', style: TextStyle(color: colors.muted, fontSize: 12)),
          ],
        ),
      ),
    );
  }
}
