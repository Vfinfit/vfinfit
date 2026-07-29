import { useColorScheme } from "nativewind";
import tokens from "../theme/tokens";

export function useThemeColors() {
  const { colorScheme } = useColorScheme();
  const mode = colorScheme === "dark" ? "dark" : "light";
  return { ...tokens[mode], mode } as const;
}

export function useRoleColor(role: "admin" | "kiosk" | "customer") {
  const { mode } = useThemeColors();
  return tokens.roles[role][mode];
}
