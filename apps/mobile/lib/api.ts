import { supabase } from "./supabase";

// Backend REST base URL — the same Prisma/Hono backend the web dashboard
// talks to (apps/backend/src/modules/*). Must be set; there's no safe
// default to guess (it's not a public/deployed URL like FINBOT_API).
// Set EXPO_PUBLIC_API_BASE_URL in an .env file, e.g.
//   EXPO_PUBLIC_API_BASE_URL=https://your-backend-host/api/v1
const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiCall<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  if (!API_BASE) {
    throw new Error("EXPO_PUBLIC_API_BASE_URL is not set — backend REST calls are unavailable.");
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
      ...options.headers,
    },
  });
  const json = await res.json();
  if (!json.success) throw new ApiError(json.error || "Request failed", res.status);
  return json.data as T;
}

// User & Role Management — mirrors apps/web/js/api.js fetchUsers/createUser/
// updateUserRole/deleteUser, hitting the same apps/backend/src/modules/users/user.service.ts routes.
export const BackendAPI = {
  fetchUsers: (params?: { role?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.search) qs.set("search", params.search);
    const q = qs.toString();
    return apiCall<{ items: any[]; total: number }>(`/users${q ? `?${q}` : ""}`);
  },
  createUser: (data: { name: string; email: string; phone?: string; password: string; role: string }) =>
    apiCall("/users", { method: "POST", body: JSON.stringify(data) }),
  updateUserRole: (userId: string, role: string) =>
    apiCall(`/users/${userId}/role`, { method: "PUT", body: JSON.stringify({ role }) }),
  deleteUser: (userId: string) => apiCall(`/users/${userId}`, { method: "DELETE" }),

  // Customer Directory — mirrors apps/web/js/api.js deleteCustomer, backend
  // apps/backend/src/modules/customers/customer.service.ts:278 (cascades
  // commission -> payment -> serviceRequest -> customer).
  deleteCustomer: (customerId: string) => apiCall(`/customers/${customerId}`, { method: "DELETE" }),

  // Documents — mirrors apps/web/js/api.js reviewDocument.
  reviewDocument: (docId: string, status: string, reviewNote?: string) =>
    apiCall(`/service-request-documents/${docId}/review`, { method: "PUT", body: JSON.stringify({ status, reviewNote }) }),
};
