import 'package:flutter/foundation.dart';

/// Bumped whenever a service request is created/changed so screens showing
/// request lists (which stay alive off-stage inside StatefulShellRoute's
/// IndexedStack and therefore never rebuild on tab switch) know to reload.
final ValueNotifier<int> requestsRefreshTick = ValueNotifier<int>(0);
