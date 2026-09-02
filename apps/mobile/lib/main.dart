import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'config.dart';
import 'os/state/os_provider.dart';
import 'os/theme/os_theme.dart';
import 'os/screens/os_shell_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: OSTheme.navyDark,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: OSTheme.navyDark,
      systemNavigationBarIconBrightness: Brightness.light,
    ),
  );

  // Initialize Central Supabase Client (Single Source of Truth)
  try {
    await Supabase.initialize(
      url: AppConfig.supabaseUrl,
      anonKey: AppConfig.supabaseAnonKey,
      realtimeClientOptions: const RealtimeClientOptions(
        eventsPerSecond: 10,
      ),
    );
  } catch (e) {
    debugPrint('[VFinFit] Supabase initialization warning (offline mode): $e');
  }

  runApp(
    ChangeNotifierProvider(
      create: (_) => OSProvider()..initRealtimeSync(),
      child: const VfinfitApp(),
    ),
  );
}

class VfinfitApp extends StatelessWidget {
  const VfinfitApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'VFinFit Mobile Operating System',
      debugShowCheckedModeBanner: false,
      theme: OSTheme.lightTheme,
      home: const OSShellScreen(),
    );
  }
}
