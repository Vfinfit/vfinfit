import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ScreenHeader } from "../../components/ScreenHeader";
import { useThemeColors } from "../../lib/useThemeColors";

export default function AdminHubScreen() {
  const router = useRouter();
  const { bg, surface, text, border, subtle, accent, accentStrong, success, warning, purple } = useThemeColors();

  const menuSections = [
    {
      title: "User Access & Roles",
      desc: "Manage Admin, Agent and Customer accounts & roles",
      icon: "people-circle",
      route: "/(admin)/users",
      color: accent,
    },
    {
      title: "Kiosks & Network",
      desc: "Register new kiosks, set addresses & GPS coordinates",
      icon: "location",
      route: "/(admin)/kiosks",
      color: success,
    },
    {
      title: "Service Catalogue",
      desc: "Configure financial services, pricing & tiers",
      icon: "pricetags",
      route: "/(admin)/services",
      color: purple,
    },
    {
      title: "Document Schemas",
      desc: "Define custom fields & upload requirements",
      icon: "file-tray-full",
      route: "/(admin)/schemas",
      color: accentStrong,
    },
    {
      title: "Taxes & Offers",
      desc: "Tax rates master, discount coupon codes & tier links",
      icon: "card",
      route: "/(admin)/taxes-offers",
      color: warning,
    },
    {
      title: "Commissions & Payouts",
      desc: "Agent commission ledgers, rules & wallet payouts",
      icon: "wallet",
      route: "/(admin)/commissions",
      color: purple,
    },
  ];

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <ScreenHeader title="Admin Portal Modules" subtitle="Complete Dashboard Management Functions" />

      <ScrollView contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 12 }}>
        {menuSections.map((sec, idx) => (
          <TouchableOpacity
            key={idx}
            onPress={() => router.push(sec.route as any)}
            style={{ backgroundColor: surface, borderColor: border }}
            className="border rounded-2xl p-4 mb-3 flex-row items-center justify-between"
          >
            <View className="flex-row items-center flex-1 pr-3">
              <View style={{ backgroundColor: sec.color + "15" }} className="w-12 h-12 rounded-2xl items-center justify-center mr-3">
                <Ionicons name={sec.icon as any} size={24} color={sec.color} />
              </View>
              <View className="flex-1">
                <Text style={{ color: text }} className="font-bold text-base">{sec.title}</Text>
                <Text style={{ color: subtle }} className="text-xs mt-0.5">{sec.desc}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={subtle} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}
