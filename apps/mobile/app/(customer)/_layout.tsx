import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { FloatingTabBar } from "../../components/FloatingTabBar";

const ACCENT = "#FB8222";

export default function CustomerLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} accentColor={ACCENT} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="overview" options={{ title: "Services", tabBarIcon: ({ color, size }) => <Ionicons name="storefront-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="requests" options={{ title: "My Requests", tabBarIcon: ({ color, size }) => <Ionicons name="document-text-outline" color={color} size={size} /> }} />
    </Tabs>
  );
}
