import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, Modal, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

export default function ServiceCatalogueScreen() {
  const router = useRouter();
  const { bg, surface, text, border, subtle, purple, onAccent } = useThemeColors();
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [addModal, setAddModal] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Taxation");
  const [price, setPrice] = useState("");

  const loadServices = async () => {
    setLoading(true);
    const res = await BackendAPI.fetchServices();
    setServices(res || []);
    setLoading(false);
  };

  useEffect(() => {
    loadServices();
  }, []);

  const handleCreateService = async () => {
    if (!name || !price) {
      Alert.alert("Error", "Service name and price are required.");
      return;
    }
    await BackendAPI.createService({
      name,
      category,
      price: parseFloat(price) || 1499,
    });
    Alert.alert("Success", `Service "${name}" added to catalogue.`);
    setAddModal(false);
    setName("");
    setPrice("");
    loadServices();
  };

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <View className="flex-row items-center px-4 pt-12 pb-3" style={{ backgroundColor: surface, borderColor: border }}>
        <TouchableOpacity onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color={text} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text style={{ color: text }} className="font-bold text-lg">Service Catalogue</Text>
          <Text style={{ color: subtle }} className="text-xs">Financial Services & Pricing Tiers</Text>
        </View>
        <TouchableOpacity onPress={() => setAddModal(true)} style={{ backgroundColor: purple }} className="px-3 py-1.5 rounded-xl">
          <Ionicons name="add" size={20} color={onAccent} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadServices} tintColor={purple} />}
      >
        {services.map((s) => (
          <View key={s.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-3">
            <View className="flex-row justify-between items-start mb-1">
              <View className="flex-1 pr-2">
                <Text style={{ color: text }} className="font-bold text-base">{s.name}</Text>
                <Text style={{ color: subtle }} className="text-xs">Category: {s.category || "Taxation"}</Text>
              </View>
              <Text style={{ color: purple }} className="font-bold text-base">₹{s.price?.toLocaleString("en-IN")}</Text>
            </View>

            {s.tiers && s.tiers.length > 0 && (
              <View style={{ backgroundColor: bg }} className="rounded-xl p-2.5 mt-2">
                <Text style={{ color: subtle }} className="text-[10px] font-bold mb-1">PRICING TIERS</Text>
                {s.tiers.map((t: any, idx: number) => (
                  <View key={idx} className="flex-row justify-between py-0.5">
                    <Text style={{ color: text }} className="text-xs">• {t.name}</Text>
                    <Text style={{ color: text }} className="text-xs font-semibold">₹{t.price?.toLocaleString("en-IN")}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Add Service Modal */}
      <Modal visible={addModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/60 justify-end">
          <View style={{ backgroundColor: surface }} className="rounded-t-3xl p-5">
            <View className="flex-row justify-between items-center mb-4">
              <Text style={{ color: text }} className="text-lg font-bold">Add New Financial Service</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <Ionicons name="close-circle" size={24} color={subtle} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Service Name (e.g. Income Tax Filing)"
              placeholderTextColor={subtle}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Category (e.g. Taxation, Compliance, Corporate)"
              placeholderTextColor={subtle}
              value={category}
              onChangeText={setCategory}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-4"
              placeholder="Base Price (INR)"
              keyboardType="numeric"
              placeholderTextColor={subtle}
              value={price}
              onChangeText={setPrice}
            />

            <TouchableOpacity onPress={handleCreateService} style={{ backgroundColor: purple }} className="py-3 rounded-xl items-center">
              <Text style={{ color: onAccent }} className="font-bold text-sm">Add Service to Catalogue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
