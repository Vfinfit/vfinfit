import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, Modal, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

export default function TaxesOffersScreen() {
  const router = useRouter();
  const { bg, surface, text, border, subtle, warning, success, onAccent } = useThemeColors();
  const [data, setData] = useState<any>({ taxes: [], offers: [] });
  const [loading, setLoading] = useState(false);
  const [offerModal, setOfferModal] = useState(false);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState("FLAT");
  const [discountValue, setDiscountValue] = useState("");

  const loadData = async () => {
    setLoading(true);
    const res = await BackendAPI.fetchTaxesOffers();
    setData(res || { taxes: [], offers: [] });
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateOffer = async () => {
    if (!code || !discountValue) {
      Alert.alert("Error", "Coupon code and value are required.");
      return;
    }
    await BackendAPI.createOffer({
      code: code.toUpperCase(),
      discountType,
      discountValue: parseFloat(discountValue) || 500,
    });
    Alert.alert("Success", `Coupon offer ${code.toUpperCase()} created.`);
    setOfferModal(false);
    setCode("");
    setDiscountValue("");
    loadData();
  };

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <View className="flex-row items-center px-4 pt-12 pb-3" style={{ backgroundColor: surface, borderColor: border }}>
        <TouchableOpacity onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color={text} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text style={{ color: text }} className="font-bold text-lg">Taxes & Offers Master</Text>
          <Text style={{ color: subtle }} className="text-xs">GST Tax Rates & Promo Coupon Codes</Text>
        </View>
        <TouchableOpacity onPress={() => setOfferModal(true)} style={{ backgroundColor: warning }} className="px-3 py-1.5 rounded-xl">
          <Ionicons name="add" size={20} color={onAccent} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor={warning} />}
      >
        {/* Taxes Section */}
        <Text style={{ color: text }} className="font-bold text-base mb-2">Tax Master Rates</Text>
        {data.taxes?.map((t: any) => (
          <View key={t.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-3 flex-row justify-between items-center">
            <View>
              <Text style={{ color: text }} className="font-bold text-sm">{t.name}</Text>
              <Text style={{ color: subtle }} className="text-xs">Statutory Rate</Text>
            </View>
            <View style={{ backgroundColor: `${warning}1A` }} className="px-3 py-1 rounded-full">
              <Text style={{ color: warning }} className="font-bold text-xs">{t.rate}%</Text>
            </View>
          </View>
        ))}

        {/* Offers Section */}
        <Text style={{ color: text }} className="font-bold text-base mt-3 mb-2">Promo Coupons & Discounts</Text>
        {data.offers?.map((o: any) => (
          <View key={o.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-3 flex-row justify-between items-center">
            <View>
              <Text style={{ color: text }} className="font-bold text-base">{o.code}</Text>
              <Text style={{ color: subtle }} className="text-xs">Type: {o.discountType}</Text>
            </View>
            <Text style={{ color: success }} className="font-bold text-base">
              {o.discountType === "FLAT" ? `₹${o.discountValue}` : `${o.discountValue}% OFF`}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* Add Offer Modal */}
      <Modal visible={offerModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/60 justify-end">
          <View style={{ backgroundColor: surface }} className="rounded-t-3xl p-5">
            <View className="flex-row justify-between items-center mb-4">
              <Text style={{ color: text }} className="text-lg font-bold">New Coupon Offer</Text>
              <TouchableOpacity onPress={() => setOfferModal(false)}>
                <Ionicons name="close-circle" size={24} color={subtle} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Coupon Code (e.g. FESTIVE500)"
              placeholderTextColor={subtle}
              value={code}
              onChangeText={setCode}
            />

            <View className="flex-row gap-2 mb-3">
              {["FLAT", "PERCENT"].map((tp) => (
                <TouchableOpacity
                  key={tp}
                  onPress={() => setDiscountType(tp)}
                  style={{ backgroundColor: discountType === tp ? warning : bg, borderColor: border }}
                  className="flex-1 border py-2.5 rounded-xl items-center"
                >
                  <Text style={{ color: discountType === tp ? onAccent : text }} className="font-bold text-xs">{tp}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-4"
              placeholder={discountType === "FLAT" ? "Discount Amount in INR" : "Discount Percentage %"}
              keyboardType="numeric"
              placeholderTextColor={subtle}
              value={discountValue}
              onChangeText={setDiscountValue}
            />

            <TouchableOpacity onPress={handleCreateOffer} style={{ backgroundColor: warning }} className="py-3 rounded-xl items-center">
              <Text style={{ color: onAccent }} className="font-bold text-sm">Save Discount Coupon</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
