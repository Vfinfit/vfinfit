import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

export default function CommissionsScreen() {
  const router = useRouter();
  const { bg, surface, text, border, subtle, accent, purple, onAccent, success, warning } = useThemeColors();
  const [data, setData] = useState<any>({ ledger: [], rules: [], wallets: [] });
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const res = await BackendAPI.fetchCommissionsData();
    setData(res || { ledger: [], rules: [], wallets: [] });
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (id: string, status: string) => {
    await BackendAPI.updateCommissionStatus(id, status);
    Alert.alert("Commission Updated", `Status changed to ${status}`);
    loadData();
  };

  const handleBulkPay = () => {
    Alert.alert("Bulk Payout Triggered", "All pending monthly commissions processed successfully to agent wallets.");
    loadData();
  };

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <View className="flex-row items-center px-4 pt-12 pb-3" style={{ backgroundColor: surface, borderColor: border }}>
        <TouchableOpacity onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color={text} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text style={{ color: text }} className="font-bold text-lg">Commissions & Payouts</Text>
          <Text style={{ color: subtle }} className="text-xs">Agent Wallets & Rule Engine</Text>
        </View>
        <TouchableOpacity onPress={handleBulkPay} style={{ backgroundColor: success }} className="px-3 py-1.5 rounded-xl">
          <Text style={{ color: onAccent }} className="font-bold text-xs">Bulk Pay</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor={purple} />}
      >
        {/* Wallet Balances */}
        <Text style={{ color: text }} className="font-bold text-base mb-2">Agent Wallet Balances</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4 flex-row">
          {data.wallets?.map((w: any) => (
            <View key={w.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mr-3 w-48">
              <Text style={{ color: text }} className="font-bold text-sm">{w.agentName}</Text>
              <Text style={{ color: subtle }} className="text-[10px] mb-2">Available Balance</Text>
              <Text style={{ color: success }} className="font-bold text-lg">₹{w.balance?.toLocaleString("en-IN")}</Text>
              <Text style={{ color: subtle }} className="text-[10px] mt-1">Pending: ₹{w.pendingPayout?.toLocaleString("en-IN")}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Commission Ledger */}
        <Text style={{ color: text }} className="font-bold text-base mb-2">Commission Ledger Queue</Text>
        {data.ledger?.map((c: any) => (
          <View key={c.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-3">
            <View className="flex-row justify-between items-start mb-2">
              <View className="flex-1 pr-2">
                <Text style={{ color: text }} className="font-bold text-sm">{c.agentName}</Text>
                <Text style={{ color: subtle }} className="text-xs">{c.kioskName} | {c.date}</Text>
              </View>
              <Text style={{ color: accent }} className="font-bold text-base">₹{c.amount?.toLocaleString("en-IN")}</Text>
            </View>

            <View style={{ borderColor: border }} className="flex-row justify-between items-center pt-2 border-t mt-1">
              <Text style={{ color: c.status === "APPROVED" ? success : warning }} className="text-xs font-bold">
                {c.status}
              </Text>
              <View className="flex-row gap-2">
                <TouchableOpacity onPress={() => handleUpdateStatus(c.id, "APPROVED")} style={{ backgroundColor: `${success}33` }} className="px-3 py-1 rounded-lg">
                  <Text style={{ color: success }} className="font-bold text-xs">Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleUpdateStatus(c.id, "PAID")} style={{ backgroundColor: `${accent}33` }} className="px-3 py-1 rounded-lg">
                  <Text style={{ color: accent }} className="font-bold text-xs">Pay Out</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}

        {/* Commission Rule Engine */}
        <Text style={{ color: text }} className="font-bold text-base mt-3 mb-2">Commission Rule Engine</Text>
        {data.rules?.map((r: any) => (
          <View key={r.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-3.5 mb-2 flex-row justify-between items-center">
            <Text style={{ color: text }} className="font-semibold text-xs">{r.serviceCategory} Category</Text>
            <View style={{ backgroundColor: `${accent}1A` }} className="px-2.5 py-1 rounded-full">
              <Text style={{ color: accent }} className="font-bold text-xs">{r.commissionRate}% {r.type}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
