import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { FloatingTabBar } from "../../components/FloatingTabBar";
import { useRoleColor } from "../../lib/useThemeColors";

export default function KioskLayout() {
  const accent = useRoleColor("kiosk");

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} accentColor={accent} centerRouteName="chat" />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="overview" options={{ title: "Overview", tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="tasks" options={{ title: "My Tasks", tabBarIcon: ({ color, size }) => <Ionicons name="checkbox-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="customers" options={{ title: "Customers", tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="customers/[id]" options={{ href: null }} />
      <Tabs.Screen name="chat" options={{ title: "FinBot", tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble-ellipses-outline" color={color} size={size} /> }} />
    </Tabs>
  );
}
