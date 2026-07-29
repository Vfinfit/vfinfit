import { createContext, useCallback, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";
import * as SystemUI from "expo-system-ui";
import tokens from "../theme/tokens";

type Preference = "light" | "dark" | "system";

const STORAGE_KEY = "finfit.themePreference";

type ThemeState = {
  preference: Preference;
  setPreference: (p: Preference) => void;
  colorScheme: "light" | "dark";
};

const ThemeContext = createContext<ThemeState | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { setColorScheme, colorScheme } = useColorScheme();
  // Defaults to "dark" (not "system") so first-run visuals stay identical
  // to the app's pre-existing look until a user opts into light mode.
  const [preference, setPreferenceState] = useState<Preference>("dark");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      const pref = (stored as Preference) || "dark";
      setPreferenceState(pref);
      setColorScheme(pref);
    });
  }, [setColorScheme]);

  useEffect(() => {
    const mode = colorScheme === "dark" ? "dark" : "light";
    SystemUI.setBackgroundColorAsync(tokens[mode].bg).catch(() => {});
  }, [colorScheme]);

  const setPreference = useCallback(
    (p: Preference) => {
      setPreferenceState(p);
      setColorScheme(p);
      AsyncStorage.setItem(STORAGE_KEY, p).catch(() => {});
    },
    [setColorScheme]
  );

  return (
    <ThemeContext.Provider value={{ preference, setPreference, colorScheme: colorScheme === "dark" ? "dark" : "light" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
