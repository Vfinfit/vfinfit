import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "../lib/useThemeColors";

export function StatusPill({ label, color }: { label: string; color: string }) {
  return (
    <View style={{ backgroundColor: `${color}22` }} className="rounded-full px-2.5 py-1 flex-row items-center gap-1.5">
      <View style={{ backgroundColor: color }} className="w-1.5 h-1.5 rounded-full" />
      <Text style={{ color }} className="text-[10px] font-bold">
        {label}
      </Text>
    </View>
  );
}

export function ListRow({
  icon,
  initials,
  iconColor,
  title,
  subtitle,
  trailingText,
  statusPill,
  onPress,
  chevron = true,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  initials?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  trailingText?: string;
  statusPill?: { label: string; color: string };
  onPress?: () => void;
  chevron?: boolean;
}) {
  const { surface2, text, subtle, accent } = useThemeColors();
  const fill = iconColor || accent;
  const Wrapper = onPress ? Pressable : View;

  return (
    <Wrapper onPress={onPress} className="flex-row items-center py-3">
      <View style={{ backgroundColor: `${fill}1F` }} className="w-11 h-11 rounded-full items-center justify-center mr-3">
        {icon ? (
          <Ionicons name={icon} color={fill} size={18} />
        ) : (
          <Text style={{ color: fill }} className="text-xs font-bold">
            {initials || "?"}
          </Text>
        )}
      </View>
      <View className="flex-1 mr-2">
        <Text style={{ color: text }} className="text-sm font-semibold" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: subtle }} className="text-xs mt-0.5" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {statusPill ? (
        <StatusPill label={statusPill.label} color={statusPill.color} />
      ) : trailingText ? (
        <Text style={{ color: text }} className="text-sm font-semibold">
          {trailingText}
        </Text>
      ) : onPress && chevron ? (
        <Ionicons name="chevron-forward" color={subtle} size={16} />
      ) : null}
    </Wrapper>
  );
}
