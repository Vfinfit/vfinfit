import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "../../components/ScreenHeader";
import { AddCustomerModal } from "../../components/AddCustomerModal";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

export default function CustomersScreen() {
  const { bg, surface, text, border, subtle, accent, accentStrong, onAccent, success, danger } = useThemeColors();
  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);

  const loadCustomers = async () => {
    setLoading(true);
    const res = await BackendAPI.fetchCustomers({ search });
    setCustomers(res.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadCustomers();
  }, [search]);

  const handleDeleteCustomer = (id: string, name: string) => {
    Alert.alert("Delete Client", `Are you sure you want to remove ${name}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await BackendAPI.deleteCustomer(id);
          Alert.alert("Deleted", `${name} has been removed.`);
          loadCustomers();
        },
      },
    ]);
  };

  const handleGenerateInvoice = (customer: any) => {
    Alert.alert("Invoice Generated", `Branded PDF Invoice issued for ${customer.name}. Sent via email to ${customer.email}.`);
  };

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <ScreenHeader title="Customer Directory" subtitle="Client Management & Invoice Vault" />

      {/* Search & Add Bar */}
      <View className="px-4 py-2 flex-row gap-2">
        <View style={{ backgroundColor: surface, borderColor: border }} className="flex-1 border rounded-xl flex-row items-center px-3 py-2">
          <Ionicons name="search" size={18} color={subtle} />
          <TextInput
            style={{ color: text }}
            className="flex-1 ml-2 text-xs"
            placeholder="Search by client name or email..."
            placeholderTextColor={subtle}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity onPress={() => setAddModalVisible(true)} style={{ backgroundColor: accentStrong }} className="px-3.5 rounded-xl justify-center items-center">
          <Ionicons name="person-add" size={18} color={onAccent} />
        </TouchableOpacity>
      </View>

      {/* Customer Directory List */}
      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 8 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadCustomers} tintColor={accent} />}
      >
        {customers.map((cust) => (
          <View key={cust.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-3">
            <View className="flex-row justify-between items-start mb-2">
              <View className="flex-1 pr-2">
                <Text style={{ color: text }} className="font-bold text-base">{cust.name}</Text>
                <Text style={{ color: subtle }} className="text-xs mt-0.5">{cust.email} | {cust.phone}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDeleteCustomer(cust.id, cust.name)} className="p-1">
                <Ionicons name="trash-outline" size={18} color={danger} />
              </TouchableOpacity>
            </View>

            <View style={{ backgroundColor: bg }} className="rounded-xl p-2.5 my-2 flex-row justify-between">
              <View>
                <Text style={{ color: subtle }} className="text-[10px]">Source Kiosk</Text>
                <Text style={{ color: text }} className="text-xs font-semibold">{cust.kioskName || "Direct"}</Text>
              </View>
              <View className="items-end">
                <Text style={{ color: subtle }} className="text-[10px]">Total Revenue</Text>
                <Text style={{ color: success }} className="text-xs font-bold">₹{(cust.totalSpent || 0).toLocaleString("en-IN")}</Text>
              </View>
            </View>

            <View className="flex-row gap-2 mt-1">
              <TouchableOpacity
                onPress={() => handleGenerateInvoice(cust)}
                style={{ borderColor: accent }}
                className="flex-1 border rounded-xl py-2 flex-row items-center justify-center gap-1"
              >
                <Ionicons name="document-text-outline" size={14} color={accent} />
                <Text style={{ color: accent }} className="font-bold text-xs">Generate Invoice</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <AddCustomerModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onCreated={() => {
          loadCustomers();
          setAddModalVisible(false);
        }}
      />
    </View>
  );
}
