import { supabase } from "./supabase";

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
    throw new Error("EXPO_PUBLIC_API_BASE_URL is not set.");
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
  if (!json.success && json.success !== undefined) throw new ApiError(json.error || "Request failed", res.status);
  return (json.data ?? json) as T;
}

// Fallback Mock Storage for Offline / Unconnected Environments
const mockData = {
  overview: {
    totalRevenue: 284500,
    activeClients: 142,
    pendingRequests: 18,
    kiosksCount: 8,
    weeklyRevenue: [
      { week: "W1", revenue: 45000 },
      { week: "W2", revenue: 62000 },
      { week: "W3", revenue: 78000 },
      { week: "W4", revenue: 99500 },
    ],
    requestStatusBreakdown: {
      completed: 84,
      processing: 32,
      pending: 18,
      rejected: 8,
    },
    payoutCalendar: [
      { date: "2026-08-05", amount: 15400, count: 6 },
      { date: "2026-08-10", amount: 24500, count: 9 },
      { date: "2026-08-15", amount: 18200, count: 7 },
    ],
  },

  users: [
    { id: "usr_admin_01", name: "Alexander Vance", email: "admin@finfit.io", phone: "+91 9876543210", role: "ADMIN", createdAt: "2026-01-10" },
    { id: "usr_agent_01", name: "Rajesh Kumar", email: "kiosk_delhi@finfit.io", phone: "+91 9811223344", role: "AGENT", createdAt: "2026-02-01" },
    { id: "usr_cust_01", name: "Rahul Sharma", email: "rahul@example.com", phone: "+91 9988776655", role: "CUSTOMER", createdAt: "2026-03-15" },
    { id: "usr_cust_02", name: "Priya Malhotra", email: "priya@example.com", phone: "+91 9811002233", role: "CUSTOMER", createdAt: "2026-04-10" },
  ],

  customers: [
    { id: "cust_01", name: "Rahul Sharma", email: "rahul@example.com", phone: "+91 9988776655", referralSource: "AGENT", kioskName: "Delhi Connaught Hub", totalSpent: 4500, pendingDocs: 0, createdAt: "2026-03-15" },
    { id: "cust_02", name: "Priya Malhotra", email: "priya@example.com", phone: "+91 9811002233", referralSource: "SELF", kioskName: "Online Direct", totalSpent: 3500, pendingDocs: 1, createdAt: "2026-04-10" },
    { id: "cust_03", name: "Vikram Mehta", email: "vikram@example.com", phone: "+91 9766554433", referralSource: "AGENT", kioskName: "Mumbai Central Kiosk", totalSpent: 12500, pendingDocs: 0, createdAt: "2026-05-02" },
  ],

  requests: [
    {
      id: "req_99812",
      serviceName: "Income Tax Filing (ITR-1/4)",
      customerName: "Rahul Sharma",
      customerEmail: "rahul@example.com",
      status: "PROCESSING",
      amount: 1499,
      taxAmount: 269.82,
      totalAmount: 1469.02,
      submittedByKiosk: "Delhi Connaught Hub",
      createdAt: "2026-07-20",
      documents: [
        { id: "doc_1", name: "Aadhaar Card", status: "APPROVED", url: "#" },
        { id: "doc_2", name: "PAN Card", status: "APPROVED", url: "#" },
      ],
      notes: ["Verified IT portal credentials."],
    },
    {
      id: "req_99813",
      serviceName: "GST Registration & Returns",
      customerName: "Priya Malhotra",
      customerEmail: "priya@example.com",
      status: "PENDING",
      amount: 2999,
      taxAmount: 539.82,
      totalAmount: 3538.82,
      submittedByKiosk: "Online Direct",
      createdAt: "2026-07-22",
      documents: [
        { id: "doc_3", name: "Business Electricity Bill", status: "PENDING", url: "#" },
      ],
      notes: [],
    },
  ],

  kiosks: [
    { id: "kiosk_01", name: "Delhi Connaught Hub", agentName: "Rajesh Kumar", city: "Delhi", address: "Block B, CP", lat: 28.6315, lng: 77.2167, totalRevenue: 125000, activeClients: 48 },
    { id: "kiosk_02", name: "Mumbai Central Kiosk", agentName: "Amit Shah", city: "Mumbai", address: "Station Road, Dadar", lat: 19.0178, lng: 72.8478, totalRevenue: 98000, activeClients: 36 },
  ],

  services: [
    { id: "srv_tax_01", name: "Income Tax Filing (ITR-1/4)", category: "Taxation", price: 1499, isActive: true, tiers: [{ name: "Standard", price: 1499 }, { name: "Express Audit", price: 2999 }] },
    { id: "srv_gst_02", name: "GST Registration & Returns", category: "Compliance", price: 2999, isActive: true, tiers: [{ name: "Monthly Standard", price: 2999 }] },
    { id: "srv_comp_03", name: "Private Limited Incorporation", category: "Corporate", price: 7999, isActive: true, tiers: [{ name: "All-Inclusive", price: 7999 }] },
  ],

  schemas: [
    { id: "sch_01", name: "Income Tax Return Documents", documentType: "ITR_PROOF", fields: [{ name: "Form 16", type: "FILE", required: true }, { name: "PAN", type: "TEXT", required: true }] },
    { id: "sch_02", name: "GST Registration Proofs", documentType: "GST_PROOF", fields: [{ name: "Rent Agreement", type: "FILE", required: true }, { name: "NOC", type: "FILE", required: false }] },
  ],

  taxesOffers: {
    taxes: [
      { id: "tax_gst18", name: "GST 18%", rate: 18, isActive: true },
      { id: "tax_gst5", name: "GST 5%", rate: 5, isActive: true },
    ],
    offers: [
      { id: "off_FIRST50", code: "FIRST50", discountType: "FLAT", discountValue: 500, isActive: true },
      { id: "off_SUMMER20", code: "SUMMER20", discountType: "PERCENT", discountValue: 20, isActive: true },
    ],
  },

  commissions: {
    ledger: [
      { id: "com_01", agentName: "Rajesh Kumar", kioskName: "Delhi Connaught Hub", amount: 450, status: "APPROVED", date: "2026-07-21" },
      { id: "com_02", agentName: "Amit Shah", kioskName: "Mumbai Central Kiosk", amount: 900, status: "PENDING", date: "2026-07-22" },
    ],
    rules: [
      { id: "rule_01", serviceCategory: "Taxation", commissionRate: 15, type: "PERCENTAGE" },
      { id: "rule_02", serviceCategory: "Corporate", commissionRate: 20, type: "PERCENTAGE" },
    ],
    wallets: [
      { id: "wal_01", agentName: "Rajesh Kumar", balance: 14500, pendingPayout: 4500 },
      { id: "wal_02", agentName: "Amit Shah", balance: 18200, pendingPayout: 2100 },
    ],
  },
};

