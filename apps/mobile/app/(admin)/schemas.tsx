import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, Modal, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

export default function DocumentSchemasScreen() {
  const router = useRouter();
  const { bg, surface, text, border, subtle, accentStrong, onAccent } = useThemeColors();
  const [schemas, setSchemas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [addModal, setAddModal] = useState(false);

  const [name, setName] = useState("");
  const [documentType, setDocumentType] = useState("FINANCIAL_PROOF");
  const [fieldName, setFieldName] = useState("");

  const loadSchemas = async () => {
    setLoading(true);
    const res = await BackendAPI.fetchSchemas();
    setSchemas(res || []);
    setLoading(false);
  };

  useEffect(() => {
    loadSchemas();
  }, []);

  const handleCreateSchema = async () => {
    if (!name) {
      Alert.alert("Error", "Schema name is required.");
      return;
    }
    await BackendAPI.createSchema({
      name,
      documentType,
      fields: [{ name: fieldName || "Document Upload", type: "FILE", required: true }],
    });
    Alert.alert("Success", `Document schema "${name}" created.`);
    setAddModal(false);
    setName("");
    setFieldName("");
    loadSchemas();
  };

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <View className="flex-row items-center px-4 pt-12 pb-3" style={{ backgroundColor: surface, borderColor: border }}>
        <TouchableOpacity onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color={text} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text style={{ color: text }} className="font-bold text-lg">Document Schemas</Text>
          <Text style={{ color: subtle }} className="text-xs">Dynamic Form Fields & Requirement Rules</Text>
        </View>
        <TouchableOpacity onPress={() => setAddModal(true)} style={{ backgroundColor: accentStrong }} className="px-3 py-1.5 rounded-xl">
          <Ionicons name="add" size={20} color={onAccent} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadSchemas} tintColor={accentStrong} />}
      >
        {schemas.map((sch) => (
          <View key={sch.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-3">
            <Text style={{ color: text }} className="font-bold text-base mb-1">{sch.name}</Text>
            <Text style={{ color: subtle }} className="text-xs mb-2">Doc Type: {sch.documentType}</Text>

            <View style={{ backgroundColor: bg }} className="rounded-xl p-3">
              <Text style={{ color: subtle }} className="text-[10px] font-bold mb-1.5">FORM FIELDS & INPUT TYPES</Text>
              {sch.fields?.map((f: any, idx: number) => (
                <View key={idx} className="flex-row justify-between items-center py-1">
                  <Text style={{ color: text }} className="text-xs font-semibold">{f.name}</Text>
                  <View style={{ backgroundColor: `${accentStrong}1A` }} className="px-2 py-0.5 rounded">
                    <Text style={{ color: accentStrong }} className="text-[10px] font-bold">{f.type} {f.required ? "(Required)" : ""}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Add Schema Modal */}
      <Modal visible={addModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/60 justify-end">
          <View style={{ backgroundColor: surface }} className="rounded-t-3xl p-5">
            <View className="flex-row justify-between items-center mb-4">
              <Text style={{ color: text }} className="text-lg font-bold">New Document Schema</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <Ionicons name="close-circle" size={24} color={subtle} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Schema Name (e.g. GST Registration Proofs)"
              placeholderTextColor={subtle}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Document Type Enum (e.g. GST_PROOF)"
              placeholderTextColor={subtle}
              value={documentType}
              onChangeText={setDocumentType}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-4"
              placeholder="Primary Field Name (e.g. Rent Agreement)"
              placeholderTextColor={subtle}
              value={fieldName}
              onChangeText={setFieldName}
            />

            <TouchableOpacity onPress={handleCreateSchema} style={{ backgroundColor: accentStrong }} className="py-3 rounded-xl items-center">
              <Text style={{ color: onAccent }} className="font-bold text-sm">Save Document Schema</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
