import { useCallback, useState } from "react";
import { View, Text, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth-context";
import { ScreenHeader } from "../../components/ScreenHeader";
import { GradientHeroCard } from "../../components/GradientHeroCard";
import { QuickMenuGrid } from "../../components/QuickMenuGrid";

const ROLE_COLOR = "#4BB279";

export default function KioskOverview() {
  const { profile } = useAuth();
  const router = useRouter();
  const [openTasks, setOpenTasks] = useState(0);
  const [doneTasks, setDoneTasks] = useState(0);
  const [reportedToday, setReportedToday] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const today = new Date().toISOString().slice(0, 10);
    const [{ data: tasks }, { data: report }] = await Promise.all([
      supabase.from("task").select("status").eq("assignedToUserId", profile.id),
      supabase.from("daily_progress_report").select("id").eq("employeeUserId", profile.id).eq("reportDate", today).limit(1),
    ]);
    setOpenTasks((tasks || []).filter((t) => t.status !== "done").length);
    setDoneTasks((tasks || []).filter((t) => t.status === "done").length);
    setReportedToday(!!(report && report.length));
    setLoading(false);
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View className="flex-1 bg-bg dark:bg-bgDark">
      <ScreenHeader title={`Hello, ${profile?.name || "there"}!`} subtitle="Kiosk Workstation" accentColor={ROLE_COLOR} />
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={ROLE_COLOR} />}
      >
        {loading ? (
          <ActivityIndicator color={ROLE_COLOR} className="mt-10" />
        ) : (
          <>
            <GradientHeroCard label="Completed Tasks" value={String(doneTasks)} onPress={() => router.push("/(kiosk)/tasks")} />

            <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-4 mt-4">
              <Text className="text-muted dark:text-mutedDark text-[11px]">Open Tasks</Text>
              <Text className="text-text dark:text-textDark text-xl font-bold mt-1">{openTasks}</Text>
            </View>

            <View className={`rounded-card p-4 border mt-4 ${reportedToday ? "bg-success/10 dark:bg-successDark/10 border-success/30 dark:border-successDark/30" : "bg-warning/10 dark:bg-warningDark/10 border-warning/30 dark:border-warningDark/30"}`}>
              <Text className={`text-sm font-bold ${reportedToday ? "text-successText dark:text-successTextDark" : "text-warning dark:text-warningDark"}`}>
                {reportedToday ? "✓ Today's progress report submitted" : "⚠ No progress report submitted today yet"}
              </Text>
              <Text className="text-muted dark:text-mutedDark text-xs mt-1">Go to the Tasks tab to submit today's report.</Text>
            </View>

            <Text className="text-text dark:text-textDark text-sm font-bold mt-5 mb-2">Quick Actions</Text>
            <QuickMenuGrid
              accentColor={ROLE_COLOR}
              items={[
                { key: "tasks", label: "My Tasks", icon: "checkbox-outline", onPress: () => router.push("/(kiosk)/tasks") },
                { key: "customers", label: "Customers", icon: "people-outline", onPress: () => router.push("/(kiosk)/customers") },
                { key: "chat", label: "Ask FinBot", icon: "chatbubble-ellipses-outline", onPress: () => router.push("/(kiosk)/chat") },
              ]}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}
