/**
 * FinFit API Client Module
 * Maps all backend services: Auth, Dashboard, Services, Documents, Pricing, Offers, Requests, Payments, Commissions, Kiosks, Leads.
 * Includes direct API fetch calls + built-in fallback dataset for instant offline execution.
 */

const API_BASE = "http://localhost:3000";

// Internal state storage for active session
let currentAuthUser = {
  id: "usr_admin_01",
  name: "Alexander Vance",
  email: "admin@finfit.io",
  role: "ADMIN", // Default role can be ADMIN, AGENT, or CUSTOMER
  phone: "+91 9876543210"
};

// Simulated mock database fallback
const mockDB = {
  services: [
    { id: "srv_tax_01", name: "Income Tax Filing (ITR-1/4)", description: "Complete individual tax computation, deduction optimization, and e-filing.", isActive: true, price: 1499 },
    { id: "srv_gst_02", name: "GST Registration & Monthly Returns", description: "Seamless GST registration and automated GSTR-1 / GSTR-3B filings.", isActive: true, price: 2999 },
    { id: "srv_comp_03", name: "Private Limited Company Incorporation", description: "End-to-end incorporation including Name Reservation, DSC, DIN, and SPICe+ form.", isActive: true, price: 7999 },
    { id: "srv_audit_04", name: "Financial Audit & Balance Sheet Certification", description: "Certified chartered accountant audit statement and balance sheet verification.", isActive: true, price: 12500 }
  ],

  documentTypes: [
    { id: "doc_pan", name: "PAN Card", description: "Permanent Account Number copy", isRequired: true, fields: [{ name: "PAN Number", type: "TEXT", required: true }] },
    { id: "doc_aadhaar", name: "Aadhaar Card", description: "Government Identification Document", isRequired: true, fields: [{ name: "Aadhaar Number", type: "PHONE", required: true }] },
    { id: "doc_form16", name: "Form 16 / Salary Slips", description: "Income proof document", isRequired: false, fields: [{ name: "Employer Name", type: "TEXT", required: true }, { name: "Gross Salary", type: "NUMBER", required: true }] }
  ],

  offers: [
    { id: "off_launch", code: "FINFIT20", discountType: "PERCENTAGE", value: 20, description: "Launch offer: 20% discount on all filings", isActive: true },
    { id: "off_kiosk", code: "AGENTFLAT500", discountType: "FLAT", value: 500, description: "Flat ₹500 discount for kiosk referrals", isActive: true }
  ],

  taxes: [
    { id: "tax_gst", name: "GST (Standard)", ratePercent: 18, isDefault: true }
  ],

  requests: [
    {
      id: "req_99812",
      serviceId: "srv_tax_01",
      serviceName: "Income Tax Filing (ITR-1/4)",
      customerName: "Rahul Sharma",
      customerPhone: "+91 9988776655",
      status: "PROCESSING",
      amount: 1499,
      taxAmount: 269.82,
      discountAmount: 299.80,
      totalAmount: 1469.02,
      createdAt: "2026-07-20T14:30:00Z",
      kioskId: "kiosk_delhi_01",
      deliverableUrl: null
    },
    {
      id: "req_99813",
      serviceId: "srv_gst_02",
      serviceName: "GST Registration & Monthly Returns",
      customerName: "Priya Malhotra",
      customerPhone: "+91 9811223344",
      status: "COMPLETED",
      amount: 2999,
      taxAmount: 539.82,
      discountAmount: 0,
      totalAmount: 3538.82,
      createdAt: "2026-07-18T10:15:00Z",
      kioskId: "kiosk_delhi_01",
      deliverableUrl: "https://example.com/deliverables/gst_cert_99813.pdf"
    },
    {
      id: "req_99814",
      serviceId: "srv_comp_03",
      serviceName: "Private Limited Company Incorporation",
      customerName: "Vikram Mehta",
      customerPhone: "+91 9766554433",
      status: "DOCUMENTS_REQUIRED",
      amount: 7999,
      taxAmount: 1439.82,
      discountAmount: 1599.80,
      totalAmount: 7839.02,
      createdAt: "2026-07-22T16:45:00Z",
      kioskId: "kiosk_mumbai_02",
      deliverableUrl: null
    }
  ],

  leads: [
    { id: "ld_01", clientName: "Amit Verma", clientPhone: "+91 9123456780", serviceInterest: "Income Tax Filing", status: "PENDING", createdAt: "2026-07-22" },
    { id: "ld_02", clientName: "Neha Kapoor", clientPhone: "+91 9871122334", serviceInterest: "GST Registration", status: "CLAIMED", createdAt: "2026-07-21" }
  ],

  commissions: [
    { id: "com_01", requestId: "req_99813", agentName: "Kiosk Agent Delhi", amount: 450, status: "PAID", type: "PERCENTAGE", role: "PRIMARY", createdAt: "2026-07-18" },
    { id: "com_02", requestId: "req_99812", agentName: "Kiosk Agent Delhi", amount: 220, status: "PENDING", type: "FLAT", role: "PRIMARY", createdAt: "2026-07-20" }
  ],

  kiosk: {
    id: "kiosk_delhi_01",
    agentName: "Kiosk Agent Delhi",
    latitude: "28.6139",
    longitude: "77.2090",
    city: "New Delhi",
    address: "Connaught Place Financial Hub, Block C"
  }
};

