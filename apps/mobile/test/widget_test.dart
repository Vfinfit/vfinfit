import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:app/main.dart';
import 'package:app/os/state/os_provider.dart';

void main() {
  testWidgets('App boots into VFinFit Mobile Operating System', (WidgetTester tester) async {
    await tester.pumpWidget(
      ChangeNotifierProvider(
        create: (_) => OSProvider(),
        child: const VfinfitApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('VFinFit OS'), findsOneWidget);
  });
}
