import { useState } from "react";
import { Modal, View, Text, TextInput, Pressable } from "react-native";
import { supabase } from "../lib/supabase";
import { useThemeColors } from "../lib/useThemeColors";
import { PillButton } from "./PillButton";

type Source = "SELF" | "AGENT";

export function AddCustomerModal({
  visible,
  onClose,
  onCreated,
  accentColor,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
  accentColor?: string;
}) {
  const { muted, accent, mode } = useThemeColors();
  const fill = accentColor || accent;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState<Source>("SELF");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setName("");
    setEmail("");
    setPhone("");
    setSource("SELF");
    setError("");
  }

  async function submit() {
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: err } = await supabase.from("customer").insert({
      name: name.trim(),
      email: email.trim() || null,
      phone: phone.trim() || null,
      referralSource: source,
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    reset();
    onCreated();
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 items-center justify-center px-6">
        <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-5 w-full">
          <Text className="text-text dark:text-textDark text-base font-bold mb-4">Add New Customer</Text>

          {error ? <Text className="text-danger dark:text-dangerDark text-xs mb-3">{error}</Text> : null}

          <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Full name"
            placeholderTextColor={muted}
            className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 text-text dark:text-textDark text-sm mb-3"
          />

          <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="email@example.com"
            placeholderTextColor={muted}
            autoCapitalize="none"
            keyboardType="email-address"
            className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 text-text dark:text-textDark text-sm mb-3"
          />

          <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Phone</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="10-digit mobile"
            placeholderTextColor={muted}
            keyboardType="phone-pad"
            className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-2.5 text-text dark:text-textDark text-sm mb-3"
          />

          <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Source</Text>
          <View className="flex-row bg-surface2 dark:bg-surface2Dark p-1 rounded-xl border border-border dark:border-borderDark mb-4">
            {(["SELF", "AGENT"] as Source[]).map((s) => (
              <Pressable
                key={s}
                onPress={() => setSource(s)}
                style={source === s ? { backgroundColor: fill } : undefined}
                className="flex-1 py-2 rounded-lg items-center"
              >
                <Text style={source === s ? { color: mode === "light" ? "#FFFFFF" : "#0A0A0A" } : undefined} className={source === s ? "text-xs font-bold" : "text-xs font-bold text-subtle dark:text-subtleDark"}>
                  {s === "SELF" ? "Direct / Self" : "Agent Referral"}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="flex-row gap-2">
            <View className="flex-1">
              <PillButton label="Cancel" variant="secondary" onPress={() => { reset(); onClose(); }} />
            </View>
            <View className="flex-1">
              <PillButton label="Create" onPress={submit} busy={busy} accentColor={fill} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
