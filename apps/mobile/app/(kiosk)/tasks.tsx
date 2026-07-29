import { useCallback, useState } from "react";
import { View, Text, FlatList, Pressable, ActivityIndicator, Modal, TextInput } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as DocumentPicker from "expo-document-picker";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth-context";
import { useThemeColors } from "../../lib/useThemeColors";
import { ScreenHeader } from "../../components/ScreenHeader";
import { PillButton } from "../../components/PillButton";
import { ListRow } from "../../components/ListRow";
import { HorizontalCardRow } from "../../components/HorizontalCardRow";

const ROLE_COLOR = "#4BB279";

type Task = { id: string; title: string; description: string | null; status: "todo" | "in_progress" | "done"; createdAt: string };

const NEXT_STATUS: Record<Task["status"], Task["status"]> = { todo: "in_progress", in_progress: "done", done: "todo" };
const STATUS_LABEL: Record<string, string> = { todo: "To Do", in_progress: "In Progress", done: "Done" };

export default function KioskTasks() {
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
  const { warning, success, muted, surface2, border, text, accent } = useThemeColors();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [summary, setSummary] = useState("");
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const STATUS_COLOR: Record<string, string> = { todo: warning, in_progress: accent, done: success };

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const { data } = await supabase.from("task").select("id,title,description,status,createdAt").eq("assignedToUserId", profile.id).order("createdAt", { ascending: false });
    setTasks(data || []);
    setLoading(false);
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function cycleStatus(task: Task) {
    const nextStatus = NEXT_STATUS[task.status];
    setTasks((t) => t.map((x) => (x.id === task.id ? { ...x, status: nextStatus } : x)));
    await supabase.from("task").update({ status: nextStatus, updatedAt: new Date().toISOString() }).eq("id", task.id);
  }

  async function pickAttachment() {
    const res = await DocumentPicker.getDocumentAsync({ type: ["image/*", "application/pdf"], copyToCacheDirectory: true });
    if (!res.canceled && res.assets?.[0]) setAttachment(res.assets[0]);
  }

  async function submitReport() {
    if (!profile || !summary.trim()) return;
    setSubmitting(true);
    let attachmentUrl: string | null = null;

    if (attachment) {
      const response = await fetch(attachment.uri);
      const blob = await response.blob();
      const path = `${profile.id}/${Date.now()}_${attachment.name}`;
      const { error: upErr } = await supabase.storage.from("progress-reports").upload(path, blob, {
        contentType: attachment.mimeType || "application/octet-stream",
      });
      if (!upErr) attachmentUrl = path;
    }

    const { error } = await supabase.from("daily_progress_report").upsert(
      {
        employeeUserId: profile.id,
        taskId: linkedTaskId,
        reportDate: new Date().toISOString().slice(0, 10),
        summary: summary.trim(),
        attachmentUrl,
        updatedAt: new Date().toISOString(),
      },
      { onConflict: "employeeUserId,reportDate,taskId" }
    );

    setSubmitting(false);
    if (!error) {
      setSummary("");
      setAttachment(null);
      setLinkedTaskId(null);
      setReportOpen(false);
    }
  }

  return (
    <View className="flex-1 bg-bg dark:bg-bgDark">
      <ScreenHeader title="My Tasks" subtitle={`${tasks.length} assigned`} accentColor={ROLE_COLOR} />
      <View className="px-4 pt-3">
        <PillButton label="Submit Today's Progress Report" onPress={() => setReportOpen(true)} accentColor={success} />
      </View>

      {loading ? (
        <ActivityIndicator color={ROLE_COLOR} className="mt-10" />
      ) : (
        <FlatList
          className="flex-1 px-4 mt-3"
          data={tasks}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ paddingBottom: 120 }}
          ItemSeparatorComponent={() => <View className="h-2" />}
          renderItem={({ item }) => (
            <Pressable onPress={() => cycleStatus(item)} className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card px-3">
              <ListRow
                icon="checkbox-outline"
                iconColor={STATUS_COLOR[item.status]}
                title={item.title}
                subtitle={item.description || "Tap to advance status →"}
                statusPill={{ label: STATUS_LABEL[item.status], color: STATUS_COLOR[item.status] }}
              />
            </Pressable>
          )}
          ListEmptyComponent={<Text className="text-muted dark:text-mutedDark text-xs text-center mt-8">No tasks assigned yet.</Text>}
        />
      )}

      <Modal visible={reportOpen} animationType="slide" transparent onRequestClose={() => setReportOpen(false)}>
        <View className="flex-1 bg-black/70 justify-end">
          <View style={{ paddingBottom: insets.bottom + 20 }} className="bg-surface dark:bg-surfaceDark rounded-t-3xl p-5">
            <Text className="text-text dark:text-textDark text-base font-bold mb-4">Today's Progress Report</Text>

            <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Summary of work done</Text>
            <TextInput
              value={summary}
              onChangeText={setSummary}
              placeholder="What did you work on today?"
              placeholderTextColor={muted}
              multiline
              numberOfLines={4}
              className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 text-text dark:text-textDark text-sm mb-3"
            />

            {tasks.length > 0 && (
              <>
                <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Link to a task (optional)</Text>
                <View className="mb-3">
                  <HorizontalCardRow>
                    <Pressable
                      onPress={() => setLinkedTaskId(null)}
                      style={{ backgroundColor: !linkedTaskId ? ROLE_COLOR : surface2, borderColor: !linkedTaskId ? ROLE_COLOR : border }}
                      className="px-3 py-2 rounded-full border"
                    >
                      <Text style={{ color: !linkedTaskId ? "#FFFFFF" : text }} className="text-xs font-semibold">General</Text>
                    </Pressable>
                    {tasks.map((t) => (
                      <Pressable
                        key={t.id}
                        onPress={() => setLinkedTaskId(t.id)}
                        style={{ backgroundColor: linkedTaskId === t.id ? ROLE_COLOR : surface2, borderColor: linkedTaskId === t.id ? ROLE_COLOR : border }}
                        className="px-3 py-2 rounded-full border"
                      >
                        <Text style={{ color: linkedTaskId === t.id ? "#FFFFFF" : text }} className="text-xs font-semibold">{t.title}</Text>
                      </Pressable>
                    ))}
                  </HorizontalCardRow>
                </View>
              </>
            )}

            <Pressable
              onPress={pickAttachment}
              className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 mb-4 flex-row items-center justify-between"
            >
              <Text className="text-text dark:text-textDark text-xs flex-1 mr-2" numberOfLines={1}>
                {attachment ? attachment.name : "Attach photo/PDF (optional)"}
              </Text>
              <Text style={{ color: ROLE_COLOR }} className="text-xs font-bold">
                {attachment ? "Change" : "Attach"}
              </Text>
            </Pressable>

            <View className="flex-row gap-2">
              <View className="flex-1">
                <PillButton label="Cancel" variant="secondary" onPress={() => setReportOpen(false)} />
              </View>
              <View className="flex-1">
                <PillButton label="Submit" onPress={submitReport} busy={submitting} disabled={!summary.trim()} accentColor={success} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
