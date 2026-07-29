import { useState } from "react";
import { Modal, View, Text, Pressable, ScrollView } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { getOrCreateGeneralServiceRequest, uploadCustomerDocument } from "../lib/storage";
import { useThemeColors } from "../lib/useThemeColors";
import { PillButton } from "./PillButton";

type Target = { id: string; label: string; status: string };

export function UploadDocumentModal({
  visible,
  onClose,
  onUploaded,
  customerId,
  targets,
  accentColor,
}: {
  visible: boolean;
  onClose: () => void;
  onUploaded: () => void;
  customerId: string;
  targets: Target[];
  accentColor?: string;
}) {
  const { muted, text, accent, border, surface2 } = useThemeColors();
  const fill = accentColor || accent;
  const [selected, setSelected] = useState<string>("__general__");
  const [file, setFile] = useState<{ uri: string; name: string; mimeType: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setSelected("__general__");
    setFile(null);
    setError("");
  }

  async function pickFile() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ["image/jpeg", "image/png", "application/pdf"],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    setFile({ uri: a.uri, name: a.name || "document", mimeType: a.mimeType || "application/octet-stream" });
  }

  async function submit() {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    setBusy(true);
    setError("");

    let serviceRequestId = selected;
    if (selected === "__general__") {
      const general = await getOrCreateGeneralServiceRequest(customerId);
      if (!general) {
        setBusy(false);
        setError(`Couldn't set up a general request — "General Document Upload" service is missing.`);
        return;
      }
      serviceRequestId = general.id;
    }

    const result = await uploadCustomerDocument({
      customerId,
      serviceRequestId,
      uri: file.uri,
      fileName: file.name,
      mimeType: file.mimeType,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    reset();
    onUploaded();
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 items-center justify-center px-6">
        <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-5 w-full max-h-[80%]">
          <Text className="text-text dark:text-textDark text-base font-bold mb-4">Upload Document on Customer's Behalf</Text>

          {error ? <Text className="text-danger dark:text-dangerDark text-xs mb-3">{error}</Text> : null}

          <Text className="text-subtle dark:text-subtleDark text-xs mb-1">File</Text>
          <Pressable onPress={pickFile} className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-3 mb-3 flex-row items-center justify-between">
            <Text style={{ color: file ? text : muted }} className="text-sm flex-1 mr-2" numberOfLines={1}>
              {file ? file.name : "Choose JPG, PNG or PDF…"}
            </Text>
            <Text className="text-xs font-bold" style={{ color: fill }}>
              Browse
            </Text>
          </Pressable>

          <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Attach to</Text>
          <ScrollView className="max-h-48 mb-4" nestedScrollEnabled>
            <Pressable
              onPress={() => setSelected("__general__")}
              style={{ backgroundColor: surface2, borderColor: selected === "__general__" ? fill : border }}
              className="rounded-xl px-3 py-2.5 mb-1.5 border"
            >
              <Text className="text-text dark:text-textDark text-sm">General (no specific request)</Text>
            </Pressable>
            {targets.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setSelected(t.id)}
                style={{ backgroundColor: surface2, borderColor: selected === t.id ? fill : border }}
                className="rounded-xl px-3 py-2.5 mb-1.5 border"
              >
                <Text className="text-text dark:text-textDark text-sm">{t.label}</Text>
                <Text className="text-muted dark:text-mutedDark text-xs mt-0.5">{t.status}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View className="flex-row gap-2">
            <View className="flex-1">
              <PillButton label="Cancel" variant="secondary" onPress={() => { reset(); onClose(); }} />
            </View>
            <View className="flex-1">
              <PillButton label="Upload" onPress={submit} busy={busy} accentColor={fill} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
