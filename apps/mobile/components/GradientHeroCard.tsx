import { View, Text, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "../lib/useThemeColors";

export function GradientHeroCard({
  label,
  value,
  onPress,
  actionIcon = "add",
}: {
  label: string;
  value: string;
  onPress?: () => void;
  actionIcon?: keyof typeof Ionicons.glyphMap;
}) {
  const { gradientFrom, gradientTo, onAccent } = useThemeColors();

  return (
    <LinearGradient
      colors={[gradientFrom, gradientTo]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 22, padding: 20 }}
      className="flex-row items-center justify-between"
    >
      <View>
        <Text className="text-white/80 text-xs font-medium mb-1.5">{label}</Text>
        <Text className="text-white text-3xl font-bold" style={{ letterSpacing: -0.5 }}>
          {value}
        </Text>
      </View>
      {onPress ? (
        <Pressable onPress={onPress} className="w-11 h-11 rounded-full bg-white/25 items-center justify-center">
          <Ionicons name={actionIcon} color={onAccent} size={20} />
        </Pressable>
      ) : null}
    </LinearGradient>
  );
}
