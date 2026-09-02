import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/os_provider.dart';
import '../theme/os_theme.dart';
import 'client_360_sheet.dart';

class GlobalSearchDelegate extends SearchDelegate<String> {
  @override
  String get searchFieldLabel => 'Search clients, apps, tasks, campaigns...';

  @override
  ThemeData appBarTheme(BuildContext context) {
    return ThemeData(
      appBarTheme: const AppBarTheme(
        backgroundColor: OSTheme.navyPrimary,
        foregroundColor: Colors.white,
      ),
      inputDecorationTheme: const InputDecorationTheme(
        hintStyle: TextStyle(color: Colors.white70, fontSize: 14),
        border: InputBorder.none,
      ),
    );
  }

  @override
  List<Widget>? buildActions(BuildContext context) {
    return [
      if (query.isNotEmpty)
        IconButton(
          icon: const Icon(Icons.clear, color: Colors.white),
          onPressed: () => query = '',
        ),
    ];
  }

  @override
  Widget? buildLeading(BuildContext context) {
    return IconButton(
      icon: const Icon(Icons.arrow_back, color: Colors.white),
      onPressed: () => close(context, ''),
    );
  }

  @override
  Widget buildResults(BuildContext context) {
    return _buildSearchResults(context);
  }

  @override
  Widget buildSuggestions(BuildContext context) {
    return _buildSearchResults(context);
  }

  Widget _buildSearchResults(BuildContext context) {
    final os = context.watch<OSProvider>();
    final q = query.toLowerCase().trim();

    if (q.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: const [
            Icon(Icons.search, size: 48, color: OSTheme.textSecondary),
            SizedBox(height: 12),
            Text(
              'Search across Clients, Applications, Tasks, and Campaigns',
              style: TextStyle(color: OSTheme.textSecondary, fontSize: 13),
            ),
          ],
        ),
      );
    }

    final matchedCustomers = os.customers.where((c) =>
        c.name.toLowerCase().contains(q) ||
        c.phone.contains(q) ||
        c.panNumber.toLowerCase().contains(q)).toList();

    final matchedApps = os.applications.where((a) =>
        a.id.toLowerCase().contains(q) ||
        a.customerName.toLowerCase().contains(q) ||
        a.serviceName.toLowerCase().contains(q)).toList();

    final matchedTasks = os.tasks.where((t) =>
        t.title.toLowerCase().contains(q) ||
        t.id.toLowerCase().contains(q) ||
        t.assignedTo.toLowerCase().contains(q)).toList();

    final matchedCampaigns = os.campaigns.where((cmp) =>
        cmp.name.toLowerCase().contains(q) ||
        cmp.platform.toLowerCase().contains(q)).toList();

    final totalCount = matchedCustomers.length + matchedApps.length + matchedTasks.length + matchedCampaigns.length;

    if (totalCount == 0) {
      return Center(
        child: Text(
          'No results found for "$query"',
          style: const TextStyle(color: OSTheme.textSecondary, fontSize: 14),
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(12),
      children: [
        if (matchedCustomers.isNotEmpty) ...[
          const _SectionHeader('Customers & Clients'),
          ...matchedCustomers.map((c) => ListTile(
            leading: const CircleAvatar(backgroundColor: OSTheme.blueAccent, child: Icon(Icons.person, color: Colors.white, size: 18)),
            title: Text(c.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            subtitle: Text('${c.phone} • PAN: ${c.panNumber}', style: const TextStyle(fontSize: 11)),
            onTap: () {
              close(context, '');
              Client360Sheet.show(context, c);
            },
          )),
        ],
        if (matchedApps.isNotEmpty) ...[
          const _SectionHeader('Service Applications'),
          ...matchedApps.map((a) => ListTile(
            leading: const CircleAvatar(backgroundColor: Colors.lightBlue, child: Icon(Icons.assignment, color: Colors.white, size: 18)),
            title: Text('${a.id} — ${a.customerName}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            subtitle: Text('${a.serviceName} • Stage: ${a.currentStageName}', style: const TextStyle(fontSize: 11)),
          )),
        ],
        if (matchedTasks.isNotEmpty) ...[
          const _SectionHeader('Tasks'),
          ...matchedTasks.map((t) => ListTile(
            leading: const CircleAvatar(backgroundColor: OSTheme.purpleAccent, child: Icon(Icons.task_alt, color: Colors.white, size: 18)),
            title: Text(t.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            subtitle: Text('Assigned: ${t.assignedTo} • Priority: ${t.priority}', style: const TextStyle(fontSize: 11)),
          )),
        ],
        if (matchedCampaigns.isNotEmpty) ...[
          const _SectionHeader('Marketing Campaigns'),
          ...matchedCampaigns.map((cmp) => ListTile(
            leading: const CircleAvatar(backgroundColor: OSTheme.emeraldGreen, child: Icon(Icons.campaign, color: Colors.white, size: 18)),
            title: Text(cmp.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            subtitle: Text('${cmp.platform} • ${cmp.roas}x ROAS', style: const TextStyle(fontSize: 11)),
          )),
        ],
      ],
    );
  }
}

class _SectionHeader extends StatelessWidget {
  final String title;
  const _SectionHeader(this.title);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 12, bottom: 4, left: 8),
      child: Text(
        title.toUpperCase(),
        style: const TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.bold,
          color: OSTheme.textSecondary,
          letterSpacing: 0.5,
        ),
      ),
    );
  }
}
