import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';

class DonutChartWidget extends StatelessWidget {
  final List<DonutSection> sections;
  final double centerValue;
  final String centerLabel;
  final double size;

  const DonutChartWidget({
    super.key,
    required this.sections,
    this.centerValue = 0,
    this.centerLabel = '',
    this.size = 140,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          PieChart(
            PieChartData(
              sectionsSpace: 2,
              centerSpaceRadius: size * 0.3,
              sections: sections.map((s) => PieChartSectionData(
                value: s.value,
                color: s.color,
                radius: size * 0.18,
                showTitle: false,
              )).toList(),
            ),
          ),
          if (centerLabel.isNotEmpty)
            Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  centerValue.toInt().toString(),
                  style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900),
                ),
                Text(
                  centerLabel,
                  style: const TextStyle(fontSize: 9, color: Colors.grey),
                ),
              ],
            ),
        ],
      ),
    );
  }
}

class DonutSection {
  final String label;
  final double value;
  final Color color;
  const DonutSection({required this.label, required this.value, required this.color});
}

class DonutLegend extends StatelessWidget {
  final List<DonutSection> sections;
  const DonutLegend({super.key, required this.sections});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: sections.map((s) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(width: 10, height: 10, decoration: BoxDecoration(color: s.color, borderRadius: BorderRadius.circular(2))),
            const SizedBox(width: 6),
            Text(s.label, style: const TextStyle(fontSize: 11, color: Colors.grey)),
            const Spacer(),
            Text('${s.value.toInt()} (${_pct(s.value)}%)', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
          ],
        ),
      )).toList(),
    );
  }

  String _pct(double value) {
    final total = sections.fold<double>(0, (sum, s) => sum + s.value);
    if (total == 0) return '0';
    return ((value / total) * 100).toStringAsFixed(0);
  }
}

class MiniLineChart extends StatelessWidget {
  final List<double> data;
  final Color lineColor;
  final double height;
  final List<String>? labels;

  const MiniLineChart({
    super.key,
    required this.data,
    this.lineColor = const Color(0xFF2563EB),
    this.height = 160,
    this.labels,
  });

  @override
  Widget build(BuildContext context) {
    if (data.isEmpty) return const SizedBox.shrink();
    final maxY = data.reduce((a, b) => a > b ? a : b) * 1.2;

    return SizedBox(
      height: height,
      child: LineChart(
        LineChartData(
          gridData: FlGridData(
            show: true,
            drawVerticalLine: false,
            horizontalInterval: maxY / 4,
            getDrawingHorizontalLine: (v) => FlLine(color: Colors.grey.withValues(alpha: 0.15), strokeWidth: 1),
          ),
          titlesData: FlTitlesData(
            topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
            rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
            leftTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                reservedSize: 40,
                getTitlesWidget: (v, meta) => Text(_formatNum(v), style: const TextStyle(fontSize: 9, color: Colors.grey)),
              ),
            ),
            bottomTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: labels != null,
                reservedSize: 24,
                getTitlesWidget: (v, meta) {
                  final i = v.toInt();
                  if (labels != null && i >= 0 && i < labels!.length) {
                    return Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text(labels![i], style: const TextStyle(fontSize: 9, color: Colors.grey)),
                    );
                  }
                  return const SizedBox.shrink();
                },
              ),
            ),
          ),
          borderData: FlBorderData(show: false),
          minY: 0,
          maxY: maxY,
          lineBarsData: [
            LineChartBarData(
              spots: List.generate(data.length, (i) => FlSpot(i.toDouble(), data[i])),
              isCurved: true,
              color: lineColor,
              barWidth: 2.5,
              dotData: const FlDotData(show: false),
              belowBarData: BarAreaData(
                show: true,
                color: lineColor.withValues(alpha: 0.1),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _formatNum(double v) {
    if (v >= 100000) return '₹${(v / 100000).toStringAsFixed(0)}L';
    if (v >= 1000) return '₹${(v / 1000).toStringAsFixed(0)}K';
    return v.toStringAsFixed(0);
  }
}
