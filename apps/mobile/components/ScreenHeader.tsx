import { View, Text, Pressable, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../lib/auth-context";
import { useThemeColors } from "../lib/useThemeColors";
import { NotificationBell } from "./NotificationBell";
import { ThemeToggle } from "./ThemeToggle";

export function ScreenHeader({
  title,
  subtitle,
  notifications,
  accentColor,
}: {
  title: string;
  subtitle?: string;
  notifications?: boolean;
  accentColor?: string;
}) {
  const { profile, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const { danger, accent } = useThemeColors();
  const initials = (profile?.name || "?")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <View
      style={{ paddingTop: insets.top + 12 }}
      className="flex-row items-center justify-between px-4 pb-4 bg-bg dark:bg-bgDark border-b border-border dark:border-borderDark"
    >
      <View>
        <Text className="text-text dark:text-textDark text-h3 font-semibold">{title}</Text>
        {subtitle ? <Text className="text-muted dark:text-mutedDark text-caption mt-0.5">{subtitle}</Text> : null}
      </View>
      <View className="flex-row items-center gap-2">
        <ThemeToggle />
        {notifications ? <NotificationBell accentColor={accentColor} /> : null}
        <View style={{ borderColor: `${accentColor || accent}4D` }} className="w-9 h-9 rounded-full bg-accentSoft dark:bg-accentSoftDark items-center justify-center border overflow-hidden">
          {profile?.image ? (
            <Image source={{ uri: profile.image }} className="w-full h-full" resizeMode="cover" />
          ) : (
            <Text style={{ color: accentColor }} className="text-accent dark:text-accentDark text-xs font-bold">
              {initials || "?"}
            </Text>
          )}
        </View>
        <Pressable onPress={signOut} className="w-9 h-9 rounded-full bg-surface2 dark:bg-surface2Dark items-center justify-center border border-border dark:border-borderDark">
          <Ionicons name="log-out-outline" color={danger} size={16} />
        </Pressable>
      </View>
    </View>
  );
}

export function StatTile({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-4 flex-1">
      <Text className="text-muted dark:text-mutedDark text-caption">{label}</Text>
      <Text className="text-text dark:text-textDark text-h3 font-bold mt-1" style={accent ? { color: accent } : undefined}>
        {value}
      </Text>
    </View>
  );
}
