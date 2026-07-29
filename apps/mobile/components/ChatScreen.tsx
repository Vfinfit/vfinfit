import { useState, useRef } from "react";
import { View, Text, TextInput, Pressable, FlatList, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { FINBOT_API } from "../lib/supabase";
import { useAuth } from "../lib/auth-context";
import { useThemeColors } from "../lib/useThemeColors";
import { ScreenHeader } from "./ScreenHeader";

type Msg = { role: "user" | "assistant"; content: string };

export function ChatScreen({ title, accentColor }: { title: string; accentColor?: string }) {
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const { accent, muted, surface, border, text, mode } = useThemeColors();
  const fill = accentColor || accent;
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Namaste 🙏 I'm FinBot — ask me about any client, their documents, service requests, or revenue." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<FlatList>(null);

  async function send() {
    const query = input.trim();
    if (!query || busy) return;
    setInput("");
    const next = [...messages, { role: "user" as const, content: query }];
    setMessages(next);
    setBusy(true);

    try {
      const token = session?.access_token;
      const res = await fetch(`${FINBOT_API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages: next.slice(-20) }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok || !d || d.error || !d.reply) {
        setMessages((m) => [...m, { role: "assistant", content: `⚠️ ${d?.error || "Couldn't reach FinBot — try again."}` }]);
      } else {
        setMessages((m) => [...m, { role: "assistant", content: d.reply }]);
      }
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "⚠️ Network error reaching FinBot." }]);
    }
    setBusy(false);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-bg dark:bg-bgDark">
      <ScreenHeader title={title} subtitle="Mr Finfit CEO Assistant" accentColor={fill} />
      <FlatList
        ref={listRef}
        className="flex-1 px-4"
        data={messages}
        keyExtractor={(_, i) => String(i)}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => (
          <View className={`my-1.5 max-w-[85%] ${item.role === "user" ? "self-end" : "self-start"}`}>
            <View
              style={item.role === "user" ? { backgroundColor: fill } : { backgroundColor: surface, borderColor: border, borderWidth: 1 }}
              className="rounded-2xl px-3.5 py-2.5"
            >
              <Text style={{ color: item.role === "user" ? (mode === "light" ? "#FFFFFF" : "#0A0A0A") : text }} className="text-sm">
                {item.content}
              </Text>
            </View>
          </View>
        )}
        contentContainerStyle={{ paddingVertical: 12, paddingBottom: 100 }}
      />
      {busy && (
        <View className="px-4 pb-1 flex-row items-center gap-2">
          <ActivityIndicator size="small" color={fill} />
          <Text className="text-muted dark:text-mutedDark text-xs">FinBot is thinking…</Text>
        </View>
      )}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 12) + 76 }}
        className="flex-row items-center gap-2 px-4 pt-2 border-t border-border dark:border-borderDark"
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask about a client, revenue, documents…"
          placeholderTextColor={muted}
          className="flex-1 bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-full px-4 py-3 text-text dark:text-textDark text-sm"
          onSubmitEditing={send}
        />
        <Pressable onPress={send} disabled={busy || !input.trim()} style={{ backgroundColor: fill }} className="w-11 h-11 rounded-full items-center justify-center">
          <Ionicons name="arrow-up" color={mode === "light" ? "#FFFFFF" : "#0A0A0A"} size={18} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