/**
 * Universal fetch wrapper with error handling and offline mock fallback
 */
async function apiCall(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers
      },
      ...options
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data;
  } catch (err) {
    console.warn(`API call to ${endpoint} failed or backend offline. Using simulated data state.`, err);
    return resolveMock(endpoint, options);
  }
}

/**
 * Mock resolution logic for demonstration mode
 */
function resolveMock(endpoint, options) {
  const method = (options.method || "GET").toUpperCase();

  // Admin Dashboard
  if (endpoint === "/dashboard/admin") {
    return {
      success: true,
      data: {
        totalUsers: 148,
        totalCustomers: 112,
        totalAgents: 36,
        totalKiosks: 28,
        serviceRequests: { total: mockDB.requests.length, completed: 1, pending: 1, rejected: 0 },
        totalRevenue: 128450,
        pendingCommissionPayout: 14200
      }
    };
  }

  // Agent Dashboard
  if (endpoint === "/dashboard/agent") {
    return {
      success: true,
      data: {
        kioskId: mockDB.kiosk.id,
        totalClients: 42,
        linkedClients: 38,
        pendingClients: 4,
        totalServiceRequests: 29,
        pendingEarnings: 3450,
        totalEarnings: 18900
      }
    };
  }

  // Customer Dashboard
  if (endpoint === "/dashboard/customer") {
    return {
      success: true,
      data: {
        customerId: "cust_rahul_01",
        serviceRequests: { total: mockDB.requests.length, pending: 1, completed: 1, rejected: 0 },
        payments: { total: 2, totalAmount: 5007.84 }
      }
    };
  }

  // Revenue Analytics
  if (endpoint.startsWith("/analytics/revenue")) {
    return {
      success: true,
      data: {
        total: 128450,
        totalTax: 23121,
        totalDiscount: 14200,
        transactionCount: 84,
        breakdown: [
          { serviceId: "srv_tax_01", serviceName: "Income Tax Filing", amount: 48500, count: 32 },
          { serviceId: "srv_gst_02", serviceName: "GST Registration", amount: 38900, count: 13 },
          { serviceId: "srv_comp_03", serviceName: "Company Incorporation", amount: 41050, count: 5 }
        ]
      }
    };
  }

  // Agent Leaderboard Analytics
  if (endpoint.startsWith("/analytics/agents")) {
    return {
      success: true,
      data: [
        { agentId: "ag_01", agentName: "Rajesh Kumar (Delhi Kiosk)", leads: 28, customers: 24, requestCount: 19, totalEarned: 12400, pendingEarnings: 1800 },
        { agentId: "ag_02", agentName: "Sneha Patel (Mumbai Kiosk)", leads: 22, customers: 18, requestCount: 15, totalEarned: 9800, pendingEarnings: 1200 },
        { agentId: "ag_03", agentName: "Vikram Reddy (Bangalore Kiosk)", leads: 19, customers: 14, requestCount: 11, totalEarned: 7600, pendingEarnings: 950 }
      ]
    };
  }

  // Service Catalog
  if (endpoint.startsWith("/services")) {
    if (method === "POST") {
      const body = JSON.parse(options.body || "{}");
      const newSrv = { id: `srv_${Date.now()}`, ...body, isActive: true, price: body.price || 1999 };
      mockDB.services.push(newSrv);
      return { success: true, data: newSrv };
    }
    return { success: true, data: mockDB.services };
  }

  // Service Requests
  if (endpoint.startsWith("/service-requests")) {
    if (method === "POST") {
      const body = JSON.parse(options.body || "{}");
      const newReq = {
        id: `req_${Math.floor(10000 + Math.random() * 90000)}`,
        serviceId: body.serviceId,
        serviceName: mockDB.services.find(s => s.id === body.serviceId)?.name || "Financial Service",
        customerName: currentAuthUser.name,
        customerPhone: currentAuthUser.phone,
        status: "PENDING",
        totalAmount: body.amount || 1499,
        createdAt: new Date().toISOString()
      };
      mockDB.requests.unshift(newReq);
      return { success: true, data: newReq };
    }
    return { success: true, data: mockDB.requests };
  }

  // Offers & Coupons Validation
  if (endpoint === "/offers/validate" && method === "POST") {
    const { code, amount } = JSON.parse(options.body || "{}");
    const offer = mockDB.offers.find(o => o.code.toUpperCase() === (code || "").toUpperCase() && o.isActive);
    if (!offer) return { success: false, error: "Invalid or expired coupon code" };
    
    const discount = offer.discountType === "PERCENTAGE" 
      ? (amount * offer.value) / 100 
      : offer.value;
    return { success: true, data: { offer, discountAmount: discount, finalAmount: amount - discount } };
  }

  // Fallback default
  return { success: true, data: [] };
}

