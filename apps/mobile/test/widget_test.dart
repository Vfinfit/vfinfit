import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:app/state/auth_provider.dart';

// Smoke test: ensures the app builds without throwing.
// Full integration tests require a live Supabase instance.
void main() {
  testWidgets('AuthProvider initializes without crash', (WidgetTester tester) async {
    final auth = AuthProvider();
    await tester.pumpWidget(
      ChangeNotifierProvider.value(
        value: auth,
        child: const MaterialApp(home: Scaffold(body: Text('VFinFit'))),
      ),
    );
    expect(find.text('VFinFit'), findsOneWidget);
    auth.dispose();
  });
}
