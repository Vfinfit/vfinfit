import { useState } from "react";
import { View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { Redirect } from "expo-router";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth-context";
import { useThemeColors } from "../lib/useThemeColors";
import { PillButton } from "../components/PillButton";

type Mode = "staff" | "client";

export default function Login() {
  const { session } = useAuth();
  const { muted, subtle, accentStrong, onAccent } = useThemeColors();
  const [mode, setMode] = useState<Mode>("staff");

  // staff (password)
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPass, setStaffPass] = useState("");

  // client (OTP)
  const [clientEmail, setClientEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (session) return <Redirect href="/" />;

  async function handleStaffLogin() {
    setError("");
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: staffEmail.trim(), password: staffPass });
    setBusy(false);
    if (err) setError(err.message);
  }

  async function handleSendOtp() {
    setError("");
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithOtp({ email: clientEmail.trim() });
    setBusy(false);
    if (err) setError(err.message);
    else setOtpSent(true);
  }

  async function handleVerifyOtp() {
    setError("");
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({ email: clientEmail.trim(), token: otpCode.trim(), type: "email" });
    setBusy(false);
    if (err) setError(err.message);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-bg dark:bg-bgDark">
      <ScrollView contentContainerClassName="flex-1 justify-center px-6 py-12">
        <View className="items-center mb-8">
          <View className="w-14 h-14 rounded-2xl bg-accentSoft dark:bg-accentSoftDark items-center justify-center mb-3 border border-accent/20 dark:border-accentDark/20">
            <Text className="text-accent dark:text-accentDark text-2xl">🛡️</Text>
          </View>
          <Text className="text-text dark:text-textDark text-xl font-bold">Mr Finfit</Text>
          <Text className="text-muted dark:text-mutedDark text-xs mt-1">Finance Fit. Business Hit.</Text>
        </View>

        <View className="flex-row bg-surface2 dark:bg-surface2Dark p-1 rounded-full border border-border dark:border-borderDark mb-5">
          <Pressable
            onPress={() => setMode("staff")}
            style={mode === "staff" ? { backgroundColor: accentStrong } : undefined}
            className="flex-1 py-2.5 px-2 rounded-full items-center"
          >
            <Text
              numberOfLines={1}
              style={{ color: mode === "staff" ? onAccent : subtle }}
              className="text-xs font-bold"
            >
              Admin / Kiosk
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode("client")}
            style={mode === "client" ? { backgroundColor: accentStrong } : undefined}
            className="flex-1 py-2.5 px-2 rounded-full items-center"
          >
            <Text
              numberOfLines={1}
              style={{ color: mode === "client" ? onAccent : subtle }}
              className="text-xs font-bold"
            >
              Client Portal
            </Text>
          </Pressable>
        </View>

        {error ? <Text className="text-danger dark:text-dangerDark text-xs mb-3 text-center">{error}</Text> : null}

        {mode === "staff" ? (
          <View className="space-y-3">
            <View>
              <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Staff Email</Text>
              <TextInput
                value={staffEmail}
                onChangeText={setStaffEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="admin@finfit.io"
                placeholderTextColor={muted}
                className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-3 text-text dark:text-textDark text-sm"
              />
            </View>
            <View>
              <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Password</Text>
              <TextInput
                value={staffPass}
                onChangeText={setStaffPass}
                secureTextEntry
                placeholder="••••••••"
                placeholderTextColor={muted}
                className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-3 text-text dark:text-textDark text-sm"
              />
            </View>
            <View className="mt-2">
              <PillButton label="Sign In to Dashboard" onPress={handleStaffLogin} busy={busy} />
            </View>
          </View>
        ) : !otpSent ? (
          <View className="space-y-3">
            <View>
              <Text className="text-subtle dark:text-subtleDark text-xs mb-1">Email Address</Text>
              <TextInput
                value={clientEmail}
                onChangeText={setClientEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="you@example.com"
                placeholderTextColor={muted}
                className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-3 text-text dark:text-textDark text-sm"
              />
            </View>
            <View className="mt-2">
              <PillButton label="Send OTP" onPress={handleSendOtp} busy={busy} />
            </View>
          </View>
        ) : (
          <View className="space-y-3">
            <Text className="text-accent dark:text-accentDark text-xs text-center">Code sent to {clientEmail}</Text>
            <TextInput
              value={otpCode}
              onChangeText={setOtpCode}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="Code from email"
              placeholderTextColor={muted}
              className="bg-surface2 dark:bg-surface2Dark border border-border dark:border-borderDark rounded-xl px-3 py-4 text-text dark:text-textDark text-center text-lg font-bold tracking-widest"
            />
            <View className="mt-2">
              <PillButton label="Verify & Continue" onPress={handleVerifyOtp} busy={busy} />
            </View>
            <Pressable onPress={() => setOtpSent(false)}>
              <Text className="text-muted dark:text-mutedDark text-xs text-center mt-2">← Change email</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
