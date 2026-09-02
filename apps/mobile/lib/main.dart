import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'os/state/os_provider.dart';
import 'os/theme/os_theme.dart';
import 'os/screens/os_shell_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: OSTheme.navyDark,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: OSTheme.navyDark,
      systemNavigationBarIconBrightness: Brightness.light,
    ),
  );
  runApp(
    ChangeNotifierProvider(
      create: (_) => OSProvider(),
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
