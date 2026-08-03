import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { FloatingTabBar } from "../../components/FloatingTabBar";
import { useRoleColor } from "../../lib/useThemeColors";

export default function AdminLayout() {
  const accent = useRoleColor("admin");

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} accentColor={accent} centerRouteName="chat" />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="overview"
        options={{
          title: "Overview",
          tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: "Requests",
          tabBarIcon: ({ color, size }) => <Ionicons name="document-text-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "FinBot AI",
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble-ellipses-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: "Clients",
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "Admin Hub",
          tabBarIcon: ({ color, size }) => <Ionicons name="apps-outline" color={color} size={size} />,
        }}
      />

      {/* Stack/Detail sub-routes hidden from tab bar */}
      <Tabs.Screen name="users" options={{ href: null }} />
      <Tabs.Screen name="kiosks" options={{ href: null }} />
      <Tabs.Screen name="services" options={{ href: null }} />
      <Tabs.Screen name="schemas" options={{ href: null }} />
      <Tabs.Screen name="taxes-offers" options={{ href: null }} />
      <Tabs.Screen name="commissions" options={{ href: null }} />
      <Tabs.Screen name="tasks" options={{ href: null }} />
      <Tabs.Screen name="customers/[id]" options={{ href: null }} />
    </Tabs>
  );
}
