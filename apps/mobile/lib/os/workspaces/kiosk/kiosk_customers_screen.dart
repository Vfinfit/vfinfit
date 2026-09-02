import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../state/os_provider.dart';
import '../../theme/os_theme.dart';

class KioskCustomersScreen extends StatelessWidget {
  const KioskCustomersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final os = context.watch<OSProvider>();
    return DefaultTabController(length: 4, child: Scaffold(
      appBar: AppBar(
        title: const Text('Customers', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        automaticallyImplyLeading: false,
        actions: [IconButton(icon: const Icon(Icons.search, color: Colors.white), onPressed: () {}),
          IconButton(icon: const Icon(Icons.filter_list, color: Colors.white), onPressed: () {})],
        bottom: PreferredSize(preferredSize: const Size.fromHeight(38),
          child: Container(color: Colors.white, child: const TabBar(
            labelColor: OSTheme.navyPrimary, unselectedLabelColor: Colors.grey, indicatorColor: OSTheme.navyPrimary,
            labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
            tabs: [Tab(text: 'All'), Tab(text: 'Today'), Tab(text: 'This Week'), Tab(text: 'This Month')],
          ))),
      ),
      body: TabBarView(children: List.generate(4, (_) => _custList(os))),
    ));
  }

  Widget _custList(OSProvider os) {
    return Column(children: [
      Padding(padding: const EdgeInsets.all(12), child: TextField(
        decoration: InputDecoration(hintText: 'Search customers...', hintStyle: TextStyle(fontSize: 13, color: Colors.grey[400]),
          prefixIcon: const Icon(Icons.search, size: 20), contentPadding: const EdgeInsets.symmetric(vertical: 8),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: OSTheme.slateBorder)),
          enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: OSTheme.slateBorder))))),
      Expanded(child: ListView.builder(
        padding: const EdgeInsets.symmetric(horizontal: 12), itemCount: os.customers.length,
        itemBuilder: (_, i) {
          final c = os.customers[i];
          return Card(margin: const EdgeInsets.only(bottom: 8), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            child: ListTile(
              leading: CircleAvatar(backgroundColor: OSTheme.emeraldGreen.withValues(alpha: 0.1),
                child: Text(c.name.substring(0, 2).toUpperCase(), style: const TextStyle(fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen, fontSize: 11))),
              title: Text(c.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              subtitle: Text('${c.phone}\nToday, 10:30 AM', style: TextStyle(fontSize: 11, color: Colors.grey[500])),
              trailing: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(color: OSTheme.emeraldGreen.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                child: const Text('Active', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: OSTheme.emeraldGreen))),
            ));
        },
      )),
    ]);
  }
}
