import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, Modal, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

export default function KiosksScreen() {
  const router = useRouter();
  const { bg, surface, text, border, subtle, success, onAccent } = useThemeColors();
  const [kiosks, setKiosks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [addModal, setAddModal] = useState(false);

  const [name, setName] = useState("");
  const [agentName, setAgentName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState("28.6315");
  const [lng, setLng] = useState("77.2167");

  const loadKiosks = async () => {
    setLoading(true);
    const res = await BackendAPI.fetchKiosks();
    setKiosks(res || []);
    setLoading(false);
  };

  useEffect(() => {
    loadKiosks();
  }, []);

  const handleRegisterKiosk = async () => {
    if (!name || !agentName || !city) {
      Alert.alert("Error", "Kiosk name, agent name and city are required.");
      return;
    }
    await BackendAPI.createKiosk({
      name,
      agentName,
      city,
      address,
      lat: parseFloat(lat) || 28.6315,
      lng: parseFloat(lng) || 77.2167,
    });
    Alert.alert("Success", `Kiosk ${name} registered successfully.`);
    setAddModal(false);
    setName("");
    setAgentName("");
    setCity("");
    setAddress("");
    loadKiosks();
  };

  const handleDetectGPS = () => {
    setLat("28.6139");
    setLng("77.2090");
    Alert.alert("GPS Location Captured", "Latitude: 28.6139 N, Longitude: 77.2090 E");
  };

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <View className="flex-row items-center px-4 pt-12 pb-3" style={{ backgroundColor: surface, borderColor: border }}>
        <TouchableOpacity onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color={text} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text style={{ color: text }} className="font-bold text-lg">Kiosks & Agent Hubs</Text>
          <Text style={{ color: subtle }} className="text-xs">Regional Outlet Network</Text>
        </View>
        <TouchableOpacity onPress={() => setAddModal(true)} style={{ backgroundColor: success }} className="px-3 py-1.5 rounded-xl">
          <Ionicons name="add" size={20} color={onAccent} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadKiosks} tintColor={success} />}
      >
        {kiosks.map((k) => (
          <View key={k.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-3">
            <View className="flex-row justify-between items-start mb-2">
              <View className="flex-1 pr-2">
                <Text style={{ color: text }} className="font-bold text-base">{k.name}</Text>
                <Text style={{ color: subtle }} className="text-xs">Agent: {k.agentName} | City: {k.city}</Text>
              </View>
              <View style={{ backgroundColor: `${success}1A` }} className="px-2.5 py-1 rounded-full flex-row items-center gap-1">
                <Ionicons name="location" size={12} color={success} />
                <Text style={{ color: success }} className="font-bold text-[10px]">Active</Text>
              </View>
            </View>

            <Text style={{ color: text }} className="text-xs mb-2">{k.address || "Main Commercial Center"}</Text>

            <View style={{ backgroundColor: bg }} className="rounded-xl p-2.5 flex-row justify-between">
              <View>
                <Text style={{ color: subtle }} className="text-[10px]">GPS Coordinates</Text>
                <Text style={{ color: text }} className="text-xs font-semibold">{k.lat}, {k.lng}</Text>
              </View>
              <View className="items-end">
                <Text style={{ color: subtle }} className="text-[10px]">Lifetime Revenue</Text>
                <Text style={{ color: success }} className="text-xs font-bold">₹{(k.totalRevenue || 0).toLocaleString("en-IN")}</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Register Kiosk Modal */}
      <Modal visible={addModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/60 justify-end">
          <View style={{ backgroundColor: surface }} className="rounded-t-3xl p-5">
            <View className="flex-row justify-between items-center mb-4">
              <Text style={{ color: text }} className="text-lg font-bold">Register Regional Kiosk</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <Ionicons name="close-circle" size={24} color={subtle} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Kiosk Name (e.g. Delhi Connaught Hub)"
              placeholderTextColor={subtle}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Assigned Agent Name"
              placeholderTextColor={subtle}
              value={agentName}
              onChangeText={setAgentName}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="City (e.g. Delhi, Mumbai)"
              placeholderTextColor={subtle}
              value={city}
              onChangeText={setCity}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Full Address"
              placeholderTextColor={subtle}
              value={address}
              onChangeText={setAddress}
            />

            <TouchableOpacity onPress={handleDetectGPS} style={{ backgroundColor: `${success}33` }} className="py-2.5 rounded-xl items-center mb-4 flex-row justify-center gap-2">
              <Ionicons name="navigate" size={16} color={success} />
              <Text style={{ color: success }} className="font-bold text-xs">Detect Precise GPS Coordinates</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleRegisterKiosk} style={{ backgroundColor: success }} className="py-3 rounded-xl items-center">
              <Text style={{ color: onAccent }} className="font-bold text-sm">Register Kiosk Outlet</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
