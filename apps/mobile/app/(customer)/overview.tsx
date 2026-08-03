import { useCallback, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuth } from "../../lib/auth-context";
import { ScreenHeader } from "../../components/ScreenHeader";
import { PillButton } from "../../components/PillButton";
import { useRoleColor } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

type Service = { id: string; name: string; description: string | null };

export default function CustomerOverview() {
  const { profile } = useAuth();
  const ROLE_COLOR = useRoleColor("customer");
  const [services, setServices] = useState<Service[]>([]);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const [svcs, custRes] = await Promise.all([
      BackendAPI.fetchServices(),
      BackendAPI.fetchCustomers({ search: profile.email }),
    ]);
    setServices(svcs || []);
    // Find matching customer record for this user
    const matched = custRes.items?.find((c: any) => c.email === profile.email);
    setCustomerId(matched?.id || null);
    setLoading(false);
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function apply(service: Service) {
    if (!profile) return;
    setApplyingId(service.id);

    let custId = customerId;
    if (!custId) {
      // First-time customer with no pre-registered record — create one now
      const newCust = await BackendAPI.createCustomer({
        userId: profile.id,
        name: profile.name,
        email: profile.email,
        phone: profile.phone || null,
        referralSource: "SELF"
      });
      if (!newCust) {
        Alert.alert("Couldn't apply", "Please try again.");
        setApplyingId(null);
        return;
      }
      custId = newCust.id;
      setCustomerId(custId);
    }

    const res = await BackendAPI.applyForService({ customerId: custId!, serviceId: service.id });
    setApplyingId(null);
    if (!res) Alert.alert("Couldn't apply", "Network error");
    else Alert.alert("Applied!", `Your application for "${service.name}" has been submitted. Track it in My Requests.`);
  }

  return (
    <View className="flex-1 bg-bg dark:bg-bgDark">
      <ScreenHeader title={`Hello, ${profile?.name || "there"}!`} subtitle="Browse our services" accentColor={ROLE_COLOR} />
      {loading ? (
        <ActivityIndicator color={ROLE_COLOR} className="mt-10" />
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 120 }}>
          <Text className="text-text dark:text-textDark text-sm font-bold mb-3">Available Services</Text>
          {services.length === 0 ? (
            <Text className="text-muted dark:text-mutedDark text-xs text-center mt-8">No services available right now.</Text>
          ) : (
            <View style={{ gap: 12 }}>
              {services.map((item) => (
                <View key={item.id} className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-4">
                  <Text className="text-text dark:text-textDark text-base font-bold">{item.name}</Text>
                  {item.description ? <Text className="text-muted dark:text-mutedDark text-xs mt-1.5">{item.description}</Text> : null}
                  <View className="mt-3">
                    <PillButton
                      label="Apply Now"
                      onPress={() => apply(item)}
                      busy={applyingId === item.id}
                      disabled={!!applyingId && applyingId !== item.id}
                      accentColor={ROLE_COLOR}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
