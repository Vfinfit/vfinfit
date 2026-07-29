import { useCallback, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, Pressable, Linking } from "react-native";
import { useLocalSearchParams, useFocusEffect, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../../lib/supabase";
import { signDocumentUrl } from "../../../lib/storage";
import { useThemeColors } from "../../../lib/useThemeColors";
import { DetailHeader } from "../../../components/DetailHeader";
import { UploadDocumentModal } from "../../../components/UploadDocumentModal";
import { RenameDocumentModal } from "../../../components/RenameDocumentModal";
import { ListRow } from "../../../components/ListRow";

const ROLE_COLOR = "#4BB279";

type Customer = { id: string; name: string | null; email: string | null; phone: string | null; referralSource: string; createdAt: string };
type ServiceRequest = { id: string; status: string; notes: string | null; createdAt: string; service: { name: string } | null };
type Payment = { id: string; totalAmount: number; status: string; method: string; createdAt: string };
type DocRow = {
  id: string;
  status: string;
  createdAt: string;
  documentType: { name: string } | null;
  document_field_value: { id: string; fileUrl: string; fileName: string; mimeType: string }[];
};

export default function KioskCustomerDetail() {
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const { success, danger, warning, subtle } = useThemeColors();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<{ id: string; name: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: cust }, { data: reqs }, { data: pays }, { data: docRows }] = await Promise.all([
      supabase.from("customer").select("*").eq("id", id).maybeSingle(),
      supabase.from("service_request").select("id,status,notes,createdAt,service:serviceId(name)").eq("customerId", id).order("createdAt", { ascending: false }),
      supabase.from("payment").select("id,totalAmount,status,method,createdAt").eq("customerId", id).order("createdAt", { ascending: false }),
      supabase
        .from("service_request_document")
        .select("id,status,createdAt,documentType:documentTypeId(name),serviceRequest:serviceRequestId!inner(customerId),document_field_value(id,fileUrl,fileName,mimeType)")
        .eq("serviceRequest.customerId", id)
        .order("createdAt", { ascending: false }),
    ]);
    setCustomer(cust as Customer);
    setRequests((reqs as any) || []);
    setPayments(pays || []);
    setDocs((docRows as any) || []);
    setLoading(false);
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function openDoc(path: string) {
    const url = await signDocumentUrl(path);
    if (url) Linking.openURL(url);
  }

  const requestStatusColor: Record<string, string> = {
    PENDING: warning, IN_REVIEW: ROLE_COLOR, DOCUMENTS_REQUIRED: warning, PROCESSING: ROLE_COLOR,
    COMPLETED: success, REJECTED: danger, CANCELLED: danger,
  };

  return (
    <View className="flex-1 bg-bg dark:bg-bgDark">
      <Stack.Screen options={{ headerShown: false }} />
      <DetailHeader title={customer?.name || name || "Customer"} subtitle={customer?.email || undefined} />

      {loading ? (
        <ActivityIndicator color={ROLE_COLOR} className="mt-10" />
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 120 }}>
          <Text className="text-subtle dark:text-subtleDark text-xs font-bold mb-2">CONTACT</Text>
          <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card p-3 mb-5">
            <Text className="text-text dark:text-textDark text-sm">{customer?.phone || "No phone on file"}</Text>
            <Text className="text-muted dark:text-mutedDark text-xs mt-1">
              Referral: {customer?.referralSource} · Joined {customer?.createdAt?.slice(0, 10)}
            </Text>
          </View>

          <Text className="text-subtle dark:text-subtleDark text-xs font-bold mb-2">SERVICE REQUESTS ({requests.length})</Text>
          {requests.length === 0 ? (
            <Text className="text-muted dark:text-mutedDark text-xs mb-5">None yet.</Text>
          ) : (
            <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card px-3 mb-5">
              {requests.map((r, i) => (
                <View key={r.id} className={i > 0 ? "border-t border-border dark:border-borderDark" : ""}>
                  <ListRow
                    icon="document-text-outline"
                    iconColor={ROLE_COLOR}
                    title={r.service?.name || "Service"}
                    subtitle={r.notes || undefined}
                    statusPill={{ label: r.status, color: requestStatusColor[r.status] || warning }}
                  />
                </View>
              ))}
            </View>
          )}

          <Text className="text-subtle dark:text-subtleDark text-xs font-bold mb-2">PAYMENTS ({payments.length})</Text>
          {payments.length === 0 ? (
            <Text className="text-muted dark:text-mutedDark text-xs mb-5">None yet.</Text>
          ) : (
            <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card px-3 mb-5">
              {payments.map((p, i) => (
                <View key={p.id} className={i > 0 ? "border-t border-border dark:border-borderDark" : ""}>
                  <ListRow
                    icon="cash-outline"
                    iconColor={success}
                    title={`₹${Number(p.totalAmount).toLocaleString("en-IN")}`}
                    subtitle={p.method}
                    statusPill={{ label: p.status, color: p.status === "COMPLETED" ? success : warning }}
                  />
                </View>
              ))}
            </View>
          )}

          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-subtle dark:text-subtleDark text-xs font-bold">DOCUMENTS ({docs.length})</Text>
            <Pressable onPress={() => setUploadOpen(true)} className="flex-row items-center gap-1">
              <Ionicons name="cloud-upload-outline" color={ROLE_COLOR} size={14} />
              <Text className="text-accent dark:text-accentDark text-xs font-bold">Upload</Text>
            </Pressable>
          </View>
          {docs.length === 0 ? (
            <Text className="text-muted dark:text-mutedDark text-xs mb-10">No documents uploaded.</Text>
          ) : (
            <View className="bg-surface dark:bg-surfaceDark border border-border dark:border-borderDark rounded-card px-3">
              {docs.map((d, i) => {
                const fv = d.document_field_value?.[0];
                if (!fv) return null;
                return (
                  <View key={d.id} className={`flex-row items-center ${i > 0 ? "border-t border-border dark:border-borderDark" : ""}`}>
                    <View className="flex-1">
                      <ListRow icon="document-outline" iconColor={ROLE_COLOR} title={fv.fileName} subtitle={`${d.documentType?.name} · ${d.status}`} onPress={() => openDoc(fv.fileUrl)} chevron={false} />
                    </View>
                    <Pressable onPress={() => setRenameTarget({ id: fv.id, name: fv.fileName })} className="p-2">
                      <Ionicons name="pencil-outline" color={subtle} size={16} />
                    </Pressable>
                    <Pressable onPress={() => openDoc(fv.fileUrl)} className="p-2 mr-1">
                      <Ionicons name="download-outline" color={ROLE_COLOR} size={18} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      <UploadDocumentModal
        visible={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={load}
        customerId={String(id)}
        targets={requests.map((r) => ({ id: r.id, label: r.service?.name || "Service", status: r.status }))}
        accentColor={ROLE_COLOR}
      />
      <RenameDocumentModal
        visible={!!renameTarget}
        onClose={() => setRenameTarget(null)}
        onRenamed={load}
        fieldValueId={renameTarget?.id ?? null}
        currentName={renameTarget?.name ?? ""}
        accentColor={ROLE_COLOR}
      />
    </View>
  );
}