// Export API Methods
window.FinfitAPI = {
  getCurrentUser: () => currentAuthUser,
  setCurrentRole: (role) => {
    currentAuthUser.role = role;
    if (role === "AGENT") currentAuthUser.name = "Delhi Kiosk Agent";
    if (role === "CUSTOMER") currentAuthUser.name = "Rahul Sharma";
    if (role === "ADMIN") currentAuthUser.name = "Alexander Vance";
  },
  fetchAdminDashboard: () => apiCall("/dashboard/admin"),
  fetchAgentDashboard: () => apiCall("/dashboard/agent"),
  fetchCustomerDashboard: () => apiCall("/dashboard/customer"),
  fetchRevenueAnalytics: () => apiCall("/analytics/revenue"),
  fetchAgentAnalytics: () => apiCall("/analytics/agents"),
  fetchServices: () => apiCall("/services"),
  createService: (data) => apiCall("/services", { method: "POST", body: JSON.stringify(data) }),
  fetchRequests: () => apiCall("/service-requests"),
  createRequest: (data) => apiCall("/service-requests", { method: "POST", body: JSON.stringify(data) }),
  validateOffer: (code, amount) => apiCall("/offers/validate", { method: "POST", body: JSON.stringify({ code, amount }) }),
  fetchDocumentTypes: () => apiCall("/document-types"),
  fetchOffers: () => apiCall("/offers"),
  fetchLeads: () => apiCall("/leads"),
  fetchCommissions: () => apiCall("/commissions")
};
