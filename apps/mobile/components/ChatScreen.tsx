import { useState, useRef } from "react";
import { View, Text, TextInput, Pressable, FlatList, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "../lib/useThemeColors";
import { ScreenHeader } from "./ScreenHeader";
import { BackendAPI } from "../lib/api";

type Msg = { role: "user" | "assistant"; content: string };

const QUICK_CHIPS = ["Monthly Revenue", "Pending Requests", "Active Kiosks", "Client Dues"];

export function ChatScreen({ title, accentColor }: { title: string; accentColor?: string }) {
  const insets = useSafeAreaInsets();
  const { accent, subtle, surface, border, text, bg, onAccent } = useThemeColors();
  const fill = accentColor || accent;
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Namaste 🙏 I'm FinBot AI — ask me about revenue, client documents, service requests, or agent kiosks." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<FlatList>(null);

  async function handleSend(textToSend?: string) {
    const query = (textToSend || input).trim();
    if (!query || busy) return;
    setInput("");
    const next = [...messages, { role: "user" as const, content: query }];
    setMessages(next);
    setBusy(true);

    try {
      const reply = await BackendAPI.queryFinBot(query);
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "⚠️ Unable to query FinBot right now. Please try again." }]);
    }
    setBusy(false);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ backgroundColor: bg }} className="flex-1">
      <ScreenHeader title={title} subtitle="FinFit AI Intelligent Assistant" accentColor={fill} />

      {/* Quick Action Chips */}
      <View className="px-4 py-2 border-b" style={{ borderColor: border }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
          {QUICK_CHIPS.map((chip, idx) => (
            <Pressable
              key={idx}
              onPress={() => handleSend(chip)}
              style={{ backgroundColor: surface, borderColor: border }}
              className="border px-3 py-1.5 rounded-full mr-2 flex-row items-center gap-1"
            >
              <Ionicons name="sparkles" size={12} color={fill} />
              <Text style={{ color: text }} className="text-xs font-semibold">{chip}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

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
              <Text style={{ color: item.role === "user" ? onAccent : text }} className="text-sm">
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
          <Text style={{ color: subtle }} className="text-xs">FinBot is analyzing CRM metrics...</Text>
        </View>
      )}

      <View
        style={{ paddingBottom: Math.max(insets.bottom, 12) + 76, borderColor: border, backgroundColor: surface }}
        className="flex-row items-center gap-2 px-4 pt-2 border-t"
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask about clients, revenue, requests..."
          placeholderTextColor={subtle}
          style={{ backgroundColor: bg, color: text, borderColor: border }}
          className="flex-1 border rounded-full px-4 py-2.5 text-sm"
          onSubmitEditing={() => handleSend()}
        />
        <Pressable onPress={() => handleSend()} disabled={busy || !input.trim()} style={{ backgroundColor: fill }} className="w-11 h-11 rounded-full items-center justify-center">
          <Ionicons name="send" color={onAccent} size={16} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
