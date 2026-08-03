import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Modal, TextInput, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "../../components/ScreenHeader";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

const STATUSES = ["ALL", "PENDING", "PROCESSING", "COMPLETED", "REJECTED"];

export default function ServiceRequestsScreen() {
  const { bg, surface, text, border, subtle, muted, accent, onAccent, success, warning, danger } = useThemeColors();
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeReq, setActiveReq] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [newNote, setNewNote] = useState("");

  const loadRequests = async () => {
    setLoading(true);
    const data = await BackendAPI.fetchRequests(selectedStatus);
    setRequests(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadRequests();
  }, [selectedStatus]);

  const handleUpdateStatus = async (status: string) => {
    if (!activeReq) return;
    await BackendAPI.updateRequestStatus(activeReq.id, status, newNote);
    Alert.alert("Success", `Request status updated to ${status}`);
    setModalVisible(false);
    setNewNote("");
    loadRequests();
  };

  const handleReviewDoc = async (docId: string, status: string) => {
    await BackendAPI.reviewDocument(docId, status);
    Alert.alert("Document Status Updated", `Document marked as ${status}`);
    loadRequests();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED": return success;
      case "PROCESSING": return accent;
      case "PENDING": return warning;
      case "REJECTED": return danger;
      default: return muted;
    }
  };

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <ScreenHeader title="Service Requests" subtitle="Workflow & Filings Approval Queue" />

      {/* Filter Chips */}
      <View className="px-4 py-2">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
          {STATUSES.map((st) => (
            <TouchableOpacity
              key={st}
              onPress={() => setSelectedStatus(st)}
              style={{
                backgroundColor: selectedStatus === st ? accent : surface,
                borderColor: border,
              }}
              className="border px-4 py-2 rounded-full mr-2"
            >
              <Text style={{ color: selectedStatus === st ? onAccent : text }} className="font-semibold text-xs">
                {st}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Requests List */}
      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 8 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadRequests} tintColor={accent} />}
      >
        {requests.map((req) => (
          <TouchableOpacity
            key={req.id}
            onPress={() => {
              setActiveReq(req);
              setModalVisible(true);
            }}
            style={{ backgroundColor: surface, borderColor: border }}
            className="border rounded-2xl p-4 mb-3"
          >
            <View className="flex-row justify-between items-start mb-2">
              <View className="flex-1 pr-2">
                <Text style={{ color: text }} className="font-bold text-base">{req.serviceName}</Text>
                <Text style={{ color: subtle }} className="text-xs mt-0.5">Client: {req.customerName} ({req.customerEmail})</Text>
              </View>
              <View style={{ backgroundColor: getStatusColor(req.status) + "20" }} className="px-2.5 py-1 rounded-full">
                <Text style={{ color: getStatusColor(req.status) }} className="text-xs font-bold">{req.status}</Text>
              </View>
            </View>

            <View style={{ borderColor: border }} className="border-t pt-2 mt-2 flex-row justify-between items-center">
              <Text style={{ color: subtle }} className="text-xs">Kiosk: {req.submittedByKiosk || "Direct"}</Text>
              <Text style={{ color: text }} className="font-bold text-sm">₹{req.totalAmount?.toLocaleString("en-IN")}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Detail / Action Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View className="flex-1 bg-black/60 justify-end">
          <View style={{ backgroundColor: surface }} className="rounded-t-3xl p-5 max-h-[85%]">
            <View className="flex-row justify-between items-center mb-4">
              <Text style={{ color: text }} className="text-lg font-bold">Request Detail ({activeReq?.id})</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={subtle} />
              </TouchableOpacity>
            </View>

            <ScrollView className="mb-4">
              <Text style={{ color: text }} className="font-bold text-sm mb-1">{activeReq?.serviceName}</Text>
              <Text style={{ color: subtle }} className="text-xs mb-3">Submitted on: {activeReq?.createdAt}</Text>

              {/* Submitted Documents Review */}
              <Text style={{ color: text }} className="font-bold text-sm mb-2">Submitted Documents</Text>
              {activeReq?.documents?.map((doc: any) => (
                <View key={doc.id} style={{ borderColor: border }} className="border rounded-xl p-3 mb-2 flex-row justify-between items-center">
                  <View className="flex-1 pr-2">
                    <Text style={{ color: text }} className="font-medium text-xs">{doc.name}</Text>
                    <Text style={{ color: doc.status === "APPROVED" ? success : warning }} className="text-[10px] font-bold">
                      {doc.status}
                    </Text>
                  </View>
                  <View className="flex-row gap-1">
                    <TouchableOpacity onPress={() => handleReviewDoc(doc.id, "APPROVED")} style={{ backgroundColor: `${success}33` }} className="px-2 py-1 rounded">
                      <Ionicons name="checkmark" size={16} color={success} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleReviewDoc(doc.id, "REJECTED")} style={{ backgroundColor: `${danger}33` }} className="px-2 py-1 rounded">
                      <Ionicons name="close" size={16} color={danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              {/* Status Change */}
              <Text style={{ color: text }} className="font-bold text-sm mt-3 mb-2">Update Workflow Status</Text>
              <View className="flex-row flex-wrap gap-2 mb-3">
                {["PENDING", "PROCESSING", "COMPLETED", "REJECTED"].map((st) => (
                  <TouchableOpacity
                    key={st}
                    onPress={() => handleUpdateStatus(st)}
                    style={{ backgroundColor: getStatusColor(st) }}
                    className="px-3 py-1.5 rounded-lg"
                  >
                    <Text style={{ color: onAccent }} className="font-bold text-xs">{st}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Add Note */}
              <Text style={{ color: text }} className="font-bold text-sm mb-1">Add Internal Processing Note</Text>
              <TextInput
                style={{ backgroundColor: bg, color: text, borderColor: border }}
                className="border rounded-xl p-3 text-xs mb-3"
                placeholder="e.g. Verified tax statement with IT department..."
                placeholderTextColor={subtle}
                value={newNote}
                onChangeText={setNewNote}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
