import { useCallback, useState } from "react";
import { View, Text, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth-context";
import { useThemeColors } from "../../lib/useThemeColors";
import { ScreenHeader } from "../../components/ScreenHeader";
import { GradientHeroCard } from "../../components/GradientHeroCard";
import { DonutChart } from "../../components/DonutChart";
import { QuickMenuGrid } from "../../components/QuickMenuGrid";
import { ListRow } from "../../components/ListRow";

const ROLE_COLOR = "#6DA4F8";

type Overview = { totalCustomers: number; openRequests: number; totalBilled: number; totalCollected: number };
type StatusCounts = { open: number; completed: number; closed: number };
type RecentRequest = { id: string; status: string; createdAt: string; customer: { name: string | null } | null; service: { name: string | null } | null };

const OPEN_STATUSES = ["PENDING", "IN_REVIEW", "DOCUMENTS_REQUIRED", "PROCESSING"];

export default function AdminOverview() {
  const { profile } = useAuth();
  const router = useRouter();
  const { success, danger, warning, surface2 } = useThemeColors();
  const [data, setData] = useState<Overview | null>(null);
  const [statusCounts, setStatusCounts] = useState<StatusCounts>({ open: 0, completed: 0, closed: 0 });
  const [recent, setRecent] = useState<RecentRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ count: customerCount }, { data: requests }, { data: payments }, { data: recentRows }] = await Promise.all([
      supabase.from("customer").select("id", { count: "exact", head: true }),
      supabase.from("service_request").select("status"),
      supabase.from("payment").select("totalAmount, status"),
      supabase
        .from("service_request")
        .select("id,status,createdAt,customer:customerId(name),service:serviceId(name)")
        .order("createdAt", { ascending: false })
        .limit(5),
    ]);

    const openRequests = (requests || []).filter((r) => OPEN_STATUSES.includes(r.status)).length;
    const completed = (requests || []).filter((r) => r.status === "COMPLETED").length;
    const closed = (requests || []).filter((r) => r.status === "REJECTED" || r.status === "CANCELLED").length;
    const totalBilled = (payments || []).reduce((s, p) => s + Number(p.totalAmount || 0), 0);
    const totalCollected = (payments || []).filter((p) => p.status === "COMPLETED").reduce((s, p) => s + Number(p.totalAmount || 0), 0);

    setData({ totalCustomers: customerCount || 0, openRequests, totalBilled, totalCollected });
    setStatusCounts({ open: openRequests, completed, closed });
    setRecent((recentRows as any) || []);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const statusPillColor: Record<string, string> = {
    PENDING: warning, IN_REVIEW: ROLE_COLOR, DOCUMENTS_REQUIRED: warning, PROCESSING: ROLE_COLOR,
    COMPLETED: success, REJECTED: danger, CANCELLED: danger,
  };

  return (
    <View className="flex-1 bg-bg dark:bg-bgDark">
      <ScreenHeader title={`Hello, ${profile?.name || "Admin"}!`} subtitle="Admin Dashboard" notifications accentColor={ROLE_COLOR} />
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={ROLE_COLOR} />}
      >
        {loading && !data ? (
          <ActivityIndicator color={ROLE_COLOR} className="mt-10" />
        ) : (
          <>
            <GradientHeroCard label="Total Collected" value={`₹${(data?.totalCollected ?? 0).toLocaleString("en-IN")}`} onPress={() => router.push("/(admin)/customers")} />

            <View className="flex-row gap-3 mt-4">
              <View className="flex-1 bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-4">
                <Text className="text-muted dark:text-mutedDark text-[11px]">Total Customers</Text>
                <Text className="text-text dark:text-textDark text-xl font-bold mt-1">{data?.totalCustomers ?? 0}</Text>
              </View>
              <View className="flex-1 bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-4">
                <Text className="text-muted dark:text-mutedDark text-[11px]">Total Billed</Text>
                <Text className="text-text dark:text-textDark text-xl font-bold mt-1">₹{(data?.totalBilled ?? 0).toLocaleString("en-IN")}</Text>
              </View>
            </View>

            <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-4 mt-4 items-center">
              <Text className="text-text dark:text-textDark text-sm font-bold self-start mb-3">Service Requests</Text>
              <DonutChart
                centerValue={String(statusCounts.open + statusCounts.completed + statusCounts.closed)}
                centerCaption="Total"
                segments={[
                  { label: "Open", value: statusCounts.open, color: warning },
                  { label: "Completed", value: statusCounts.completed, color: success },
                  { label: "Closed", value: statusCounts.closed, color: danger },
                ]}
              />
              <View className="flex-row gap-4 mt-4">
                {[
                  { label: "Open", color: warning },
                  { label: "Completed", color: success },
                  { label: "Closed", color: danger },
                ].map((l) => (
                  <View key={l.label} className="flex-row items-center gap-1.5">
                    <View style={{ backgroundColor: l.color }} className="w-2 h-2 rounded-full" />
                    <Text className="text-subtle dark:text-subtleDark text-[11px]">{l.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            <Text className="text-text dark:text-textDark text-sm font-bold mt-5 mb-2">Quick Actions</Text>
            <QuickMenuGrid
              accentColor={ROLE_COLOR}
              items={[
                { key: "customers", label: "Customers", icon: "people-outline", onPress: () => router.push("/(admin)/customers") },
                { key: "tasks", label: "Assign Task", icon: "checkbox-outline", onPress: () => router.push("/(admin)/tasks") },
                { key: "chat", label: "Ask FinBot", icon: "chatbubble-ellipses-outline", onPress: () => router.push("/(admin)/chat") },
              ]}
            />

            <Text className="text-text dark:text-textDark text-sm font-bold mt-5 mb-1">Recent Requests</Text>
            <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card px-4">
              {recent.length === 0 ? (
                <Text className="text-muted dark:text-mutedDark text-xs py-4">No service requests yet.</Text>
              ) : (
                recent.map((r, i) => (
                  <View key={r.id} style={i > 0 ? { borderTopWidth: 1, borderTopColor: surface2 } : undefined}>
                    <ListRow
                      icon="document-text-outline"
                      iconColor={ROLE_COLOR}
                      title={r.service?.name || "Service"}
                      subtitle={r.customer?.name || "Customer"}
                      statusPill={{ label: r.status, color: statusPillColor[r.status] || warning }}
                    />
                  </View>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
