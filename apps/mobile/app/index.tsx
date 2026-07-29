import { View, ActivityIndicator, Text } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "../lib/auth-context";
import { useThemeColors } from "../lib/useThemeColors";

export default function Index() {
  const { session, profile, loading } = useAuth();
  const { accent } = useThemeColors();

  // While a session exists but the profile hasn't been resolved yet, show the
  // spinner instead of redirecting to /login. Redirecting here while login.tsx
  // simultaneously redirects back to "/" (because session is set) caused an
  // infinite redirect loop that crashed the app right after sign-in.
  if (loading || (session && !profile)) {
    return (
      <View className="flex-1 items-center justify-center bg-bg dark:bg-bgDark">
        <ActivityIndicator color={accent} size="large" />
        <Text className="text-muted dark:text-mutedDark text-xs mt-3">Loading Mr Finfit…</Text>
      </View>
    );
  }

  if (!session || !profile) return <Redirect href="/login" />;

  if (profile.role === "ADMIN") return <Redirect href="/(admin)/overview" />;
  if (profile.role === "AGENT") return <Redirect href="/(kiosk)/overview" />;
  return <Redirect href="/(customer)/overview" />;
}
