import 'package:flutter/material.dart';
import '../../theme/os_theme.dart';
import 'cto_home_tab.dart';
import 'cto_projects_screen.dart';
import 'cto_bugs_screen.dart';
import 'cto_more_screen.dart';

class CTOShellScreen extends StatefulWidget {
  const CTOShellScreen({super.key});

  @override
  State<CTOShellScreen> createState() => _CTOShellScreenState();
}

class _CTOShellScreenState extends State<CTOShellScreen> {
  int _idx = 0;
  final _pages = const [
    CTOHomeTab(),
    CTOProjectsScreen(),
    SizedBox(),
    CTOBugsScreen(),
    CTOMoreScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _idx == 2 ? 0 : _idx, children: _pages),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: OSTheme.slateBorder, width: 0.5)),
        ),
        child: BottomNavigationBar(
          currentIndex: _idx,
          onTap: (i) {
            if (i == 2) return;
            setState(() => _idx = i);
          },
          type: BottomNavigationBarType.fixed,
          backgroundColor: Colors.white,
          selectedItemColor: Colors.indigo,
          unselectedItemColor: Colors.grey,
          selectedFontSize: 11,
          unselectedFontSize: 11,
          items: [
            const BottomNavigationBarItem(icon: Icon(Icons.home_rounded), label: 'Home'),
            const BottomNavigationBarItem(icon: Icon(Icons.folder_special), label: 'Projects'),
            BottomNavigationBarItem(
              icon: Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: Colors.indigo,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: const Icon(Icons.add, color: Colors.white, size: 28),
              ),
              label: '',
            ),
            const BottomNavigationBarItem(icon: Icon(Icons.bug_report), label: 'Bugs'),
            const BottomNavigationBarItem(icon: Icon(Icons.more_horiz), label: 'More'),
          ],
        ),
      ),
    );
  }
}
