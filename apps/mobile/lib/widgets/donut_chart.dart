import 'dart:math';
import 'package:flutter/material.dart';
import '../theme/theme_provider.dart';

class DonutSegment {
  final String label;
  final double value;
  final Color color;
  DonutSegment({required this.label, required this.value, required this.color});
}

/// Ports components/DonutChart.tsx — hand-rolled donut (react-native-svg
/// stroked-arc math there; a CustomPainter here). Center overlay shows
/// centerValue + centerCaption. No legend (callers build their own).
class DonutChart extends StatelessWidget {
  final List<DonutSegment> segments;
  final String centerValue;
  final String? centerCaption;
  final double size;
  final double strokeWidth;

  const DonutChart({
    super.key,
    required this.segments,
    required this.centerValue,
    this.centerCaption,
    this.size = 170,
    this.strokeWidth = 26,
  });

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          CustomPaint(
            size: Size(size, size),
            painter: _DonutPainter(segments: segments, strokeWidth: strokeWidth, trackColor: colors.surface3),
          ),
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(centerValue, style: TextStyle(color: colors.text, fontSize: 24, fontWeight: FontWeight.bold)),
              if (centerCaption != null)
                Text(centerCaption!, style: TextStyle(color: colors.subtle, fontSize: 11)),
            ],
          ),
        ],
      ),
    );
  }
}

class _DonutPainter extends CustomPainter {
  final List<DonutSegment> segments;
  final double strokeWidth;
  final Color trackColor;
  _DonutPainter({required this.segments, required this.strokeWidth, required this.trackColor});

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (size.width - strokeWidth) / 2;
    final rect = Rect.fromCircle(center: center, radius: radius);

    final track = Paint()
      ..color = trackColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth;
    canvas.drawCircle(center, radius, track);

    final total = segments.fold<double>(0, (sum, s) => sum + s.value);
    if (total <= 0) return;

    const gapDegrees = 4.0;
    var startAngle = -pi / 2;
    for (final seg in segments) {
      if (seg.value <= 0) continue;
      final sweep = (seg.value / total) * 2 * pi;
      final gap = min(gapDegrees * pi / 180, sweep * 0.15);
      final paint = Paint()
        ..color = seg.color
        ..style = PaintingStyle.stroke
        ..strokeWidth = strokeWidth
        ..strokeCap = StrokeCap.butt;
      canvas.drawArc(rect, startAngle + gap / 2, sweep - gap, false, paint);
      startAngle += sweep;
    }
  }

  @override
  bool shouldRepaint(covariant _DonutPainter oldDelegate) =>
      oldDelegate.segments != segments || oldDelegate.strokeWidth != strokeWidth || oldDelegate.trackColor != trackColor;
}
