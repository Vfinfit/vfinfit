import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, Modal, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ScreenHeader } from "../../components/ScreenHeader";
import { useThemeColors } from "../../lib/useThemeColors";
import { BackendAPI } from "../../lib/api";

const ROLES = ["ADMIN", "AGENT", "CUSTOMER"];

export default function UsersScreen() {
  const router = useRouter();
  const { bg, surface, text, border, subtle, accent, accentStrong, onAccent, warning, danger } = useThemeColors();
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  // Create User Modal
  const [createModal, setCreateModal] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState("CUSTOMER");

  const loadUsers = async () => {
    setLoading(true);
    const res = await BackendAPI.fetchUsers({ search });
    setUsers(res.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, [search]);

  const handleCreateUser = async () => {
    if (!name || !email || !password) {
      Alert.alert("Error", "Name, email and password are required.");
      return;
    }
    await BackendAPI.createUser({ name, email, phone, password, role: selectedRole });
    Alert.alert("Success", `User ${name} created with role ${selectedRole}`);
    setCreateModal(false);
    setName("");
    setEmail("");
    setPassword("");
    loadUsers();
  };

  const roleColor = (role: string) => (role === "ADMIN" ? danger : role === "AGENT" ? warning : accent);

  const handleChangeRole = async (userId: string, currentRole: string) => {
    const nextRole = currentRole === "ADMIN" ? "AGENT" : currentRole === "AGENT" ? "CUSTOMER" : "ADMIN";
    await BackendAPI.updateUserRole(userId, nextRole);
    Alert.alert("Role Updated", `Role changed to ${nextRole}`);
    loadUsers();
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    Alert.alert("Delete User", `Remove ${userName} from the platform?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await BackendAPI.deleteUser(userId);
          Alert.alert("Deleted", `${userName} has been removed.`);
          loadUsers();
        },
      },
    ]);
  };

  return (
    <View style={{ backgroundColor: bg }} className="flex-1">
      <View className="flex-row items-center px-4 pt-12 pb-3" style={{ backgroundColor: surface, borderColor: border }}>
        <TouchableOpacity onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color={text} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text style={{ color: text }} className="font-bold text-lg">Users & Roles</Text>
          <Text style={{ color: subtle }} className="text-xs">User Promotion & Access Control</Text>
        </View>
        <TouchableOpacity onPress={() => setCreateModal(true)} style={{ backgroundColor: accentStrong }} className="px-3 py-1.5 rounded-xl">
          <Ionicons name="add" size={20} color={onAccent} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View className="px-4 py-2">
        <View style={{ backgroundColor: surface, borderColor: border }} className="border rounded-xl flex-row items-center px-3 py-2">
          <Ionicons name="search" size={18} color={subtle} />
          <TextInput
            style={{ color: text }}
            className="flex-1 ml-2 text-xs"
            placeholder="Search users..."
            placeholderTextColor={subtle}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {/* User Directory */}
      <ScrollView
        contentContainerStyle={{ paddingBottom: 110, paddingHorizontal: 16, paddingTop: 4 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadUsers} tintColor={accent} />}
      >
        {users.map((u) => (
          <View key={u.id} style={{ backgroundColor: surface, borderColor: border }} className="border rounded-2xl p-4 mb-3">
            <View className="flex-row justify-between items-start mb-2">
              <View className="flex-1 pr-2">
                <Text style={{ color: text }} className="font-bold text-base">{u.name}</Text>
                <Text style={{ color: subtle }} className="text-xs">{u.email} {u.phone ? `| ${u.phone}` : ""}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDeleteUser(u.id, u.name)}>
                <Ionicons name="trash-outline" size={18} color={danger} />
              </TouchableOpacity>
            </View>

            <View style={{ borderColor: border }} className="flex-row justify-between items-center mt-2 pt-2 border-t">
              <TouchableOpacity
                onPress={() => handleChangeRole(u.id, u.role)}
                style={{
                  backgroundColor: `${roleColor(u.role)}20`,
                }}
                className="px-3 py-1.5 rounded-full flex-row items-center gap-1"
              >
                <Ionicons name="shield-checkmark" size={14} color={roleColor(u.role)} />
                <Text
                  style={{ color: roleColor(u.role) }}
                  className="font-bold text-xs"
                >
                  Role: {u.role} (Tap to Change)
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Create User Modal */}
      <Modal visible={createModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/60 justify-end">
          <View style={{ backgroundColor: surface }} className="rounded-t-3xl p-5">
            <View className="flex-row justify-between items-center mb-4">
              <Text style={{ color: text }} className="text-lg font-bold">Create New Account</Text>
              <TouchableOpacity onPress={() => setCreateModal(false)}>
                <Ionicons name="close-circle" size={24} color={subtle} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Full Name"
              placeholderTextColor={subtle}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Email Address"
              placeholderTextColor={subtle}
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Phone Number (Optional)"
              placeholderTextColor={subtle}
              value={phone}
              onChangeText={setPhone}
            />
            <TextInput
              style={{ backgroundColor: bg, color: text, borderColor: border }}
              className="border rounded-xl p-3 text-xs mb-3"
              placeholder="Password"
              secureTextEntry
              placeholderTextColor={subtle}
              value={password}
              onChangeText={setPassword}
            />

            <Text style={{ color: text }} className="font-bold text-xs mb-2">Assign Initial Role</Text>
            <View className="flex-row gap-2 mb-4">
              {ROLES.map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setSelectedRole(r)}
                  style={{ backgroundColor: selectedRole === r ? accentStrong : bg, borderColor: border }}
                  className="flex-1 border py-2 rounded-xl items-center"
                >
                  <Text style={{ color: selectedRole === r ? onAccent : text }} className="font-bold text-xs">{r}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity onPress={handleCreateUser} style={{ backgroundColor: accentStrong }} className="py-3 rounded-xl items-center">
              <Text style={{ color: onAccent }} className="font-bold text-sm">Create User Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
