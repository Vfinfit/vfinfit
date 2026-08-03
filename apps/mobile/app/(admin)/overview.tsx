import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, RefreshControl, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ScreenHeader } from "../../components/ScreenHeader";
import { GradientHeroCard } from "../../components/GradientHeroCard";
import { DonutChart } from "../../components/DonutChart";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

export default function OverviewScreen() {
  const router = useRouter();
  const { bg, surface, text, border, subtle, accent, success, warning, danger, purple } = useThemeColors();
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    const data = await BackendAPI.fetchDashboardOverview();
    setOverview(data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <ScreenHeader title="Admin Command Center" subtitle="Real-time Platform Overview" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor={accent} />}
      >
        {/* KPI Hero Card */}
        <GradientHeroCard
          label="TOTAL GROSS REVENUE"
          value={`₹${overview?.totalRevenue?.toLocaleString("en-IN") || "2,84,500"}`}
        />

        {/* Metric Quick Stats */}
        <View className="flex-row justify-between my-4 gap-2">
          <View style={{ backgroundColor: surface, borderColor: border }} className="flex-1 border rounded-2xl p-3.5 items-center">
            <Ionicons name="people" size={22} color={accent} />
            <Text style={{ color: text }} className="text-lg font-bold mt-1">{overview?.activeClients || 142}</Text>
            <Text style={{ color: subtle }} className="text-xs">Active Clients</Text>
          </View>
          <View style={{ backgroundColor: surface, borderColor: border }} className="flex-1 border rounded-2xl p-3.5 items-center">
            <Ionicons name="document-text" size={22} color={warning} />
            <Text style={{ color: text }} className="text-lg font-bold mt-1">{overview?.pendingRequests || 18}</Text>
            <Text style={{ color: subtle }} className="text-xs">Pending Work</Text>
          </View>
          <View style={{ backgroundColor: surface, borderColor: border }} className="flex-1 border rounded-2xl p-3.5 items-center">
            <Ionicons name="business" size={22} color={success} />
            <Text style={{ color: text }} className="text-lg font-bold mt-1">{overview?.kiosksCount || 8}</Text>
            <Text style={{ color: subtle }} className="text-xs">Kiosk Hubs</Text>
          </View>
        </View>

        {/* Service Request Breakdown Donut */}
        <View style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-4">
          <Text style={{ color: text }} className="text-base font-bold mb-2">Request Status Breakdown</Text>
          <DonutChart
            centerValue={String(overview?.activeClients || 142)}
            centerCaption="Total Requests"
            segments={[
              { label: "Completed", value: overview?.requestStatusBreakdown?.completed || 84, color: success },
              { label: "Processing", value: overview?.requestStatusBreakdown?.processing || 32, color: accent },
              { label: "Pending", value: overview?.requestStatusBreakdown?.pending || 18, color: warning },
              { label: "Rejected", value: overview?.requestStatusBreakdown?.rejected || 8, color: danger },
            ]}
          />
        </View>

        {/* Payout Calendar Summary */}
        <View style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-4">
          <View className="flex-row justify-between items-center mb-3">
            <Text style={{ color: text }} className="text-base font-bold">Payout Schedule</Text>
            <Ionicons name="calendar-outline" size={18} color={accent} />
          </View>
          {overview?.payoutCalendar?.map((p: any, idx: number) => (
            <View key={idx} style={{ borderColor: border }} className="flex-row justify-between items-center py-2.5 border-b last:border-b-0">
              <View>
                <Text style={{ color: text }} className="font-semibold text-sm">{p.date}</Text>
                <Text style={{ color: subtle }} className="text-xs">{p.count} Agent Commissions</Text>
              </View>
              <Text style={{ color: success }} className="font-bold text-sm">₹{p.amount?.toLocaleString("en-IN")}</Text>
            </View>
          ))}
        </View>

        {/* Quick Admin Actions */}
        <Text style={{ color: text }} className="text-base font-bold mb-3">Quick Management Hub</Text>
        <View className="flex-row flex-wrap justify-between gap-y-3">
          {[
            { title: "Users & Roles", icon: "people-circle", route: "/(admin)/users", color: accent },
            { title: "Kiosks & Agents", icon: "location-sharp", route: "/(admin)/kiosks", color: success },
            { title: "Service Catalogue", icon: "pricetags", route: "/(admin)/services", color: purple },
            { title: "Commissions", icon: "wallet-sharp", route: "/(admin)/commissions", color: warning },
          ].map((item, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => router.push(item.route as any)}
              style={{ backgroundColor: surface, borderColor: border, width: "48%" }}
              className="border rounded-2xl p-4 flex-row items-center"
            >
              <Ionicons name={item.icon as any} size={22} color={item.color} />
              <Text style={{ color: text }} className="font-semibold text-xs ml-2.5 flex-1">{item.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
