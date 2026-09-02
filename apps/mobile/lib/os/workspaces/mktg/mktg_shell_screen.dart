import 'package:flutter/material.dart';
import '../../theme/os_theme.dart';
import 'mktg_home_tab.dart';
import 'mktg_campaigns_screen.dart';
import 'mktg_seo_screen.dart';
import 'mktg_more_screen.dart';

class MktgShellScreen extends StatefulWidget {
  const MktgShellScreen({super.key});
  @override
  State<MktgShellScreen> createState() => _MktgShellScreenState();
}

class _MktgShellScreenState extends State<MktgShellScreen> {
  int _idx = 0;
  final _pages = const [MktgHomeTab(), MktgCampaignsScreen(), SizedBox(), MktgSEOScreen(), MktgMoreScreen()];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _idx == 2 ? 0 : _idx, children: _pages),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(border: Border(top: BorderSide(color: OSTheme.slateBorder, width: 0.5))),
        child: BottomNavigationBar(
          currentIndex: _idx,
          onTap: (i) { if (i == 2) return; setState(() => _idx = i); },
          type: BottomNavigationBarType.fixed, backgroundColor: Colors.white,
          selectedItemColor: OSTheme.navyPrimary, unselectedItemColor: Colors.grey,
          selectedFontSize: 11, unselectedFontSize: 11,
          items: [
            const BottomNavigationBarItem(icon: Icon(Icons.home_rounded), label: 'Home'),
            const BottomNavigationBarItem(icon: Icon(Icons.campaign), label: 'Campaigns'),
            BottomNavigationBarItem(icon: Container(width: 44, height: 44,
              decoration: BoxDecoration(color: OSTheme.purpleAccent, borderRadius: BorderRadius.circular(14)),
              child: const Icon(Icons.add, color: Colors.white, size: 28)), label: ''),
            const BottomNavigationBarItem(icon: Icon(Icons.trending_up), label: 'SEO'),
            const BottomNavigationBarItem(icon: Icon(Icons.more_horiz), label: 'More'),
          ],
        ),
      ),
    );
  }
}
