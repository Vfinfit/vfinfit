import { useCallback, useState } from "react";
import { View, Text, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { useFocusEffect } from "expo-router";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth-context";
import { useThemeColors } from "../../lib/useThemeColors";
import { ScreenHeader } from "../../components/ScreenHeader";
import { ListRow } from "../../components/ListRow";

const ROLE_COLOR = "#FB8222";

type Req = { id: string; status: string; notes: string | null; createdAt: string; service: { name: string } | null };

export default function CustomerRequests() {
  const { profile } = useAuth();
  const { warning, accent, success, danger, muted } = useThemeColors();
  const [requests, setRequests] = useState<Req[]>([]);
  const [loading, setLoading] = useState(true);

  const STATUS_COLOR: Record<string, string> = {
    PENDING: warning, IN_REVIEW: accent, DOCUMENTS_REQUIRED: warning, PROCESSING: accent,
    COMPLETED: success, REJECTED: danger, CANCELLED: muted,
  };

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const { data: cust } = await supabase.from("customer").select("id").eq("userId", profile.id);
    const customerIds = (cust || []).map((c) => c.id);
    if (customerIds.length === 0) {
      setRequests([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("service_request")
      .select("id,status,notes,createdAt,service:serviceId(name)")
      .in("customerId", customerIds)
      .order("createdAt", { ascending: false });
    setRequests((data as any) || []);
    setLoading(false);
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View className="flex-1 bg-bg dark:bg-bgDark">
      <ScreenHeader title="My Requests" subtitle={`${requests.length} total`} accentColor={ROLE_COLOR} />
      {loading ? (
        <ActivityIndicator color={ROLE_COLOR} className="mt-10" />
      ) : (
        <FlatList
          className="flex-1 px-4 pt-4"
          data={requests}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ paddingBottom: 120 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={ROLE_COLOR} />}
          ItemSeparatorComponent={() => <View className="h-2" />}
          renderItem={({ item }) => (
            <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card px-3">
              <ListRow
                icon="document-text-outline"
                iconColor={ROLE_COLOR}
                title={item.service?.name || "Service"}
                subtitle={item.notes || `Applied ${item.createdAt?.slice(0, 10)}`}
                statusPill={{ label: item.status.replace("_", " "), color: STATUS_COLOR[item.status] || muted }}
              />
            </View>
          )}
          ListEmptyComponent={<Text className="text-muted dark:text-mutedDark text-xs text-center mt-8">No applications yet — check the Services tab.</Text>}
        />
      )}
    </View>
  );
}
