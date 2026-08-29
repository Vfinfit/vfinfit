import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../data/api_client.dart';
import '../../theme/theme_provider.dart';
import '../../widgets/screen_header.dart';

class CustomerFeedsScreen extends StatefulWidget {
  const CustomerFeedsScreen({super.key});

  @override
  State<CustomerFeedsScreen> createState() => _CustomerFeedsScreenState();
}

class _CustomerFeedsScreenState extends State<CustomerFeedsScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  List<Map<String, dynamic>> _reels = [];
  List<Map<String, dynamic>> _news = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _load();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final reelsFuture = BackendAPI.fetchInstagramReels();
    final newsFuture = BackendAPI.fetchTaxNews();
    final results = await Future.wait([reelsFuture, newsFuture]);

    if (!mounted) return;
    setState(() {
      _reels = results[0];
      _news = results[1];
      _loading = false;
    });
  }

  Future<void> _openUrl(String url) async {
    final uri = Uri.parse(url);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } else {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Opening link...')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final accent = roleColor(AppRole.customer, Theme.of(context).brightness);

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ScreenHeader(
              title: 'Feeds & Tax Updates',
              subtitle: 'Instagram reels & India tax news headlines',
              accentColor: accent,
            ),
            TabBar(
              controller: _tabController,
              labelColor: accent,
              unselectedLabelColor: colors.subtle,
              indicatorColor: accent,
              tabs: const [
                Tab(icon: Icon(Icons.slow_motion_video_rounded, size: 20), text: 'Instagram Reels'),
                Tab(icon: Icon(Icons.newspaper_rounded, size: 20), text: 'India Tax News'),
              ],
            ),
            Expanded(
              child: _loading
                  ? Center(child: CircularProgressIndicator(color: accent))
                  : TabBarView(
                      controller: _tabController,
                      children: [
                        // Reels Tab
                        RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: _reels.length,
                            itemBuilder: (context, i) {
                              final reel = _reels[i];
                              return Container(
                                margin: const EdgeInsets.only(bottom: 16),
                                clipBehavior: Clip.antiAlias,
                                decoration: BoxDecoration(
                                  color: colors.surface,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(color: colors.border),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Stack(
                                      alignment: Alignment.center,
                                      children: [
                                        Image.network(
                                          reel['thumbnailUrl']?.toString() ?? '',
                                          height: 180,
                                          width: double.infinity,
                                          fit: BoxFit.cover,
                                          errorBuilder: (_, __, ___) => Container(
                                            height: 180,
                                            color: accent.withValues(alpha: 0.1),
                                            child: Center(child: Icon(Icons.video_library_rounded, size: 48, color: accent)),
                                          ),
                                        ),
                                        GestureDetector(
                                          onTap: () => _openUrl(reel['videoUrl']?.toString() ?? 'https://instagram.com'),
                                          child: Container(
                                            padding: const EdgeInsets.all(12),
                                            decoration: const BoxDecoration(
                                              color: Colors.black54,
                                              shape: BoxShape.circle,
                                            ),
                                            child: const Icon(Icons.play_arrow_rounded, color: Colors.white, size: 36),
                                          ),
                                        ),
                                        Positioned(
                                          bottom: 8,
                                          right: 8,
                                          child: Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                            decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(4)),
                                            child: Text(reel['duration']?.toString() ?? '0:30', style: const TextStyle(color: Colors.white, fontSize: 10)),
                                          ),
                                        ),
                                      ],
                                    ),
                                    Padding(
                                      padding: const EdgeInsets.all(14),
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            reel['title']?.toString() ?? '',
                                            style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14),
                                          ),
                                          const SizedBox(height: 8),
                                          Row(
                                            children: [
                                              Icon(Icons.favorite_rounded, size: 14, color: Colors.redAccent.shade200),
                                              const SizedBox(width: 4),
                                              Text(reel['likes']?.toString() ?? '0', style: TextStyle(color: colors.subtle, fontSize: 12)),
                                              const SizedBox(width: 16),
                                              Icon(Icons.mode_comment_outlined, size: 14, color: colors.subtle),
                                              const SizedBox(width: 4),
                                              Text(reel['comments']?.toString() ?? '0', style: TextStyle(color: colors.subtle, fontSize: 12)),
                                              const Spacer(),
                                              TextButton.icon(
                                                onPressed: () => _openUrl(reel['videoUrl']?.toString() ?? 'https://instagram.com'),
                                                icon: Icon(Icons.open_in_new_rounded, size: 14, color: accent),
                                                label: Text('Watch Reel', style: TextStyle(color: accent, fontSize: 12, fontWeight: FontWeight.bold)),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            },
                          ),
                        ),

                        // Tax News Tab
                        RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: _news.length,
                            itemBuilder: (context, i) {
                              final item = _news[i];
                              return Container(
                                margin: const EdgeInsets.only(bottom: 12),
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  color: colors.surface,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(color: colors.border),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                          decoration: BoxDecoration(
                                            color: accent.withValues(alpha: 0.15),
                                            borderRadius: BorderRadius.circular(6),
                                          ),
                                          child: Text(
                                            item['category']?.toString() ?? 'Tax News',
                                            style: TextStyle(color: accent, fontSize: 11, fontWeight: FontWeight.bold),
                                          ),
                                        ),
                                        const Spacer(),
                                        Text(
                                          '${item['publishedAt']} • ${item['readTime']}',
                                          style: TextStyle(color: colors.subtle, fontSize: 11),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 8),
                                    Text(
                                      item['title']?.toString() ?? '',
                                      style: TextStyle(color: colors.text, fontWeight: FontWeight.bold, fontSize: 14),
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      item['summary']?.toString() ?? '',
                                      style: TextStyle(color: colors.subtle, fontSize: 12),
                                    ),
                                    const SizedBox(height: 8),
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text(
                                          'Source: ${item['source']}',
                                          style: TextStyle(color: colors.subtle, fontSize: 11, fontStyle: FontStyle.italic),
                                        ),
                                        GestureDetector(
                                          onTap: () => _openUrl(item['url']?.toString() ?? 'https://incometaxindia.gov.in'),
                                          child: Text(
                                            'Read Full Notice →',
                                            style: TextStyle(color: accent, fontSize: 12, fontWeight: FontWeight.bold),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              );
                            },
                          ),
                        ),
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
