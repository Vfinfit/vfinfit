import { useCallback, useState } from "react";
import { View, Text, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuth } from "../../lib/auth-context";
import { useThemeColors, useRoleColor } from "../../lib/useThemeColors";
import { ScreenHeader } from "../../components/ScreenHeader";
import { ListRow } from "../../components/ListRow";
import { BackendAPI } from "../../lib/api";

type Req = { id: string; status: string; notes: string | null; createdAt: string; service: { name: string } | null };

export default function CustomerRequests() {
  const { profile } = useAuth();
  const { warning, accent, success, danger, muted } = useThemeColors();
  const ROLE_COLOR = useRoleColor("customer");
  const [requests, setRequests] = useState<Req[]>([]);
  const [loading, setLoading] = useState(true);

  const STATUS_COLOR: Record<string, string> = {
    PENDING: warning,
    IN_REVIEW: accent,
    DOCUMENTS_REQUIRED: warning,
    PROCESSING: accent,
    COMPLETED: success,
    REJECTED: danger,
    CANCELLED: muted,
  };

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    // Fetch customer record first to get the ID, then requests.
    // In a live environment, fetchRequests can be filtered by customerId on the backend.
    const custRes = await BackendAPI.fetchCustomers({ search: profile.email });
    const matched = custRes.items?.find((c: any) => c.email === profile.email);

    if (!matched) {
      setRequests([]);
      setLoading(false);
      return;
    }

    const data = await BackendAPI.fetchRequests();
    // Filter locally if backend doesn't support filtering by customer yet in mock mode
    const filtered = (data || []).filter((r: any) => r.customerEmail === profile.email);
    setRequests(filtered as any);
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
