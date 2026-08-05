import 'package:flutter_test/flutter_test.dart';

import 'package:app/main.dart';

void main() {
  testWidgets('App boots to the splash/loading screen', (WidgetTester tester) async {
    await tester.pumpWidget(const FinFitApp());
    await tester.pump();

    expect(find.text('Loading Mr Finfit…'), findsOneWidget);
  });
}