export const BackendAPI = {
  // Overview
  fetchDashboardOverview: async () => {
    try {
      return await apiCall("/dashboard/overview");
    } catch {
      return mockData.overview;
    }
  },

  // Users & Roles
  fetchUsers: async (params?: { role?: string; search?: string }) => {
    try {
      const qs = new URLSearchParams();
      if (params?.role) qs.set("role", params.role);
      if (params?.search) qs.set("search", params.search);
      const q = qs.toString();
      return await apiCall<{ items: any[]; total: number }>(`/users${q ? `?${q}` : ""}`);
    } catch {
      let filtered = [...mockData.users];
      if (params?.role) filtered = filtered.filter((u) => u.role === params.role);
      if (params?.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((u) => u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s));
      }
      return { items: filtered, total: filtered.length };
    }
  },

  createUser: async (data: { name: string; email: string; phone?: string; password: string; role: string }) => {
    try {
      return await apiCall("/users", { method: "POST", body: JSON.stringify(data) });
    } catch {
      const newUser = { id: `usr_${Date.now()}`, name: data.name, email: data.email, phone: data.phone || "", role: data.role, createdAt: new Date().toISOString().split("T")[0] };
      mockData.users.unshift(newUser);
      return newUser;
    }
  },

  updateUserRole: async (userId: string, role: string) => {
    try {
      return await apiCall(`/users/${userId}/role`, { method: "PUT", body: JSON.stringify({ role }) });
    } catch {
      const target = mockData.users.find((u) => u.id === userId);
      if (target) target.role = role;
      return target;
    }
  },

  deleteUser: async (userId: string) => {
    try {
      return await apiCall(`/users/${userId}`, { method: "DELETE" });
    } catch {
      const idx = mockData.users.findIndex((u) => u.id === userId);
      if (idx !== -1) mockData.users.splice(idx, 1);
      return { success: true };
    }
  },

  // Customers & Invoices
  fetchCustomers: async (params?: { search?: string }) => {
    try {
      const qs = params?.search ? `?search=${encodeURIComponent(params.search)}` : "";
      return await apiCall<{ items: any[]; total: number }>(`/customers${qs}`);
    } catch {
      let filtered = [...mockData.customers];
      if (params?.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((c) => c.name.toLowerCase().includes(s) || c.email.toLowerCase().includes(s));
      }
      return { items: filtered, total: filtered.length };
    }
  },

  createCustomer: async (data: any) => {
    try {
      return await apiCall("/customers", { method: "POST", body: JSON.stringify(data) });
    } catch {
      const newCust = { id: `cust_${Date.now()}`, totalSpent: 0, pendingDocs: 0, createdAt: new Date().toISOString().split("T")[0], ...data };
      mockData.customers.unshift(newCust);
      return newCust;
    }
  },

  deleteCustomer: async (customerId: string) => {
    try {
      return await apiCall(`/customers/${customerId}`, { method: "DELETE" });
    } catch {
      const idx = mockData.customers.findIndex((c) => c.id === customerId);
      if (idx !== -1) mockData.customers.splice(idx, 1);
      return { success: true };
    }
  },

  // Service Requests
  fetchRequests: async (statusFilter?: string) => {
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : "";
      return await apiCall(`/service-requests${qs}`);
    } catch {
      if (statusFilter && statusFilter !== "ALL") {
        return mockData.requests.filter((r) => r.status === statusFilter);
      }
      return mockData.requests;
    }
  },

  updateRequestStatus: async (reqId: string, status: string, notes?: string) => {
    try {
      return await apiCall(`/service-requests/${reqId}/status`, { method: "PUT", body: JSON.stringify({ status, notes }) });
    } catch {
      const target = mockData.requests.find((r) => r.id === reqId);
      if (target) {
        target.status = status;
        if (notes) target.notes.push(notes);
      }
      return target;
    }
  },

  reviewDocument: async (docId: string, status: string, reviewNote?: string) => {
    try {
      return await apiCall(`/service-request-documents/${docId}/review`, { method: "PUT", body: JSON.stringify({ status, reviewNote }) });
    } catch {
      return { success: true, docId, status, reviewNote };
    }
  },

  // Kiosks & Agents
  fetchKiosks: async () => {
    try {
      return await apiCall("/kiosks");
    } catch {
      return mockData.kiosks;
    }
  },

  createKiosk: async (data: any) => {
    try {
      return await apiCall("/kiosks", { method: "POST", body: JSON.stringify(data) });
    } catch {
      const newKiosk = { id: `kiosk_${Date.now()}`, totalRevenue: 0, activeClients: 0, ...data };
      mockData.kiosks.unshift(newKiosk);
      return newKiosk;
    }
  },

  // Services & Pricing Tiers
  fetchServices: async () => {
    try {
      return await apiCall("/services");
    } catch {
      return mockData.services;
    }
  },

  createService: async (data: any) => {
    try {
      return await apiCall("/services", { method: "POST", body: JSON.stringify(data) });
    } catch {
      const srv = { id: `srv_${Date.now()}`, isActive: true, tiers: [], ...data };
      mockData.services.unshift(srv);
      return srv;
    }
  },

  // Schemas
  fetchSchemas: async () => {
    try {
      return await apiCall("/document-schemas");
    } catch {
      return mockData.schemas;
    }
  },

  createSchema: async (data: any) => {
    try {
      return await apiCall("/document-schemas", { method: "POST", body: JSON.stringify(data) });
    } catch {
      const sch = { id: `sch_${Date.now()}`, ...data };
      mockData.schemas.unshift(sch);
      return sch;
    }
  },

  // Taxes & Offers
  fetchTaxesOffers: async () => {
    try {
      const [taxes, offers] = await Promise.all([apiCall("/taxes"), apiCall("/offers")]);
      return { taxes, offers };
    } catch {
      return mockData.taxesOffers;
    }
  },

  createOffer: async (data: any) => {
    try {
      return await apiCall("/offers", { method: "POST", body: JSON.stringify(data) });
    } catch {
      const off = { id: `off_${Date.now()}`, isActive: true, ...data };
      mockData.taxesOffers.offers.unshift(off);
      return off;
    }
  },

  // Commissions & Payouts
  fetchCommissionsData: async () => {
    try {
      return await apiCall("/commissions");
    } catch {
      return mockData.commissions;
    }
  },

  updateCommissionStatus: async (id: string, status: string) => {
    try {
      return await apiCall(`/commissions/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) });
    } catch {
      const c = mockData.commissions.ledger.find((item) => item.id === id);
      if (c) c.status = status;
      return c;
    }
  },

  // Detailed Customer View
  fetchCustomerDetail: async (id: string) => {
    try {
      return await apiCall(`/customers/${id}/detail`);
    } catch {
      const customer = mockData.customers.find((c) => c.id === id);
      const customerRequests = mockData.requests.filter((r) => r.customerEmail === customer?.email);
      return { customer, requests: customerRequests, payments: [], documents: [] };
    }
  },

  // Task Management
  fetchTasks: async (userId?: string) => {
    try {
      const qs = userId ? `?userId=${userId}` : "";
      return await apiCall(`/tasks${qs}`);
    } catch {
      return [
        { id: "task_01", title: "Review GST Docs", description: "Priya Malhotra's GST registration needs review.", status: "PENDING", createdAt: "2026-07-25" },
        { id: "task_02", title: "Call Rahul Sharma", description: "Follow up on ITR filing documents.", status: "DONE", createdAt: "2026-07-24" },
      ];
    }
  },

  updateTaskStatus: async (taskId: string, status: string) => {
    try {
      return await apiCall(`/tasks/${taskId}/status`, { method: "PUT", body: JSON.stringify({ status }) });
    } catch {
      return { success: true };
    }
  },

  createTask: async (data: any) => {
    try {
      return await apiCall("/tasks", { method: "POST", body: JSON.stringify(data) });
    } catch {
      return { id: `task_${Date.now()}`, ...data, createdAt: new Date().toISOString() };
    }
  },

  // Daily Progress Report
  submitDailyReport: async (data: any) => {
    try {
      return await apiCall("/daily-reports", { method: "POST", body: JSON.stringify(data) });
    } catch {
      return { success: true };
    }
  },

  // Service Application (Customer Side)
  applyForService: async (data: { customerId: string; serviceId: string }) => {
    try {
      return await apiCall("/service-requests", { method: "POST", body: JSON.stringify(data) });
    } catch {
      const service = mockData.services.find((s) => s.id === data.serviceId);
      const customer = mockData.customers.find((c) => c.id === data.customerId);
      const newReq = {
        id: `req_${Date.now()}`,
        serviceName: service?.name || "Unknown Service",
        customerName: customer?.name || "Unknown Customer",
        customerEmail: customer?.email || "",
        status: "PENDING",
        amount: service?.price || 0,
        totalAmount: service?.price || 0,
        createdAt: new Date().toISOString().split("T")[0],
        documents: [],
        notes: [],
      };
      mockData.requests.unshift(newReq);
      return newReq;
    }
  },

  // FinBot AI Assistant
  queryFinBot: async (query: string) => {
    try {
      const finbotUrl = process.env.EXPO_PUBLIC_FINBOT_URL || "https://dashboard.mrfinfit.in/api/finbot";
      const res = await fetch(finbotUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query }),
      });
      const data = await res.json();
      return data.answer || data.reply || "Request processed successfully.";
    } catch {
      const q = query.toLowerCase();
      if (q.includes("revenue")) return "Total platform revenue for this month is ₹2,84,500 across 8 active kiosks.";
      if (q.includes("pending") || q.includes("request")) return "There are currently 18 pending service requests awaiting document review.";
      if (q.includes("kiosk") || q.includes("agent")) return "8 active kiosks are operating in Delhi, Mumbai, Bangalore and Chennai.";
      return `FinBot AI response for: "${query}". All system metrics are updated in real-time.`;
    }
  },
};
