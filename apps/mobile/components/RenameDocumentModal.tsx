import { useEffect, useState } from "react";
import { Modal, View, Text, TextInput } from "react-native";
import { renameDocument } from "../lib/storage";
import { useThemeColors } from "../lib/useThemeColors";
import { PillButton } from "./PillButton";

export function RenameDocumentModal({
  visible,
  onClose,
  onRenamed,
  fieldValueId,
  currentName,
  accentColor,
}: {
  visible: boolean;
  onClose: () => void;
  onRenamed: () => void;
  fieldValueId: string | null;
  currentName: string;
  accentColor?: string;
}) {
  const { muted, accent } = useThemeColors();
  const fill = accentColor || accent;
  const [name, setName] = useState(currentName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setName(currentName);
    setError("");
  }, [currentName, visible]);

  async function submit() {
    if (!fieldValueId || !name.trim()) return;
    setBusy(true);
    setError("");
    const ok = await renameDocument(fieldValueId, name.trim());
    setBusy(false);
    if (!ok) {
      setError("Couldn't rename that document.");
      return;
    }
    onRenamed();
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 items-center justify-center px-6">
        <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-5 w-full">
          <Text className="text-text dark:text-textDark text-base font-bold mb-4">Rename Document</Text>

          {error ? <Text className="text-danger dark:text-dangerDark text-xs mb-3">{error}</Text> : null}

          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="File name"
            placeholderTextColor={muted}
            className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 text-text dark:text-textDark text-sm mb-4"
            autoFocus
          />

          <View className="flex-row gap-2">
            <View className="flex-1">
              <PillButton label="Cancel" variant="secondary" onPress={onClose} />
            </View>
            <View className="flex-1">
              <PillButton label="Save" onPress={submit} busy={busy} disabled={!name.trim()} accentColor={fill} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
