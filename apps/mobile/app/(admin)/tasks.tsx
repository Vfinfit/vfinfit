import { useCallback, useState } from "react";
import { View, Text, FlatList, TextInput, Pressable, ActivityIndicator, Modal } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth-context";
import { useThemeColors } from "../../lib/useThemeColors";
import { ScreenHeader } from "../../components/ScreenHeader";
import { PillButton } from "../../components/PillButton";
import { ListRow } from "../../components/ListRow";
import { HorizontalCardRow } from "../../components/HorizontalCardRow";

const ROLE_COLOR = "#6DA4F8";

type Employee = { id: string; name: string; email: string };
type Task = {
  id: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  createdAt: string;
  assignee: { name: string; email: string } | null;
};

const STATUS_LABEL: Record<string, string> = { todo: "To Do", in_progress: "In Progress", done: "Done" };

export default function AdminTasks() {
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
  const { warning, success, muted, surface2, border, text } = useThemeColors();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const STATUS_COLOR: Record<string, string> = { todo: warning, in_progress: ROLE_COLOR, done: success };

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: taskRows }, { data: emps }] = await Promise.all([
      supabase.from("task").select("id,title,description,status,createdAt,assignee:assignedToUserId(name,email)").order("createdAt", { ascending: false }),
      supabase.from("user").select("id,name,email").eq("role", "AGENT"),
    ]);
    setTasks((taskRows as any) || []);
    setEmployees(emps || []);
    if (!assigneeId && emps && emps.length) setAssigneeId(emps[0].id);
    setLoading(false);
  }, [assigneeId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleAssign() {
    if (!title.trim() || !assigneeId || !profile) return;
    setSubmitting(true);
    const { error } = await supabase.from("task").insert({
      title: title.trim(),
      description: description.trim() || null,
      assignedToUserId: assigneeId,
      assignedByUserId: profile.id,
    });
    setSubmitting(false);
    if (!error) {
      setTitle("");
      setDescription("");
      setModalOpen(false);
      load();
    }
  }

  return (
    <View className="flex-1 bg-bg dark:bg-bgDark">
      <ScreenHeader title="Task Assignment" subtitle={`${tasks.length} tasks`} accentColor={ROLE_COLOR} />
      <View className="px-4 pt-3">
        <PillButton label="+ Assign New Task" onPress={() => setModalOpen(true)} accentColor={ROLE_COLOR} />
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
            <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card px-3">
              <ListRow
                icon="checkbox-outline"
                iconColor={STATUS_COLOR[item.status]}
                title={item.title}
                subtitle={item.description || `Assigned to ${item.assignee?.name || "Unknown"}`}
                statusPill={{ label: STATUS_LABEL[item.status], color: STATUS_COLOR[item.status] }}
              />
            </View>
          )}
          ListEmptyComponent={<Text className="text-muted dark:text-mutedDark text-xs text-center mt-8">No tasks yet. Assign one above.</Text>}
        />
      )}

      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <View className="flex-1 bg-black/70 justify-end">
          <View style={{ paddingBottom: insets.bottom + 20 }} className="bg-surface dark:bg-surfaceDark rounded-t-3xl p-5">
            <Text className="text-text dark:text-textDark text-base font-bold mb-4">Assign New Task</Text>

            <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Follow up on GST filing"
              placeholderTextColor={muted}
              className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 text-text dark:text-textDark text-sm mb-3"
            />

            <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Description (optional)</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="More detail…"
              placeholderTextColor={muted}
              multiline
              numberOfLines={3}
              className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 text-text dark:text-textDark text-sm mb-3"
            />

            <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Assign To</Text>
            <View className="mb-4">
              <HorizontalCardRow>
                {employees.map((e) => (
                  <Pressable
                    key={e.id}
                    onPress={() => setAssigneeId(e.id)}
                    style={{ backgroundColor: assigneeId === e.id ? ROLE_COLOR : surface2, borderColor: assigneeId === e.id ? ROLE_COLOR : border }}
                    className="px-3 py-2 rounded-full border"
                  >
                    <Text style={{ color: assigneeId === e.id ? "#FFFFFF" : text }} className="text-xs font-semibold">
                      {e.name}
                    </Text>
                  </Pressable>
                ))}
                {employees.length === 0 && <Text className="text-muted dark:text-mutedDark text-xs">No AGENT-role staff found.</Text>}
              </HorizontalCardRow>
            </View>

            <View className="flex-row gap-2">
              <View className="flex-1">
                <PillButton label="Cancel" variant="secondary" onPress={() => setModalOpen(false)} />
              </View>
              <View className="flex-1">
                <PillButton label="Assign" onPress={handleAssign} busy={submitting} disabled={!title.trim() || !assigneeId} accentColor={ROLE_COLOR} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
