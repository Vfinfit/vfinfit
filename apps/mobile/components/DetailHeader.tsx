import { View, Text, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "../lib/useThemeColors";

export function DetailHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { text } = useThemeColors();

  return (
    <View
      style={{ paddingTop: insets.top + 12 }}
      className="flex-row items-center px-4 pb-4 bg-bg dark:bg-bgDark border-b border-border dark:border-borderDark"
    >
      <Pressable onPress={() => router.back()} className="mr-3">
        <Ionicons name="chevron-back" color={text} size={22} />
      </Pressable>
      <View>
        <Text className="text-text dark:text-textDark text-lg font-bold">{title}</Text>
        {subtitle ? <Text className="text-muted dark:text-mutedDark text-xs">{subtitle}</Text> : null}
      </View>
    </View>
  );
}
