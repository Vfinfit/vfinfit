import { View, Text } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useThemeColors } from "../lib/useThemeColors";

export type DonutSegment = { label: string; value: number; color: string };

export function DonutChart({
  segments,
  centerValue,
  centerCaption,
  size = 170,
  strokeWidth = 26,
}: {
  segments: DonutSegment[];
  centerValue: string;
  centerCaption?: string;
  size?: number;
  strokeWidth?: number;
}) {
  const { surface2, text, subtle } = useThemeColors();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((s, seg) => s + seg.value, 0);

  let cumulative = 0;
  const arcs = total > 0
    ? segments
        .filter((seg) => seg.value > 0)
        .map((seg) => {
          const fraction = seg.value / total;
          const gap = Math.min(4, fraction * circumference * 0.08);
          const length = Math.max(fraction * circumference - gap, 0);
          const offset = -cumulative;
          cumulative += fraction * circumference;
          return { ...seg, length, offset };
        })
    : [];

  return (
    <View className="items-center justify-center">
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={surface2} strokeWidth={strokeWidth} fill="none" />
        {arcs.map((arc, i) => (
          <Circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={arc.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arc.length} ${circumference - arc.length}`}
            strokeDashoffset={arc.offset}
            strokeLinecap="butt"
            fill="none"
          />
        ))}
      </Svg>
      <View style={{ position: "absolute" }} className="items-center">
        <Text style={{ color: text }} className="text-2xl font-bold">
          {centerValue}
        </Text>
        {centerCaption ? (
          <Text style={{ color: subtle }} className="text-xs mt-0.5">
            {centerCaption}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
