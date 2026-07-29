import { useCallback, useState } from "react";
import { View, Text, FlatList, TextInput, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { supabase } from "../../lib/supabase";
import { useThemeColors } from "../../lib/useThemeColors";
import { ScreenHeader } from "../../components/ScreenHeader";
import { AddCustomerModal } from "../../components/AddCustomerModal";
import { PillButton } from "../../components/PillButton";
import { ListRow } from "../../components/ListRow";

const ROLE_COLOR = "#6DA4F8";

type Customer = { id: string; name: string | null; email: string | null; phone: string | null; createdAt: string };

export default function AdminCustomers() {
  const router = useRouter();
  const { muted } = useThemeColors();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("customer")
      .select("id,name,email,phone,createdAt")
      .order("createdAt", { ascending: false });
    if (!error) setCustomers(data || []);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = customers.filter((c) => {
    const q = query.toLowerCase();
    return !q || (c.name || "").toLowerCase().includes(q) || (c.email || "").toLowerCase().includes(q) || (c.phone || "").includes(q);
  });

  return (
    <View className="flex-1 bg-bg dark:bg-bgDark">
      <ScreenHeader title="Customer Directory" subtitle={`${customers.length} registered`} notifications accentColor={ROLE_COLOR} />
      <View className="px-4 pt-3">
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, email, phone…"
          placeholderTextColor={muted}
          className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 text-text dark:text-textDark text-sm"
        />
        <View className="mt-3">
          <PillButton label="+ Add New Customer" onPress={() => setAddOpen(true)} accentColor={ROLE_COLOR} />
        </View>
      </View>
      <AddCustomerModal visible={addOpen} onClose={() => setAddOpen(false)} onCreated={load} accentColor={ROLE_COLOR} />
      {loading ? (
        <ActivityIndicator color={ROLE_COLOR} className="mt-10" />
      ) : (
        <FlatList
          className="flex-1 px-4 mt-3"
          data={filtered}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingBottom: 120 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={ROLE_COLOR} />}
          ItemSeparatorComponent={() => <View className="h-px bg-border dark:bg-borderDark" />}
          renderItem={({ item }) => (
            <ListRow
              initials={(item.name || "?").slice(0, 2).toUpperCase()}
              iconColor={ROLE_COLOR}
              title={item.name || "(no name on file)"}
              subtitle={`${item.email || "no email"}${item.phone ? ` · ${item.phone}` : ""}`}
              onPress={() => router.push({ pathname: "/(admin)/customers/[id]", params: { id: item.id, name: item.name || "" } })}
            />
          )}
          ListEmptyComponent={<Text className="text-muted dark:text-mutedDark text-xs text-center mt-8">No customers match "{query}"</Text>}
        />
      )}
    </View>
  );
}
