import { useCallback, useState } from "react";
import { View, Text, Pressable, Modal, FlatList, ActivityIndicator } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../lib/supabase";
import { useThemeColors } from "../lib/useThemeColors";
import { ListRow } from "./ListRow";

type Notif = {
  id: string;
  createdAt: string;
  customer: { name: string | null } | null;
  service: { name: string | null } | null;
};

function relativeTime(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function NotificationBell({ accentColor }: { accentColor?: string }) {
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const { text, subtle, danger, accent } = useThemeColors();
  const fill = accentColor || accent;

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("service_request")
      .select("id,createdAt,customer:customerId(name),service:serviceId(name)")
      .eq("status", "PENDING")
      .order("createdAt", { ascending: false })
      .limit(20);
    setItems((data as any) || []);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <>
      <Pressable
        onPress={() => { setOpen(true); load(); }}
        className="w-9 h-9 rounded-full bg-surface2 dark:bg-surface2Dark items-center justify-center border border-border dark:border-borderDark"
      >
        <Ionicons name="notifications-outline" color={text} size={16} />
        {items.length > 0 && (
          <View style={{ backgroundColor: danger }} className="absolute -top-1 -right-1 rounded-full min-w-[16px] h-4 px-1 items-center justify-center">
            <Text className="text-white text-[9px] font-bold">{items.length > 9 ? "9+" : items.length}</Text>
          </View>
        )}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 bg-black/70 items-center justify-center px-6">
          <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-5 w-full max-h-[70%]">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-text dark:text-textDark text-base font-bold">Notifications</Text>
              <Pressable onPress={() => setOpen(false)}>
                <Ionicons name="close" color={subtle} size={20} />
              </Pressable>
            </View>

            {loading ? (
              <ActivityIndicator color={fill} />
            ) : items.length === 0 ? (
              <Text className="text-muted dark:text-mutedDark text-xs">No pending service applications.</Text>
            ) : (
              <FlatList
                data={items}
                keyExtractor={(n) => n.id}
                ItemSeparatorComponent={() => <View className="h-px bg-border dark:bg-borderDark" />}
                renderItem={({ item }) => (
                  <ListRow
                    icon="briefcase-outline"
                    iconColor={fill}
                    title={`${item.customer?.name || "A customer"} applied for ${item.service?.name || "a service"}`}
                    subtitle={relativeTime(item.createdAt)}
                  />
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}
