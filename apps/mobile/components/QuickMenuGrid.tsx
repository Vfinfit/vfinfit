import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "../lib/useThemeColors";

export type QuickMenuItem = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
};

export function QuickMenuGrid({ items, accentColor }: { items: QuickMenuItem[]; accentColor?: string }) {
  const { surface, surface2, border, text, accent } = useThemeColors();
  const fill = accentColor || accent;

  return (
    <View className="flex-row flex-wrap" style={{ gap: 12 }}>
      {items.map((item) => (
        <Pressable
          key={item.key}
          onPress={item.onPress}
          style={{ backgroundColor: surface, borderColor: border, width: "31%" }}
          className="border rounded-tile p-3 items-center"
        >
          <View style={{ backgroundColor: `${fill}22` }} className="w-10 h-10 rounded-full items-center justify-center mb-2">
            <Ionicons name={item.icon} color={fill} size={18} />
          </View>
          <Text style={{ color: text }} className="text-[11px] font-semibold text-center" numberOfLines={2}>
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
