import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../lib/theme-context";
import { useThemeColors } from "../lib/useThemeColors";

const CYCLE: Array<"light" | "dark" | "system"> = ["light", "dark", "system"];
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  light: "sunny-outline",
  dark: "moon-outline",
  system: "contrast-outline",
};

export function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  const { text } = useThemeColors();

  function cycle() {
    const next = CYCLE[(CYCLE.indexOf(preference) + 1) % CYCLE.length];
    setPreference(next);
  }

  return (
    <Pressable onPress={cycle} className="w-9 h-9 rounded-full bg-surface2 dark:bg-surface2Dark items-center justify-center border border-border dark:border-borderDark">
      <Ionicons name={ICONS[preference]} color={text} size={16} />
    </Pressable>
  );
}
