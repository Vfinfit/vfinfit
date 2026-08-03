import { View, Text, Pressable } from "react-native";
import { useThemeColors } from "../lib/useThemeColors";

type TabBarProps = {
  state: { routes: { key: string; name: string }[]; index: number };
  descriptors: Record<
    string,
    { options: { tabBarIcon?: (p: { focused: boolean; color: string; size: number }) => React.ReactNode; title?: string; tabBarButton?: unknown } }
  >;
  navigation: { emit: (e: any) => any; navigate: (name: string) => void };
  insets: { bottom: number };
};

export function FloatingTabBar({
  state,
  descriptors,
  navigation,
  insets,
  accentColor,
  centerRouteName,
}: TabBarProps & { accentColor?: string; centerRouteName?: string }) {
  const { surface, border, subtle, accent, onAccent, mode } = useThemeColors();
  const fill = accentColor || accent;

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      className="absolute left-0 right-0 bottom-0 items-center"
      pointerEvents="box-none"
    >
      <View
        style={{
          backgroundColor: surface,
          borderColor: border,
          shadowColor: "#000",
          shadowOpacity: mode === "light" ? 0.1 : 0.4,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
        className="flex-row items-center justify-around border rounded-full mx-5 px-2 py-2 w-[92%]"
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          // expo-router's `href: null` (used to hide a route like customers/[id]
          // from the tab bar while keeping it navigable) compiles down to
          // `tabBarButton: () => null` on the descriptor — skip rendering those.
          if (options.tabBarButton) return null;
          const focused = state.index === index;
          const isCenter = route.name === centerRouteName;

          const onPress = () => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
          };

          const iconColor = isCenter ? onAccent : focused ? fill : subtle;
          const icon = options.tabBarIcon?.({ focused, color: iconColor, size: isCenter ? 22 : 20 });

          if (isCenter) {
            return (
              <Pressable key={route.key} onPress={onPress} style={{ marginTop: -28 }} className="items-center">
                <View
                  style={{
                    backgroundColor: fill,
                    shadowColor: fill,
                    shadowOpacity: 0.4,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 6,
                  }}
                  className="w-14 h-14 rounded-full items-center justify-center"
                >
                  {icon}
                </View>
              </Pressable>
            );
          }

          return (
            <Pressable key={route.key} onPress={onPress} className="items-center py-1.5 px-2">
              {icon}
              <Text style={{ color: focused ? fill : subtle }} className="text-[10px] font-semibold mt-1">
                {String(options.title ?? route.name)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
