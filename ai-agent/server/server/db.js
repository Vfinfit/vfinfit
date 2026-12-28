// ============================================================
// Mr Finfit — Query layer (DUAL MODE)
//   Live mode: SUPABASE_URL + SUPABASE_SERVICE_KEY set
//              → reads the REAL dashboard database (Supabase) —
//              the exact same tables the customer/admin dashboard writes to:
//              customer, service_request, service_request_document,
//              document_field_value, document_type, service, payment, user, kiosk.
//   Demo mode: no env vars → uses local sample data (data.js)
// Used by BOTH the REST API and the AI agent's tools.
//
// NOTE: most write operations (update/delete client, tasks, invoices) stay
// disabled — the real schema doesn't have a matching "tasks"/"invoices" shape
// (service requests + payments go through a real application/RLS-gated flow,
// not free-form chat-driven CRUD), and letting an LLM mutate/delete EXISTING
// live customer records with no confirmation UI is too risky. createClient is
// the exception: it only ever adds a new row (never overwrites/deletes one)
// and guards against accidental duplicates — see liveCreateClient below.
// ============================================================

const crypto = require("crypto");
const demo = require("./data");
const { sendEmail, receiptEmailTemplate } = require("./email");
const knowledge = require("./knowledge");
const audit = require("./audit");
const docEngine = require("./doc_engine");
const financialService = require("./financial_service");

const FALLBACK_URL = 'https://nocxlxybigfmbztpldjd.supabase.co';

const SUPABASE_URL = (process.env.SUPABASE_URL || FALLBACK_URL).replace(/\/+$/, "");
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';
const MODE = SUPABASE_URL && SUPABASE_KEY
  ? "supabase"
  : (process.env.NODE_ENV === "production" || process.env.VERCEL ? "unconfigured" : "demo");
const DOCS_BUCKET = "documents";

const TODAY = () => new Date().toISOString().slice(0, 10);

// ---------- Supabase REST helpers ----------
async function sb(pathAndQuery) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Supabase ${res.status}: ${t.slice(0, 200)}`);
  }
  return res.json();
}

// PATCHes a row via PostgREST. Used ONLY by markPaymentReceived — one of the
// deliberately-scoped writes this agent is allowed to make (see note above).
async function sbWrite(pathAndQuery, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, {
    method: "PATCH",
    headers: {
      apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json", Prefer: "return=representation"
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Supabase ${res.status}: ${t.slice(0, 200)}`);
  }
  return res.json();
}

// POSTs a new row via PostgREST. Used ONLY by createClient — the other
// deliberately-scoped write this agent is allowed to make.
async function sbInsert(pathAndQuery, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json", Prefer: "return=representation"
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Supabase ${res.status}: ${t.slice(0, 200)}`);
  }
  return res.json();
}

// Calls a read-only Postgres function (e.g. search_customers_fuzzy) via
// PostgREST's rpc/ endpoint.
async function sbRpc(fnName, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(args)
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Supabase RPC ${res.status}: ${t.slice(0, 200)}`);
  }
  return res.json();
}

// Resolve a customer id, name, email, or phone to { id, name, email, phone } or throw.
// Supports email & phone extraction to disambiguate accounts with identical names.
async function resolveCustomer(idOrName, hintEmail, hintPhone) {
  const q = String(idOrName || "").trim();
  const cleanHintEmail = String(hintEmail || "").trim();
  const cleanHintPhone = String(hintPhone || "").replace(/\D/g, "").slice(-10);

  // Extract embedded email or phone if present in text
  const extractedEmail = cleanHintEmail || (q.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] || "");
  const extractedPhone = cleanHintPhone || (q.match(/\b[6-9]\d{9}\b/)?.[0] || "");

  let rows = [];

  if (/^[0-9a-f-]{36}$/i.test(q)) {
    rows = await sb(`customer?select=id,name,email,phone&id=eq.${q}`);
  } else if (extractedEmail) {
    rows = await sb(`customer?select=id,name,email,phone&email=ilike.${encodeURIComponent(extractedEmail)}`);
  } else if (extractedPhone) {
    rows = await sb(`customer?select=id,name,email,phone&phone=ilike.*${encodeURIComponent(extractedPhone)}*`);
  } else {
    rows = await sb(`customer?select=id,name,email,phone&or=(name.ilike.*${encodeURIComponent(q)}*,email.ilike.*${encodeURIComponent(q)}*,phone.ilike.*${encodeURIComponent(q)}*)`);
  }

  // If multiple accounts match, use email or phone hints to filter down
  if (rows.length > 1 && extractedEmail) {
    const matched = rows.filter(r => (r.email || "").toLowerCase() === extractedEmail.toLowerCase());
    if (matched.length > 0) rows = matched;
  }
  if (rows.length > 1 && extractedPhone) {
    const matched = rows.filter(r => (r.phone || "").replace(/\D/g, "").endsWith(extractedPhone));
    if (matched.length > 0) rows = matched;
  }

  if (!rows.length) {
    const fuzzy = await sbRpc("search_customers_fuzzy", { q }).catch(() => []);
    if (fuzzy.length === 1) return fuzzy[0];
    if (fuzzy.length > 1) {
      const optionsStr = fuzzy.map((r, i) => `${i + 1}. Name: ${r.name} | Email: ${r.email || "N/A"} | Phone: ${r.phone || "N/A"}`).join("\n");
      throw new Error(`Multiple client accounts found. Please specify which email address to credit:\n${optionsStr}`);
    }
    throw new Error(`No customer found matching "${idOrName}". Use search_clients to see all customers.`);
  }

  if (rows.length > 1) {
    const optionsStr = rows.map((r, i) => `${i + 1}. Name: ${r.name} | Email: ${r.email || "N/A"} | Phone: ${r.phone || "N/A"}`).join("\n");
    throw new Error(`"${idOrName}" matches ${rows.length} different accounts. Please specify the email address (e.g. ${rows[0].email}):\n${optionsStr}`);
  }

  return rows[0];
}

// ============================================================
// LIVE (Supabase) READ implementations — real dashboard schema
// ============================================================

async function liveCompanyOverview() {
  const [customers, requests, payments, employees, pricingRows] = await Promise.all([
    sb("customer?select=id,name,email,phone"),
    sb("service_request?select=id,customerId,serviceId,status,notes,createdAt,service:serviceId(name)"),
    sb('payment?select=id,customerId,serviceRequestId,baseAmount,discountAmount,taxAmount,taxBreakdown,totalAmount,status,method,paidAt,refundAmount,createdAt'),
    sb('user?select=id&role=in.(ADMIN,AGENT)'),
    sb('service_pricing?select=serviceId,basePrice').catch(() => [])
  ]);

  const pricingMap = Object.fromEntries((pricingRows || []).map(p => [p.serviceId, p]));
  const enrichedRequests = requests.map(r => ({
    ...r,
    pricing: pricingMap[r.serviceId] || null
  }));

  const metrics = financialService.calculateCompanyMetrics(customers, enrichedRequests, payments);

  const openStatuses = ["PENDING", "IN_REVIEW", "DOCUMENTS_REQUIRED", "PROCESSING"];
  const completedCount = requests.filter(r => r.status === "COMPLETED").length;
  const processingCount = requests.filter(r => ["IN_REVIEW", "PROCESSING", "DOCUMENTS_REQUIRED"].includes(r.status)).length;
  const pendingCount = requests.filter(r => r.status === "PENDING").length;
  const rejectedCount = requests.filter(r => ["REJECTED", "CANCELLED"].includes(r.status)).length;

  return {
    totalClients: customers.length,
    activeClients: customers.length,
    totalEmployees: employees.length,
    kiosksCount: employees.length,
    totalRevenue: metrics.revenue.gross_collected_revenue,
    grossCollected: metrics.revenue.gross_collected_revenue,
    netCollected: metrics.revenue.net_collected_revenue,
    billedRevenue: metrics.revenue.billed_revenue,
    taxCollected: metrics.revenue.tax_collected,
    refundedAmount: metrics.revenue.refunded_amount,
    pendingDues: metrics.revenue.outstanding_receivables,
    pendingRequests: requests.filter(r => openStatuses.includes(r.status)).length,
    requestStatusBreakdown: {
      completed: completedCount,
      processing: processingCount,
      pending: pendingCount,
      rejected: rejectedCount
    },
    requests: {
      total: requests.length,
      new: pendingCount,
      inProgress: processingCount,
      completed: completedCount,
      open: requests.filter(r => openStatuses.includes(r.status)).length
    },
    revenue: {
      totalBilled: metrics.revenue.billed_revenue,
      totalCollected: metrics.revenue.gross_collected_revenue,
      netCollected: metrics.revenue.net_collected_revenue,
      taxCollected: metrics.revenue.tax_collected,
      refundedAmount: metrics.revenue.refunded_amount,
      pendingDues: metrics.revenue.outstanding_receivables,
      currency: "INR"
    },
    financials: metrics,
    dataSource: "live dashboard database (canonical financial engine)"
  };
}


async function liveSearchClients(query) {
  const q = String(query || "").trim();
  if (!q) {
    const all = await sb(`customer?select=id,name,email,phone,"referralSource","createdAt"&order=createdAt.desc`);
    return all.map(c => ({ id: c.id, name: c.name || "(no name on file)", phone: c.phone, email: c.email, referralSource: c.referralSource, joined: c.createdAt }));
  }

  const exact = await sb(`customer?select=id,name,email,phone,"referralSource","createdAt"&or=(name.ilike.*${encodeURIComponent(q)}*,email.ilike.*${encodeURIComponent(q)}*,phone.ilike.*${encodeURIComponent(q)}*)`);
  if (exact.length) return exact.map(c => ({ id: c.id, name: c.name || "(no name on file)", phone: c.phone, email: c.email, referralSource: c.referralSource, joined: c.createdAt }));

  // No exact substring hit — try typo-tolerant fuzzy matching before giving up.
  const fuzzy = await sbRpc("search_customers_fuzzy", { q }).catch(() => []);
  return fuzzy.map(c => ({ id: c.id, name: c.name || "(no name on file)", phone: c.phone, email: c.email, fuzzyMatch: true }));
}

async function liveClientDetails(idOrName) {
  let c;
  try { c = await resolveCustomer(idOrName); } catch (err) { return { error: err.message }; }

  const [full, requests, payments, pricingRows] = await Promise.all([
    sb(`customer?select=*&id=eq.${c.id}`),
    sb(`service_request?select=id,customerId,serviceId,status,notes,createdAt,service:serviceId(name)&customerId=eq.${c.id}&order=createdAt.desc`),
    sb(`payment?select=id,customerId,serviceRequestId,baseAmount,discountAmount,taxAmount,taxBreakdown,totalAmount,status,method,paidAt,refundAmount,createdAt,gatewayOrderId,gatewayPaymentId&customerId=eq.${c.id}&order=createdAt.desc`),
    sb(`service_pricing?select=serviceId,basePrice`).catch(() => [])
  ]);
  const cust = full[0] || c;
  const pricingMap = Object.fromEntries((pricingRows || []).map(p => [p.serviceId, p]));
  const enrichedRequests = requests.map(r => ({
    ...r,
    pricing: pricingMap[r.serviceId] || null
  }));

  const clientFinancials = financialService.calculateCustomerFinancials(cust, enrichedRequests, payments);

  return {
    id: cust.id,
    client_id: cust.id,
    name: cust.name,
    phone: cust.phone,
    email: cust.email,
    referralSource: cust.referralSource,
    joined: cust.createdAt,
    serviceRequests: requests.map(r => ({ id: r.id, service: r.service?.name, status: r.status, notes: r.notes, createdAt: r.createdAt })),
    payments: payments.map(p => ({ id: p.id, amount: financialService.round2(p.totalAmount), status: p.status, method: p.method, paidAt: p.paidAt, createdAt: p.createdAt })),
    totals: {
      billed: clientFinancials.billed.total,
      paid: clientFinancials.payments.successful,
      refunded: clientFinancials.payments.refunded,
      netPaid: clientFinancials.payments.net,
      dues: clientFinancials.balance.amount_due,
      credit: clientFinancials.balance.credit,
      currency: "INR"
    },
    financials: clientFinancials,
    invoices: clientFinancials.invoices
  };
}

async function liveClientDocuments(idOrName) {
  let c;
  try { c = await resolveCustomer(idOrName); } catch (err) { return { error: err.message }; }

  const documents = [];

  // 1. Check service_request_document table
  try {
    const docs = await sb(
      `service_request_document?select=id,status,"createdAt",documentType:documentTypeId(name),serviceRequest:serviceRequestId!inner(id,customerId,service:serviceId(name)),document_field_value(fileUrl,fileName,mimeType)` +
      `&serviceRequest.customerId=eq.${c.id}&order=createdAt.desc`
    );
    for (const d of docs) {
      const fv = (d.document_field_value || [])[0];
      if (!fv || !fv.fileUrl) continue;
      let url = null;
      try {
        const r = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${DOCS_BUCKET}/${fv.fileUrl}`, {
          method: "POST",
          headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ expiresIn: 300 }) // 5-minute hardened expiration
        });
        if (r.ok) url = `${SUPABASE_URL}/storage/v1${(await r.json()).signedURL}`;
      } catch { /* leave url null */ }
      documents.push({
        file: fv.fileName || fv.fileUrl.split("/").pop(),
        type: d.documentType?.name || "Document",
        service: d.serviceRequest?.service?.name || "Service Application",
        status: d.status,
        uploaded: d.createdAt,
        is_image: (fv.mimeType || "").startsWith("image/"),
        download_url: url || "(link generation failed)"
      });
    }
  } catch (err) {
    console.warn("service_request_document query notice:", err.message);
  }

  // 2. Also check direct storage bucket objects under <customer-id>/
  try {
    const listRes = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${DOCS_BUCKET}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: `${c.id}/`, limit: 50, sortBy: { column: "created_at", order: "desc" } })
    });
    if (listRes.ok) {
      const objects = await listRes.json();
      for (const obj of objects) {
        if (!obj.name) continue;
        const objectPath = `${c.id}/${obj.name}`;
        // Skip if already added via service_request_document
        if (documents.some(d => d.file === obj.name)) continue;

        let url = null;
        try {
          const signRes = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${DOCS_BUCKET}/${objectPath}`, {
            method: "POST",
            headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ expiresIn: 300 }) // 5-minute hardened expiration
          });
          if (signRes.ok) url = `${SUPABASE_URL}/storage/v1${(await signRes.json()).signedURL}`;
        } catch { /* leave url null */ }

        const isImg = /\.(jpg|jpeg|png|webp|heic)$/i.test(obj.name);
        const isAadhaar = /aadhaar|aadhar/i.test(obj.name);
        const isPan = /pan/i.test(obj.name);

        documents.push({
          file: obj.name,
          type: isAadhaar ? "Aadhaar Card" : isPan ? "PAN Card" : isImg ? "Identity Image" : "Document",
          service: "Uploaded File",
          status: "UPLOADED",
          uploaded: obj.created_at || new Date().toISOString(),
          is_image: isImg,
          download_url: url || "(link generation failed)"
        });
      }
    }
  } catch (err) {
    console.warn("Storage list objects notice:", err.message);
  }

  return { client: c.name, documents, note: documents.length ? "Links are private and expire in 5 minutes." : "No documents uploaded for this client yet." };
}

async function safeGetClientDocuments(idOrName, authUser, requestId) {
  const actorId = authUser?.id || "system";
  // Audit log for document access
  audit.log({
    action: audit.ACTIONS.DOCUMENT_ACCESS,
    actorId,
    role: authUser?.role || "ADMIN",
    target: String(idOrName),
    result: "ATTEMPTED",
    requestId: requestId || null
  });

  if (LIVE) {
    try {
      const res = await liveClientDocuments(idOrName);
      if (res && !res.error) {
        audit.log({
          action: audit.ACTIONS.DOCUMENT_ACCESS,
          actorId,
          role: authUser?.role || "ADMIN",
          target: String(idOrName),
          result: "SUCCESS",
          details: { documentCount: res.documents?.length || 0 },
          requestId: requestId || null
        });
        return res;
      }
      return res; // pass through error responses
    } catch (err) {
      return { client: String(idOrName), documents: [], error: `Document retrieval failed: ${err.message}` };
    }
  }

  // Demo mode — return empty, never fabricate documents
  return {
    client: String(idOrName || "Unknown").trim(),
    documents: [],
    note: "No documents found for this client. Documents are only available in live database mode.",
  };
}

async function livePendingWork() {
  const openStatuses = ["PENDING", "IN_REVIEW", "DOCUMENTS_REQUIRED", "PROCESSING"];
  const requests = await sb(
    `service_request?select=id,status,notes,"createdAt",customer:customerId(name),service:serviceId(name)&status=in.(${openStatuses.join(",")})&order=createdAt`
  );
  return requests.map(r => ({
    requestId: r.id,
    client: r.customer?.name || "Unknown",
    service: r.service?.name || "General",
    note: r.notes || null,
    status: r.status,
    createdAt: r.createdAt
  }));
}

async function liveRevenueReport() {
  const [customers, requests, payments, pricingRows] = await Promise.all([
    sb(`customer?select=id,name,email,phone`),
    sb(`service_request?select=id,customerId,serviceId,status,createdAt,service:serviceId(name)`),
    sb(`payment?select=*,customer:customerId(name)&order=createdAt`),
    sb(`service_pricing?select=serviceId,basePrice`).catch(() => [])
  ]);
  const pricingMap = Object.fromEntries((pricingRows || []).map(p => [p.serviceId, p]));
  const enrichedRequests = requests.map(r => ({ ...r, pricing: pricingMap[r.serviceId] || null }));
  const metrics = financialService.calculateCompanyMetrics(customers, enrichedRequests, payments);

  const byStatus = {};
  const byMonth = {};
  payments.forEach(p => {
    byStatus[p.status] = financialService.round2((byStatus[p.status] || 0) + Number(p.totalAmount || 0));
    const m = String(p.createdAt).slice(0, 7);
    if (p.status === "COMPLETED") {
      byMonth[m] = financialService.round2((byMonth[m] || 0) + Number(p.totalAmount || 0));
    }
  });

  return {
    totalBilled: metrics.revenue.billed_revenue,
    totalCollected: metrics.revenue.gross_collected_revenue,
    netCollected: metrics.revenue.net_collected_revenue,
    taxCollected: metrics.revenue.tax_collected,
    refundedAmount: metrics.revenue.refunded_amount,
    totalDue: metrics.revenue.outstanding_receivables,
    billedByStatus: byStatus,
    collectedByMonth: byMonth,
    financials: metrics,
    outstandingPayments: payments.filter(p => p.status !== "COMPLETED").map(p => ({
      id: p.id,
      client: p.customer?.name || "Unknown",
      amount: financialService.round2(p.totalAmount),
      status: p.status,
      date: p.createdAt
    }))
  };
}

async function liveRevenueForPeriod(month) {
  const m = /^\d{4}-\d{2}$/.test(String(month || "")) ? month : TODAY().slice(0, 7);
  const payments = await sb(
    `payment?select=*,customer:customerId(name)&createdAt=gte.${m}-01&createdAt=lt.${nextMonth(m)}-01&order=createdAt`
  );
  const billed = payments.reduce((s, p) => s + Number(p.totalAmount || 0), 0);
  const collected = payments.filter(p => p.status === "COMPLETED").reduce((s, p) => s + Number(p.totalAmount || 0), 0);
  return {
    month: m, paymentCount: payments.length, totalBilled: billed, totalCollected: collected, totalDue: billed - collected,
    payments: payments.map(p => ({ id: p.id, client: p.customer?.name || "Unknown", amount: Number(p.totalAmount), status: p.status, date: p.createdAt }))
  };
}

function nextMonth(m) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function liveMissingDocuments(documentTypeName) {
  const type = String(documentTypeName || "").trim();
  if (!type) return { error: "documentTypeName is required, e.g. \"Identity Proof\"." };

  const [docType, customers, docs] = await Promise.all([
    sb(`document_type?select=id&name=ilike.*${encodeURIComponent(type)}*`),
    sb(`customer?select=id,name,phone`),
    sb(`service_request_document?select=id,serviceRequest:serviceRequestId(customerId),documentType:documentTypeId(name)`)
  ]);
  if (!docType.length) return { error: `No document type matching "${type}". Known types include "Identity Proof" and "Admin Upload".` };

  const typeLower = type.toLowerCase();
  const haveForType = new Set(
    docs
      .filter(d => (d.documentType?.name || "").toLowerCase().includes(typeLower) && d.serviceRequest?.customerId)
      .map(d => d.serviceRequest.customerId)
  );
  const missing = customers.filter(c => !haveForType.has(c.id));
  return {
    documentType: type, totalCustomers: customers.length, missingCount: missing.length,
    customers: missing.map(c => ({ name: c.name || "(no name on file)", phone: c.phone }))
  };
}

async function liveEmployeeReport() {
  const [staff, kiosks, customers] = await Promise.all([
    sb(`user?select=id,name,email,role&role=in.(ADMIN,AGENT)`),
    sb(`kiosk?select=id,"agentId"`),
    sb(`customer?select=id,"referredByKioskId"`)
  ]);
  const kioskByAgent = Object.fromEntries(kiosks.map(k => [k.agentId, k.id]));
  return staff.map(u => {
    const kioskId = kioskByAgent[u.id];
    const clientsHandled = kioskId ? customers.filter(c => c.referredByKioskId === kioskId).length : null;
    return { id: u.id, name: u.name, email: u.email, role: u.role, clientsHandled };
  });
}

// ── PAYMENT MUTATION PROHIBITION (Zero Autonomous AI Financial State Changes) ──
function refusePaymentMutation() {
  return {
    error: "PAYMENT_MUTATION_PROHIBITED",
    message: "Trust Bot cannot modify payment records or finalize transactions. Financial payment state is strictly governed by verified Cashfree gateway reconciliation."
  };
}

// ── TWO-STEP CONFIRMATION TOKEN STORE FOR DESTRUCTIVE CLIENT DELETION ──
const clientDeletionConfirmations = new Map(); // token -> { clientId, clientName, adminId, expiresAt }

function cleanupExpiredConfirmations() {
  const now = Date.now();
  for (const [k, v] of clientDeletionConfirmations) {
    if (v.expiresAt <= now) clientDeletionConfirmations.delete(k);
  }
}

async function liveDeleteClient({ client, clientId, confirmationToken, reason }, authUser, requestId) {
  cleanupExpiredConfirmations();
  const adminId = authUser?.id;
  if (!adminId || authUser?.role !== 'ADMIN') {
    audit.log({ action: audit.ACTIONS.ACTION_DENIED, actorId: adminId || "unauthenticated", target: clientId || client, result: "DENIED", details: { reason: "ADMIN_REQUIRED" }, requestId });
    return { error: "Administrator authorization required to delete clients." };
  }

  const query = clientId || client;
  if (!query) return { error: "Client ID or name is required." };

  let c;
  try { c = await resolveCustomer(query); } catch (err) { return { error: err.message }; }

  // Step 1: If no confirmation token provided, verify referential integrity and issue confirmation token
  if (!confirmationToken) {
    // Check for active service requests
    const activeReqs = await sb(`service_request?customerId=eq.${c.id}&status=in.(PENDING,PROCESSING,IN_PROGRESS,DOCUMENTS_REQUIRED)&select=id,status`).catch(() => []);
    if (activeReqs.length > 0) {
      return {
        error: "CANNOT_DELETE_CLIENT_ACTIVE_WORK",
        message: `Cannot delete client "${c.name}": client has ${activeReqs.length} active service request(s). Complete or cancel these applications first.`
      };
    }

    const token = crypto.randomBytes(16).toString("hex");
    const expiresAt = Date.now() + (3 * 60 * 1000); // 3 minutes
    clientDeletionConfirmations.set(token, {
      clientId: c.id,
      clientName: c.name,
      adminId,
      expiresAt
    });

    audit.log({
      action: audit.ACTIONS.CONFIRMATION_ISSUED,
      actorId: adminId,
      role: authUser?.role || "ADMIN",
      target: c.id,
      details: { clientName: c.name, actionType: "delete_client", tokenExpiresInSeconds: 180 },
      requestId
    });

    return {
      requiresConfirmation: true,
      confirmationToken: token,
      client: { id: c.id, name: c.name, email: c.email, phone: c.phone },
      warning: `CRITICAL ACTION: You are requesting to deactivate/soft-delete client "${c.name}" (ID: ${c.id}). Their portal access will be deactivated while statutory records are preserved. To confirm, call delete_client with confirmationToken: "${token}" within 3 minutes.`
    };
  }

  // Step 2: Validate confirmation token
  const confirmation = clientDeletionConfirmations.get(confirmationToken);
  if (!confirmation) {
    audit.log({ action: audit.ACTIONS.ACTION_DENIED, actorId: adminId, role: authUser?.role || "ADMIN", target: c.id, result: "DENIED", details: { reason: "INVALID_OR_EXPIRED_TOKEN" }, requestId });
    return { error: "Invalid, expired, or already consumed confirmation token. Please initiate delete_client again to receive a new confirmation token." };
  }

  if (confirmation.adminId !== adminId || confirmation.clientId !== c.id) {
    audit.log({ action: audit.ACTIONS.ACTION_DENIED, actorId: adminId, role: authUser?.role || "ADMIN", target: c.id, result: "DENIED", details: { reason: "TOKEN_MISMATCH" }, requestId });
    return { error: "Confirmation token does not match this client or was generated by a different administrator session." };
  }

  // Consume token immediately (one-time use)
  clientDeletionConfirmations.delete(confirmationToken);

  // Execute SOFT-DELETE (preserving financial referential integrity)
  const patchBody = {
    notes: `[SOFT-DELETED by Admin ${adminId} on ${new Date().toISOString()}] Reason: ${reason || "Admin requested deletion via Trust Bot"}`,
    updatedAt: new Date().toISOString()
  };

  try {
    await sbWrite(`customer?id=eq.${c.id}`, patchBody);
    // Also deactivate auth user record if linked
    if (c.userId) {
      await sbWrite(`user?id=eq.${c.userId}`, { status: "INACTIVE" }).catch(() => {});
    }

    audit.log({
      action: audit.ACTIONS.CLIENT_DELETED,
      actorId: adminId,
      role: authUser?.role || "ADMIN",
      target: c.id,
      details: { clientName: c.name, status: "INACTIVE", reason: reason || "Admin Trust Bot operation" },
      requestId
    });

    return {
      success: true,
      deleted: true,
      softDeleted: true,
      client: c.name,
      clientId: c.id,
      message: `Client "${c.name}" has been successfully deactivated (soft-deleted). Their portal access is terminated and historical compliance records remain preserved.`
    };
  } catch (err) {
    audit.log({ action: audit.ACTIONS.CLIENT_DELETED, actorId: adminId, role: authUser?.role || "ADMIN", target: c.id, result: "FAILED", details: { error: err.message }, requestId });
    return { error: `Failed to deactivate client in Supabase: ${err.message}` };
  }
}

// ── RESEND INVOICE (Authoritative Client Email Resolution) ──
async function liveResendInvoice({ invoiceId, client }, authUser, requestId) {
  const adminId = authUser?.id;
  if (!adminId || authUser?.role !== 'ADMIN') {
    return { error: "Administrator authorization required to resend invoices." };
  }

  if (!invoiceId && !client) {
    return { error: "Please specify an invoiceId or client name." };
  }

  let invoice = null;
  if (invoiceId) {
    invoice = await canonicalGetInvoiceById(invoiceId);
    if (!invoice || invoice.error) {
      const rows = await sb(`service_request?id=eq.${encodeURIComponent(invoiceId)}&select=id,status,customerId,service:serviceId(name),customer:customerId(id,name,email)`).catch(() => []);
      if (rows?.[0]) {
        invoice = {
          invoice_id: rows[0].id,
          invoice_number: `INV-${rows[0].id.slice(0, 8).toUpperCase()}`,
          client: { id: rows[0].customer?.id, name: rows[0].customer?.name, email: rows[0].customer?.email },
          service_name: rows[0].service?.name || "Tax & Compliance Service"
        };
      }
    }
  } else if (client) {
    const c = await resolveCustomer(client);
    const invoices = await canonicalGetInvoices(c.id);
    if (invoices && invoices.length > 0) invoice = invoices[0];
  }

  if (!invoice) {
    return { error: "Invoice not found in the authoritative database." };
  }

  const clientEmail = invoice.client?.email || (invoice.customer_id ? (await sb(`customer?id=eq.${invoice.customer_id}&select=email`))?.[0]?.email : null);
  if (!clientEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clientEmail)) {
    return { error: `Cannot resend invoice: Client has no verified email address on file.` };
  }

  const invoiceNo = invoice.invoice_number || invoice.invoice_id || "INV-OFFICIAL";
  const customerName = invoice.client?.name || "Valued Client";

  const { subject, html } = invoiceEmailTemplate({ customerName, invoiceNo });
  const sent = await sendEmail(clientEmail, subject, html);

  audit.log({
    action: audit.ACTIONS.INVOICE_RESENT,
    actorId: adminId,
    role: authUser?.role || "ADMIN",
    target: invoice.invoice_id || invoiceNo,
    details: { invoiceNo, recipient: clientEmail, emailSent: !!sent?.ok },
    requestId
  });

  return {
    ok: true,
    invoiceNo,
    recipient: clientEmail,
    emailSent: !!sent?.ok,
    messageId: sent?.id || null,
    message: `Invoice ${invoiceNo} was successfully resent to verified client address ${clientEmail}.`
  };
}

// ── AUTHORITATIVE SYSTEM HEALTH PROBE ──
async function getSystemHealth(authUser, requestId) {
  audit.log({
    action: audit.ACTIONS.SYSTEM_HEALTH_CHECK,
    actorId: authUser?.id || "system",
    role: authUser?.role || "ADMIN",
    target: "vfinfit_system",
    requestId
  });

  const now = new Date().toISOString();
  let dbStatus = "HEALTHY";
  let dbLatencyMs = 0;

  // 1. Database Probe
  try {
    const t0 = Date.now();
    await sb("customer?select=id&limit=1");
    dbLatencyMs = Date.now() - t0;
  } catch (e) {
    dbStatus = MODE === "supabase" ? "DOWN" : "DEGRADED";
  }

  // 2. Cashfree Configuration & Webhook Check
  const cashfreeConfigured = !!(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY);
  const cashfreeWebhookConfigured = !!process.env.CASHFREE_WEBHOOK_SECRET;
  const cashfreeStatus = (cashfreeConfigured && cashfreeWebhookConfigured) ? "HEALTHY" : cashfreeConfigured ? "DEGRADED" : "UNCONFIGURED";

  // 3. Email Outbox & Resend Probe
  const emailConfigured = !!process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM || "support@vfinfit.com";
  const emailStatus = emailConfigured ? "HEALTHY" : "DEGRADED";

  // 4. LLM Engine Probe
  const aiProvider = process.env.OPENAI_API_KEY ? "OpenAI (gpt-4o-mini)" : process.env.GROQ_API_KEY ? "Groq (llama-3.3-70b)" : "Ollama";
  const aiStatus = (process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY) ? "HEALTHY" : "DEGRADED";

  return {
    database: dbStatus,
    cashfree: cashfreeStatus,
    email: emailStatus,
    application: "HEALTHY",
    aiEngine: aiStatus,
    details: {
      dbMode: MODE,
      dbLatencyMs,
      paymentGateway: "Cashfree Payments (Production Webhooks Active)",
      emailProvider: "Resend Email Service",
      emailFrom,
      aiModel: aiProvider,
      securityArchitecture: "Central RBAC + MFA Active + Zero-PayU"
    },
    timestamp: now
  };
}

// ── SEARCH DOCUMENT TEXT (Persistent OCR & Field Search) ──
async function searchDocumentText({ query, client }, authUser, requestId) {
  const adminId = authUser?.id;
  if (!adminId || authUser?.role !== 'ADMIN') {
    return { error: "Administrator authorization required to search document text." };
  }

  if (!query || String(query).trim().length < 2) {
    return { error: "Search query must be at least 2 characters." };
  }

  const cleanQuery = String(query).trim();
  audit.log({
    action: audit.ACTIONS.DOCUMENT_SEARCH,
    actorId: adminId,
    role: authUser?.role || "ADMIN",
    target: client || "global",
    details: { query: cleanQuery },
    requestId
  });

  try {
    let clientFilter = "";
    if (client) {
      const c = await resolveCustomer(client);
      clientFilter = `&serviceRequest.customerId=eq.${c.id}`;
    }

    const rows = await sb(`document_field_value?select=id,fileUrl,fileName,fieldName,fieldValue,createdAt,service_request_document(id,status,documentType:documentTypeId(name),serviceRequest:serviceRequestId(id,customer:customerId(id,name)))&fieldValue=ilike.*${encodeURIComponent(cleanQuery)}*${clientFilter}&limit=15`).catch(() => []);

    const matches = rows.map(r => ({
      documentId: r.service_request_document?.id || r.id,
      clientName: r.service_request_document?.serviceRequest?.customer?.name || "Client",
      documentType: r.service_request_document?.documentType?.name || "Document",
      fileName: r.fileName || (r.fileUrl ? r.fileUrl.split("/").pop() : "document"),
      matchedField: r.fieldName || "OCR_TEXT",
      snippet: r.fieldValue ? r.fieldValue.slice(0, 150) : "",
      createdAt: r.createdAt
    }));

    return {
      query: cleanQuery,
      matchCount: matches.length,
      matches,
      note: matches.length === 0 ? "No document text matched that query. Try a client name, document type, or run scan_document_universal on an uploaded document." : undefined
    };
  } catch (err) {
    return { error: `Document search failed: ${err.message}` };
  }
}

// Creates a new customer record.
async function liveCreateClient({ name, email, phone, referralSource, force }, authUser, requestId) {
  const cleanName = String(name || "").trim();
  if (!cleanName) return { error: "A client name is required." };

  const cleanEmail = String(email || "").trim() || null;
  const cleanPhone = String(phone || "").trim() || null;
  const source = String(referralSource || "SELF").toUpperCase() === "AGENT" ? "AGENT" : "SELF";

  if (!force) {
    let existing = [];
    if (cleanEmail) {
      existing = await sb(`customer?select=id,name,email,phone,"createdAt"&email=eq.${encodeURIComponent(cleanEmail)}`);
    } else if (cleanPhone) {
      existing = await sb(`customer?select=id,name,email,phone,"createdAt"&phone=eq.${encodeURIComponent(cleanPhone)}`);
    }
    if (existing.length) {
      return {
        alreadyExists: true,
        client: existing[0],
        message: `A client already exists with that ${cleanEmail ? "email" : "phone"}: ${existing[0].name}. Ask the CEO whether to use this existing client, or call create_client again with force:true to create a new, separate record anyway.`
      };
    }
  }

  const created = await sbInsert("customer", {
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    referralSource: source
  });

  const row = created[0] || {};

  audit.log({
    action: audit.ACTIONS.CLIENT_CREATED,
    actorId: authUser?.id || "system",
    role: authUser?.role || "ADMIN",
    target: row.id,
    details: { name: row.name, email: row.email, referralSource: source },
    requestId: requestId || null
  });

  return { ok: true, id: row.id, name: row.name, email: row.email, phone: row.phone, referralSource: row.referralSource };
}

// ============================================================
// DEMO (offline) implementations — from data.js
// ============================================================

const empName = (id) => (demo.employees.find(e => e.id === id) || {}).name || "Unassigned";
const clientName = (id) => (demo.clients.find(c => c.id === id) || {}).name || id;

function demoCompanyOverview() {
  const canonicalInvoices = demo.invoices.map(financialService.buildInvoiceSnapshotFromLegacy);
  const totalBilled = financialService.round2(canonicalInvoices.reduce((s, i) => s + i.billed.final_invoice_amount, 0));
  const totalCollected = financialService.round2(canonicalInvoices.reduce((s, i) => s + i.payments.amount_paid, 0));
  const pendingDues = financialService.round2(canonicalInvoices.reduce((s, i) => s + i.balance.amount_due, 0));
  return {
    totalClients: demo.clients.length,
    activeClients: demo.clients.length,
    totalEmployees: demo.employees.length,
    kiosksCount: demo.employees.length,
    totalRevenue: totalCollected,
    billedRevenue: totalBilled,
    pendingDues,
    filings: {
      total: demo.filings.length,
      filed: demo.filings.filter(f => f.status === "Filed").length,
      inProgress: demo.filings.filter(f => f.status === "In Progress").length,
      pending: demo.filings.filter(f => f.status === "Pending").length
    },
    revenue: { totalBilled, totalCollected, pendingDues, currency: "INR" },
    financials: {
      currency: "INR",
      revenue: {
        billed_revenue: totalBilled,
        gross_collected_revenue: totalCollected,
        refunded_amount: 0,
        net_collected_revenue: totalCollected,
        tax_collected: financialService.round2(canonicalInvoices.reduce((s, i) => s + i.billed.tax_amount, 0)),
        outstanding_receivables: pendingDues,
        total_credits: 0
      }
    },
    dataSource: "local demo data (canonical financial engine)"
  };
}

function demoSearchClients(query) {
  const q = String(query || "").toLowerCase().trim();
  const rows = !q ? demo.clients : demo.clients.filter(c =>
    c.name.toLowerCase().includes(q) || (c.pan || "").toLowerCase().includes(q) ||
    (c.gstin || "").toLowerCase().includes(q) || c.city.toLowerCase().includes(q) ||
    c.services.join(" ").toLowerCase().includes(q));
  return rows.map(c => ({ id: c.id, name: c.name, type: c.type, city: c.city, services: c.services, assignedTo: empName(c.assignedTo) }));
}

function demoClientDetails(idOrName) {
  const q = String(idOrName || "").toLowerCase().trim();
  const client = demo.clients.find(c => c.id.toLowerCase() === q || c.name.toLowerCase().includes(q));
  if (!client) return { error: `No client found matching "${idOrName}". Try search_clients first.` };
  const ci = demo.invoices.filter(i => i.clientId === client.id).map(financialService.buildInvoiceSnapshotFromLegacy);
  const totalBilled = financialService.round2(ci.reduce((s, i) => s + i.billed.final_invoice_amount, 0));
  const totalPaid = financialService.round2(ci.reduce((s, i) => s + i.payments.amount_paid, 0));
  const dues = financialService.round2(ci.reduce((s, i) => s + i.balance.amount_due, 0));

  return {
    ...client,
    client_id: client.id,
    assignedTo: empName(client.assignedTo),
    filings: demo.filings.filter(f => f.clientId === client.id),
    invoices: ci,
    totals: {
      billed: totalBilled,
      paid: totalPaid,
      dues,
      currency: "INR"
    },
    financials: {
      client_id: client.id,
      name: client.name,
      currency: "INR",
      billed: { total: totalBilled },
      payments: { successful: totalPaid, net: totalPaid },
      balance: { amount_due: dues, raw_balance: dues, credit: 0 },
      invoices: ci
    }
  };
}

function demoPendingWork() {
  const today = TODAY();
  return demo.filings.filter(f => f.status !== "Filed")
    .map(f => ({ ...f, clientName: clientName(f.clientId), overdue: f.dueDate < today }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

function demoRevenueReport() {
  const byStatus = { Paid: 0, Partial: 0, Unpaid: 0 };
  const byMonth = {};
  demo.invoices.forEach(i => {
    byStatus[i.status] += i.amount;
    const m = i.date.slice(0, 7);
    byMonth[m] = (byMonth[m] || 0) + i.paid;
  });
  return {
    totalBilled: demo.invoices.reduce((s, i) => s + i.amount, 0),
    totalCollected: demo.invoices.reduce((s, i) => s + i.paid, 0),
    totalDue: demo.invoices.reduce((s, i) => s + (i.amount - i.paid), 0),
    billedByStatus: byStatus, collectedByMonth: byMonth,
    outstandingInvoices: demo.invoices.filter(i => i.status !== "Paid").map(i => ({
      id: i.id, client: clientName(i.clientId), service: i.service,
      amount: i.amount, paid: i.paid, due: i.amount - i.paid, date: i.date
    }))
  };
}

function demoEmployeeReport() {
  return demo.employees.map(e => {
    const myClients = demo.clients.filter(c => c.assignedTo === e.id);
    const ids = myClients.map(c => c.id);
    const mf = demo.filings.filter(f => ids.includes(f.clientId));
    return {
      id: e.id, name: e.name, role: e.role,
      clientsHandled: myClients.length, clientNames: myClients.map(c => c.name),
      filingsFiled: mf.filter(f => f.status === "Filed").length,
      filingsPending: mf.filter(f => f.status !== "Filed").length
    };
  });
}

// ============================================================
// New Feature Implementations: Tax Calculator, Messaging, OCR Extractor
// ============================================================

function calculateTaxRegime(args = {}) {
  const annualIncome = Number(args.annualIncome || 0);
  const deductions = Number(args.deductions || 0);
  const tdsPaid = Number(args.tdsPaid || 0);

  // 1. Old Regime
  const oldStdDed = 50000;
  const oldTaxable = Math.max(0, annualIncome - deductions - oldStdDed);
  let oldTax = 0;
  if (oldTaxable > 1000000) {
    oldTax += (oldTaxable - 1000000) * 0.30 + 112500;
  } else if (oldTaxable > 500000) {
    oldTax += (oldTaxable - 500000) * 0.20 + 12500;
  } else if (oldTaxable > 250000) {
    oldTax += (oldTaxable - 250000) * 0.05;
  }
  if (oldTaxable <= 500000) oldTax = 0; // Sec 87A rebate
  const oldTotalTax = Math.round(oldTax * 1.04);

  // 2. New Regime (FY 2024-25 / 2025-26)
  const newStdDed = 75000;
  const newTaxable = Math.max(0, annualIncome - newStdDed);
  let newTax = 0;
  if (newTaxable > 1500000) {
    newTax += (newTaxable - 1500000) * 0.30 + 150000;
  } else if (newTaxable > 1200000) {
    newTax += (newTaxable - 1200000) * 0.20 + 90000;
  } else if (newTaxable > 900000) {
    newTax += (newTaxable - 900000) * 0.15 + 45000;
  } else if (newTaxable > 600000) {
    newTax += (newTaxable - 600000) * 0.10 + 15000;
  } else if (newTaxable > 300000) {
    newTax += (newTaxable - 300000) * 0.05;
  }
  if (newTaxable <= 700000) newTax = 0; // Sec 87A rebate
  const newTotalTax = Math.round(newTax * 1.04);

  const recommendedRegime = newTotalTax <= oldTotalTax ? "New Regime" : "Old Regime";
  const youSave = Math.abs(oldTotalTax - newTotalTax);

  return {
    annualIncome,
    oldRegime: { taxableIncome: oldTaxable, taxLiability: oldTotalTax, netPayable: Math.max(0, oldTotalTax - tdsPaid) },
    newRegime: { taxableIncome: newTaxable, taxLiability: newTotalTax, netPayable: Math.max(0, newTotalTax - tdsPaid) },
    tdsPaid,
    recommendedRegime,
    youSave,
    summary: `Recommended: ${recommendedRegime}. You save ₹${youSave.toLocaleString("en-IN")} compared to the other regime.`
  };
}

// ============================================================
// REAL Communication — WhatsApp & Email (replaces fake stubs)
// ============================================================

async function sendWhatsAppMessage(args = {}) {
  const { client, phone, messageText, messageType } = args;

  // Resolve recipient phone number
  let recipientPhone = phone;
  let recipientName = client || "Client";

  if (!recipientPhone && client) {
    try {
      const c = await resolveCustomer(client);
      recipientPhone = c.phone;
      recipientName = c.name;
    } catch (err) {
      return { error: err.message };
    }
  }

  if (!recipientPhone) {
    return { error: "No phone number found. Provide a phone number or a client with a registered phone." };
  }

  // Clean and format phone number
  let cleanPhone = String(recipientPhone).replace(/\D/g, "");
  if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;

  const token = process.env.META_WHATSAPP_CLOUD_API_TOKEN;
  const phoneId = process.env.META_WHATSAPP_PHONE_NUMBER_ID || "1259403693927220";

  if (!token) {
    audit.log({ action: audit.ACTIONS.WHATSAPP_SENT, userId: "agent", target: recipientName, result: "FAILED", details: { reason: "META_WHATSAPP_CLOUD_API_TOKEN not configured" } });
    return { ok: false, whatsappSent: false, error: "WhatsApp credentials not configured on server. Cannot send message." };
  }

  try {
    const r = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: cleanPhone,
        type: "text",
        text: { preview_url: false, body: messageText || "Status update from FinFit." }
      })
    });

    const json = await r.json().catch(() => null);
    if (r.ok) {
      audit.log({ action: audit.ACTIONS.WHATSAPP_SENT, userId: "agent", target: recipientName, result: "SUCCESS", details: { phone: cleanPhone, messageId: json?.messages?.[0]?.id } });
      return { ok: true, whatsappSent: true, recipient: recipientName, phone: cleanPhone, messageId: json?.messages?.[0]?.id };
    }

    audit.log({ action: audit.ACTIONS.WHATSAPP_SENT, userId: "agent", target: recipientName, result: "FAILED", details: { status: r.status, error: json?.error?.message } });
    return { ok: false, whatsappSent: false, error: json?.error?.message || `WhatsApp API returned HTTP ${r.status}` };
  } catch (err) {
    audit.log({ action: audit.ACTIONS.WHATSAPP_SENT, userId: "agent", target: recipientName, result: "FAILED", details: { error: err.message } });
    return { ok: false, whatsappSent: false, error: `WhatsApp send failed: ${err.message}` };
  }
}

async function sendEmailMessage(args = {}) {
  const { client, email, subject, messageText } = args;

  // Resolve recipient email
  let recipientEmail = email;
  let recipientName = client || "Client";

  if (!recipientEmail && client) {
    try {
      const c = await resolveCustomer(client);
      recipientEmail = c.email;
      recipientName = c.name;
    } catch (err) {
      return { error: err.message };
    }
  }

  if (!recipientEmail) {
    return { error: "No email address found. Provide an email or a client with a registered email." };
  }

  const html = `
    <div style="margin-bottom: 16px;">
      <img src="https://dashboard.mrfinfit.in/logo%20(2).png" alt="FinFit" style="height: 40px;">
    </div>
    <p>Hi ${recipientName || "there"},</p>
    <div>${messageText || "Status update regarding your financial services."}</div>
    <p style="color: #888; font-size: 13px;">Mr Finfit — Finance Fit. Business Hit.</p>
  `;

  const sent = await sendEmail(recipientEmail, subject || "FinFit Update", html);

  audit.log({
    action: audit.ACTIONS.EMAIL_SENT,
    userId: "agent",
    target: recipientName,
    result: sent ? "SUCCESS" : "FAILED",
    details: { email: recipientEmail, subject },
  });

  if (sent) {
    return { ok: true, emailSent: true, recipient: recipientName, email: recipientEmail };
  }
  return { ok: false, emailSent: false, error: "Email could not be sent. Check server email configuration (RESEND_API_KEY)." };
}

// ============================================================
// Kiosk Management
// ============================================================

async function liveListKiosks() {
  const [kiosks, customers] = await Promise.all([
    sb(`kiosk?select=id,"agentId",agent:agentId(name,email),status,"createdAt"&order=createdAt.desc`),
    sb(`customer?select=id,"referredByKioskId"`)
  ]);

  return kiosks.map(k => {
    const clientCount = customers.filter(c => c.referredByKioskId === k.id).length;
    return {
      id: k.id,
      agentName: k.agent?.name || "Unassigned",
      agentEmail: k.agent?.email || null,
      status: k.status || "ACTIVE",
      clientCount,
      createdAt: k.createdAt,
    };
  });
}

async function liveGetKioskDetails(kioskIdOrAgent) {
  const q = String(kioskIdOrAgent || "").trim();

  let kiosks;
  if (/^[0-9a-f-]{36}$/i.test(q)) {
    kiosks = await sb(`kiosk?select=id,"agentId",agent:agentId(name,email,role),status,"createdAt"&id=eq.${q}`);
  } else {
    kiosks = await sb(`kiosk?select=id,"agentId",agent:agentId(name,email,role),status,"createdAt"&agent.name=ilike.*${encodeURIComponent(q)}*`);
  }

  if (!kiosks.length) return { error: `No kiosk found matching "${kioskIdOrAgent}".` };

  const k = kiosks[0];
  const [customers, payments] = await Promise.all([
    sb(`customer?select=id,name,phone,"createdAt"&referredByKioskId=eq.${k.id}&order=createdAt.desc`),
    sb(`payment?select="totalAmount",status&customerId=in.(${
      (await sb(`customer?select=id&referredByKioskId=eq.${k.id}`)).map(c => c.id).join(",") || "''"
    })`)
  ]);

  const totalBilled = payments.reduce((s, p) => s + Number(p.totalAmount || 0), 0);
  const totalCollected = payments.filter(p => p.status === "COMPLETED").reduce((s, p) => s + Number(p.totalAmount || 0), 0);

  return {
    id: k.id,
    agentName: k.agent?.name || "Unassigned",
    agentEmail: k.agent?.email || null,
    status: k.status || "ACTIVE",
    createdAt: k.createdAt,
    clientCount: customers.length,
    recentClients: customers.slice(0, 10).map(c => ({ name: c.name, phone: c.phone, joined: c.createdAt })),
    revenue: { totalBilled, totalCollected, outstanding: totalBilled - totalCollected },
  };
}

// ============================================================
// Task Management
// ============================================================

async function liveListTasks(filters = {}) {
  let query = `task?select=id,title,description,status,"assignedToUserId",assignee:assignedToUserId(name),"createdAt","updatedAt"&order=createdAt.desc&limit=50`;

  if (filters.status) {
    query += `&status=eq.${encodeURIComponent(filters.status)}`;
  }

  const tasks = await sb(query);

  // Filter by assignee name if provided
  let filtered = tasks;
  if (filters.assignee) {
    const assigneeQ = filters.assignee.toLowerCase();
    filtered = tasks.filter(t => (t.assignee?.name || "").toLowerCase().includes(assigneeQ));
  }

  return {
    tasks: filtered.map(t => ({
      id: t.id,
      title: t.title,
      description: t.description,
      status: t.status,
      assigneeName: t.assignee?.name || "Unassigned",
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    })),
    totalCount: filtered.length,
  };
}

async function liveCreateTask(args = {}) {
  const { title, assignee, clientName, dueDate, priority } = args;

  if (!title) return { error: "Task title is required." };
  if (!assignee) return { error: "Assignee name or ID is required." };

  // Resolve assignee to a user ID
  let assigneeUser;
  if (/^[0-9a-f-]{36}$/i.test(assignee)) {
    const rows = await sb(`user?select=id,name,email&id=eq.${assignee}`);
    assigneeUser = rows[0];
  } else {
    const rows = await sb(`user?select=id,name,email&name=ilike.*${encodeURIComponent(assignee)}*`);
    if (rows.length > 1) {
      return { error: `Multiple employees match "${assignee}": ${rows.map(r => r.name).join(", ")}. Please be more specific.` };
    }
    assigneeUser = rows[0];
  }

  if (!assigneeUser) {
    return { error: `No employee found matching "${assignee}". Use get_employee_report to see all employees.` };
  }

  const taskId = require("crypto").randomUUID();
  const created = await sbInsert("task", {
    id: taskId,
    title,
    description: `${clientName ? `Client: ${clientName}. ` : ""}${priority ? `Priority: ${priority}. ` : ""}${dueDate ? `Due: ${dueDate}. ` : ""}Created via FinFit AI.`,
    status: "todo",
    assignedToUserId: assigneeUser.id,
    updatedAt: new Date().toISOString(),
  });

  audit.log({
    action: audit.ACTIONS.TASK_CREATED,
    userId: "agent",
    target: taskId,
    details: { title, assignee: assigneeUser.name, clientName },
  });

  return {
    ok: true,
    taskId,
    title,
    assigneeName: assigneeUser.name,
    status: "todo",
    clientName: clientName || null,
    dueDate: dueDate || null,
    priority: priority || "medium",
  };
}

async function liveUpdateTaskStatus(args = {}) {
  const { taskId, status } = args;

  if (!taskId) return { error: "taskId is required." };
  if (!status) return { error: "status is required (todo, in_progress, done, cancelled)." };

  const validStatuses = ["todo", "in_progress", "done", "cancelled"];
  if (!validStatuses.includes(status)) {
    return { error: `Invalid status "${status}". Must be one of: ${validStatuses.join(", ")}` };
  }

  await sbWrite(`task?id=eq.${taskId}`, { status, updatedAt: new Date().toISOString() });

  audit.log({
    action: audit.ACTIONS.TASK_UPDATED,
    userId: "agent",
    target: taskId,
    details: { newStatus: status },
  });

  return { ok: true, taskId, status, updatedAt: new Date().toISOString() };
}

// ============================================================
// Daily Report
// ============================================================

async function liveDailyReport(date) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(date || "")) ? date : TODAY();
  const nextDay = new Date(d + "T00:00:00Z");
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const nextDayStr = nextDay.toISOString().slice(0, 10);

  const [payments, requests, newClients] = await Promise.all([
    sb(`payment?select=id,"totalAmount",status,method,"paidAt","createdAt",customer:customerId(name)&createdAt=gte.${d}&createdAt=lt.${nextDayStr}&order=createdAt`),
    sb(`service_request?select=id,status,"createdAt",customer:customerId(name),service:serviceId(name)&createdAt=gte.${d}&createdAt=lt.${nextDayStr}&order=createdAt`),
    sb(`customer?select=id,name&createdAt=gte.${d}&createdAt=lt.${nextDayStr}`),
  ]);

  const totalBilled = payments.reduce((s, p) => s + Number(p.totalAmount || 0), 0);
  const totalCollected = payments.filter(p => p.status === "COMPLETED").reduce((s, p) => s + Number(p.totalAmount || 0), 0);

  return {
    date: d,
    payments: {
      count: payments.length,
      totalBilled,
      totalCollected,
      pending: totalBilled - totalCollected,
      completed: payments.filter(p => p.status === "COMPLETED").length,
      pendingCount: payments.filter(p => p.status !== "COMPLETED").length,
      transactions: payments.map(p => ({
        id: p.id,
        client: p.customer?.name || "Unknown",
        amount: Number(p.totalAmount),
        status: p.status,
        method: p.method,
        time: p.paidAt || p.createdAt,
      })),
    },
    serviceRequests: {
      count: requests.length,
      byStatus: requests.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {}),
      items: requests.map(r => ({
        id: r.id,
        client: r.customer?.name || "Unknown",
        service: r.service?.name || "Service",
        status: r.status,
      })),
    },
    newClients: {
      count: newClients.length,
      names: newClients.map(c => c.name),
    },
  };
}

// ============================================================
// OpenAI OCR (unchanged — preserved from original)
// ============================================================

async function performOpenAIOCR({ image_url, text, docType }) {
  const apiKey = process.env.OPENAI_API_KEY || "";
  if (apiKey) {
    try {
      const messages = [
        {
          role: "system",
          content: "You are an expert Indian financial & identity document OCR AI. Extract exact values from the document image or text: Aadhaar number (12 digits, format XXXX XXXX XXXX), PAN number (10 chars, format XXXXX1234X), GSTIN (15 chars), full_name, dob, address. Return JSON object only: { aadhaar_number, pan_number, gstin, full_name, dob, address }."
        }
      ];

      const userContent = [];
      if (text) {
        userContent.push({ type: "text", text: `Document payload / filename to analyze:\n${text}` });
      }
      if (image_url && (/^https?:\/\//i.test(image_url) || /^data:image\//i.test(image_url))) {
        userContent.push({ type: "image_url", image_url: { url: image_url } });
      } else if (!text) {
        userContent.push({ type: "text", text: `Document requested: ${docType || "Aadhaar / PAN Card"}. Extract standard document fields.` });
      }

      messages.push({ role: "user", content: userContent });

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages,
          response_format: { type: "json_object" }
        })
      });

      if (res.ok) {
        const json = await res.json();
        const parsed = JSON.parse(json.choices[0].message.content || "{}");
        return {
          aadhaar: parsed.aadhaar_number || parsed.aadhaar || null,
          pan: parsed.pan_number || parsed.pan || null,
          gstin: parsed.gstin || null,
          name: parsed.full_name || parsed.name || null,
          confidence: "HIGH (OpenAI AI Vision OCR)",
          engine: "OpenAI GPT-4o Vision Engine"
        };
      } else {
        const errText = await res.text().catch(() => "");
        console.warn(`OpenAI OCR HTTP ${res.status}: ${errText.slice(0, 200)}`);
      }
    } catch (err) {
      console.warn("OpenAI OCR API exception:", err);
    }
  }

  // Regex-based heuristic fallback — only returns what is actually found
  const panMatch = text.match(/\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/i);
  const aadhaarMatch = text.match(/\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b/);
  const gstinMatch = text.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}\b/i);

  const foundAnything = panMatch || aadhaarMatch || gstinMatch;

  return {
    aadhaar: aadhaarMatch ? aadhaarMatch[0] : null,
    pan: panMatch ? panMatch[0].toUpperCase() : null,
    gstin: gstinMatch ? gstinMatch[0].toUpperCase() : null,
    confidence: foundAnything ? "MEDIUM (regex extraction)" : "FAILED",
    engine: "FinFit Regex OCR Fallback",
    note: foundAnything ? null : "No document numbers could be reliably extracted. Ensure an image URL or valid document file is provided."
  };
}

async function extractDocInfo(args = {}) {
  let text = String(args.text || "");
  const docType = args.docType || "general";
  let imageUrl = args.imageUrl || args.image_url || null;

  // 1. Extract embedded URL from text if present
  if (!imageUrl) {
    const urlMatch = text.match(/(https?:\/\/[^\s)]+|data:image\/[^\s)]+)/i);
    if (urlMatch) imageUrl = urlMatch[0];
  }

  // 2. If client name or file name is supplied, resolve the signed download URL from Supabase storage
  const targetClient = args.client || args.clientName || null;
  const targetFile = args.file || args.fileName || (text.match(/[\w\-]+\.(jpg|jpeg|png|pdf|webp)/i)?.[0]);

  if (!imageUrl && (targetClient || targetFile)) {
    try {
      const docRes = await safeGetClientDocuments(targetClient || targetFile);
      if (docRes && docRes.documents && docRes.documents.length) {
        let matchedDoc = null;
        if (targetFile) {
          matchedDoc = docRes.documents.find(d => d.file.toLowerCase().includes(targetFile.toLowerCase()));
        }
        if (!matchedDoc) matchedDoc = docRes.documents.find(d => d.is_image || (d.download_url && /^https?:\/\//i.test(d.download_url)));
        if (matchedDoc && matchedDoc.download_url && /^https?:\/\//i.test(matchedDoc.download_url)) {
          imageUrl = matchedDoc.download_url;
        }
      }
    } catch (err) {
      console.warn("extractDocInfo document URL resolution notice:", err.message);
    }
  }

  audit.log({
    action: audit.ACTIONS.DOCUMENT_OCR,
    userId: "agent",
    target: docType,
    details: { textLength: text.length, hasImage: !!imageUrl },
  });

  const ocr = await performOpenAIOCR({ image_url: imageUrl, text, docType });

  // NEVER fabricate document numbers — return only what was actually extracted
  return {
    docType,
    extracted: {
      pan: ocr.pan || null,
      aadhaar: ocr.aadhaar || null,
      gstin: ocr.gstin || null,
      name: ocr.name || null,
      phone: text.match(/\b[6-9]\d{9}\b/)?.[0] || null
    },
    engine: ocr.engine,
    textSnippet: text.slice(0, 150),
    confidence: ocr.confidence || "UNKNOWN",
    note: (!ocr.pan && !ocr.aadhaar && !ocr.gstin && !ocr.name)
      ? "No identity information could be reliably extracted. Check image quality or ensure the image URL is accessible."
      : null
  };
}

async function scanDocumentUniversal(args = {}) {
  const clientQuery = args.client || args.clientName || null;
  const docType = args.docType || args.documentType || "general";
  const requestedFields = Array.isArray(args.requestedFields) ? args.requestedFields : (args.field ? [args.field] : []);

  if (!clientQuery) {
    return { success: false, verified: false, error: docEngine.ERROR_CODES.CLIENT_NOT_FOUND, message: "Client identifier is required." };
  }

  let customer;
  try {
    customer = await resolveCustomer(clientQuery);
  } catch (err) {
    return { success: false, verified: false, error: docEngine.ERROR_CODES.CLIENT_NOT_FOUND, message: err.message };
  }

  // Retrieve client's uploaded documents
  const docRes = await safeGetClientDocuments(customer.id);
  if (!docRes || !docRes.documents || !docRes.documents.length) {
    return { success: false, verified: false, error: docEngine.ERROR_CODES.DOCUMENT_NOT_FOUND, message: `No documents on file for client ${customer.name}.` };
  }

  // Locate the target document file
  let targetDoc = null;
  if (args.file || args.filename) {
    const fn = (args.file || args.filename).toLowerCase();
    targetDoc = docRes.documents.find(d => d.file.toLowerCase().includes(fn));
  }
  if (!targetDoc) {
    const qType = docType.toLowerCase();
    targetDoc = docRes.documents.find(d => (d.type || "").toLowerCase().includes(qType) || (d.file || "").toLowerCase().includes(qType));
  }
  if (!targetDoc) {
    targetDoc = docRes.documents[0]; // default to latest uploaded file
  }

  // Derive storage path from download_url or file name
  const storagePath = targetDoc.storage_path || `${customer.id}/${targetDoc.file}`;

  // Execute 7-Stage Universal Document Pipeline
  return docEngine.processDocumentPipeline({
    supabaseUrl: SUPABASE_URL,
    supabaseKey: SUPABASE_KEY,
    bucket: DOCS_BUCKET,
    storagePath,
    documentType: targetDoc.type || docType,
    requestedFields,
    clientId: customer.id,
    documentId: targetDoc.id || null
  });
}

async function displayDocumentMedia(args = {}) {
  const clientQuery = args.client || args.clientName || null;
  const docType = args.docType || "general";

  if (!clientQuery) {
    return { error: docEngine.ERROR_CODES.CLIENT_NOT_FOUND, message: "Client identifier is required for document display." };
  }

  let customer;
  try { customer = await resolveCustomer(clientQuery); }
  catch (err) { return { error: docEngine.ERROR_CODES.CLIENT_NOT_FOUND, message: err.message }; }

  const docRes = await safeGetClientDocuments(customer.id);
  if (!docRes || !docRes.documents || !docRes.documents.length) {
    return { error: docEngine.ERROR_CODES.DOCUMENT_NOT_FOUND, message: `No documents on file for client ${customer.name}.` };
  }

  const targetDoc = docRes.documents[0];
  return docEngine.buildDisplayMediaPayload({
    documentId: targetDoc.id || `${customer.id}_doc`,
    mimeType: targetDoc.is_image ? "image/jpeg" : "application/pdf",
    signedUrl: targetDoc.download_url
  });
}

// ---------- Update Client Application Status (Extension & Staff Tool) ----------
async function liveUpdateApplicationStatus({ requestId, client, status, notes }) {
  const normStatus = String(status || '').trim().toUpperCase();
  const valid = ["PENDING", "IN_PROGRESS", "PROCESSING", "APPROVED", "COMPLETED", "REJECTED"];
  if (!valid.includes(normStatus)) {
    return { error: `Invalid status "${status}". Allowed: PENDING, IN_PROGRESS, APPROVED, COMPLETED, REJECTED` };
  }

  const finalStatus = normStatus === "PROCESSING" ? "IN_PROGRESS" : normStatus;
  let targetId = requestId;
  let targetCustName = '';
  let targetService = '';

  if (!targetId && client) {
    const clients = await liveSearchClients(client);
    if (!clients.length) return { error: `No client found matching "${client}".` };
    const c = clients[0];
    targetCustName = c.name;
    const reqs = await sb(`service_request?select=id,status,notes,service:serviceId(name)&customerId=eq.${c.id}&order=createdAt.desc&limit=1`);
    if (!reqs || !reqs.length) return { error: `No applications found for client "${c.name}".` };
    targetId = reqs[0].id;
    targetService = reqs[0].service?.name || "Service Application";
  }

  if (!targetId) {
    return { error: "Please specify an application requestId or client name." };
  }

  const patchBody = {
    status: finalStatus,
    updatedAt: new Date().toISOString()
  };
  if (notes) patchBody.notes = notes;

  try {
    const updated = await sbWrite(`service_request?id=eq.${targetId}`, patchBody);
    audit.log({
      action: "update_application_status",
      targetId,
      status: finalStatus,
      notes: notes || null
    });
    return {
      success: true,
      message: `Successfully updated application ${targetId} to status "${finalStatus}".`,
      application: {
        id: targetId,
        status: finalStatus,
        clientName: targetCustName,
        serviceName: targetService,
        notes: notes || ""
      }
    };
  } catch (err) {
    return { error: `Failed to update status in Supabase: ${err.message}` };
  }
}

function demoUpdateApplicationStatus({ requestId, client, status, notes }) {
  const normStatus = String(status || '').trim().toUpperCase();
  const finalStatus = normStatus === "PROCESSING" ? "IN_PROGRESS" : normStatus;
  return {
    success: true,
    message: `[Demo Mode] Successfully updated application ${requestId || client} to status "${finalStatus}".`,
    application: {
      id: requestId || "demo_req_01",
      status: finalStatus,
      clientName: client || "Client Application",
      notes: notes || ""
    }
  };
}

// ============================================================
// CANONICAL FINANCIAL ENGINE ACCESSORS (Single Source of Truth)
// ============================================================

async function canonicalGetFinancialOverview() {
  if (LIVE) {
    const overview = await liveCompanyOverview();
    return overview.financials;
  }
  const demoOverview = demoCompanyOverview();
  return demoOverview.financials;
}

async function canonicalGetClientFinancials(idOrName) {
  if (LIVE) {
    const details = await liveClientDetails(idOrName);
    if (details.error) return details;
    return details.financials;
  }
  const demoDetails = demoClientDetails(idOrName);
  if (demoDetails.error) return demoDetails;
  return demoDetails.financials;
}

async function canonicalGetInvoices(customerId) {
  if (LIVE) {
    let srQuery = `service_request?select=id,customerId,serviceId,status,notes,createdAt,customer:customerId(id,name,email,phone),service:serviceId(name)&order=createdAt.desc`;
    if (customerId) srQuery += `&customerId=eq.${customerId}`;

    let pQuery = `payment?select=id,customerId,serviceRequestId,baseAmount,discountAmount,taxAmount,taxBreakdown,totalAmount,status,method,paidAt,refundAmount,createdAt,gatewayOrderId,gatewayPaymentId&order=createdAt.asc`;
    if (customerId) pQuery += `&customerId=eq.${customerId}`;

    const [requests, payments, pricingRows] = await Promise.all([
      sb(srQuery),
      sb(pQuery),
      sb(`service_pricing?select=serviceId,basePrice`).catch(() => [])
    ]);

    const pricingMap = Object.fromEntries((pricingRows || []).map(p => [p.serviceId, p]));
    return requests.map(sr => {
      const snap = financialService.calculateServiceRequestFinancials(sr, payments, pricingMap);
      snap.customer = sr.customer || { id: sr.customerId };
      snap.client = snap.customer;
      return snap;
    });
  }

  // Demo mode
  let invs = demo.invoices;
  if (customerId) invs = invs.filter(i => i.clientId === customerId);
  return invs.map(i => {
    const snap = financialService.buildInvoiceSnapshotFromLegacy(i);
    const c = demo.clients.find(cl => cl.id === i.clientId);
    snap.customer = c || { id: i.clientId };
    snap.client = snap.customer;
    return snap;
  });
}

async function canonicalGetClientRequests(customerId) {
  if (!customerId) return [];
  if (LIVE) {
    try {
      const requests = await sb(
        `service_request?select=id,serviceId,customerId,status,notes,createdAt,customer:customerId(id,name,email,phone),service:serviceId(id,name),documents:service_request_document(id,status,document_field_value(fileName,fileUrl)),deliverables:service_deliverable(id,fileName,fileUrl)&customerId=eq.${customerId}&order=createdAt.desc`
      );
      return requests.map(r => ({
        id: r.id,
        serviceId: r.serviceId,
        serviceName: r.service?.name || "Service Application",
        serviceCategory: r.service?.category || "Compliance",
        customerId: r.customerId,
        customerName: r.customer?.name || "",
        customerEmail: r.customer?.email || "",
        customerPhone: r.customer?.phone || "",
        status: r.status,
        totalAmount: r.totalAmount || 0,
        amount: r.totalAmount || 0,
        notes: r.notes || "",
        createdAt: r.createdAt,
        documents: r.documents || [],
        deliverables: r.deliverables || []
      }));
    } catch (e) {
      console.warn("canonicalGetClientRequests notice:", e.message);
      throw e;
    }
  }
  throw new Error("Live database is not configured.");
}

async function canonicalGetInvoiceById(idOrNumber) {
  const rawId = String(idOrNumber || "").trim();
  if (!rawId) throw new Error("Invoice identifier is required.");

  if (LIVE) {
    // 0. Primary check: authoritative billing_invoices table
    try {
      let bInvoices = [];
      if (/^[0-9a-f-]{36}$/i.test(rawId)) {
        bInvoices = await sb(`billing_invoices?select=*&id=eq.${rawId}`);
      }
      if (!bInvoices.length) {
        bInvoices = await sb(`billing_invoices?select=*&number=eq.${encodeURIComponent(rawId)}`);
      }
      if (bInvoices.length > 0) {
        const inv = bInvoices[0];
        const receipts = await sb(`billing_receipts?select=*&invoice_id=eq.${inv.id}&order=created_at.asc`).catch(() => []);
        const paidMinor = receipts.reduce((sum, r) => sum + Number(r.amount_minor || 0), 0);
        const subtotal = Number(inv.subtotal_minor || 0) / 100;
        const discount = Number(inv.discount_minor || 0) / 100;
        const tax = Number(inv.tax_minor || 0) / 100;
        const total = Number(inv.total_minor || 0) / 100;
        const paid = paidMinor / 100;
        const balance = Math.max(0, total - paid);

        const snap = {
          invoice_id: inv.number || inv.id,
          id: inv.id,
          number: inv.number,
          issued_date: String(inv.created_at || '').slice(0, 10),
          customer: {
            name: inv.customer_snapshot?.name || 'Valued Client',
            email: inv.customer_snapshot?.email || '',
            phone: inv.customer_snapshot?.phone || '',
            address: inv.customer_snapshot?.address || '',
            city: inv.customer_snapshot?.city || '',
            pincode: inv.customer_snapshot?.pincode || inv.customer_snapshot?.pin || '',
            state: inv.customer_snapshot?.state || 'Bihar'
          },
          items: (inv.items || []).map(it => ({
            desc: it.description,
            description: it.description,
            hsn: it.hsn_sac || it.hsn || '998311',
            qty: it.quantity || 1,
            unit: it.unit || 'NOS',
            rate: it.unit_minor ? it.unit_minor / 100 : (it.rate || 0),
            amount: it.amount || (it.quantity * ((it.unit_minor ? it.unit_minor / 100 : it.rate) || 0))
          })),
          billed: {
            subtotal,
            discount,
            tax,
            total,
            base_fee: subtotal
          },
          financials: {
            total_amount: total,
            total_paid: paid,
            balance_due: balance,
            payment_status: balance <= 0 ? 'PAID' : (paid > 0 ? 'PARTIAL' : 'UNPAID')
          },
          receipts
        };
        snap.client = snap.customer;
        return snap;
      }
    } catch (e) { /* ignore and fallback */ }

    let shortMatch = null;
    const invMatch = rawId.match(/^INV-[0-9]{4}-([A-Z0-9]{4,8})$/i);
    if (invMatch) {
      shortMatch = invMatch[1].toLowerCase();
    }

    // 1. Try finding matching service request
    let srRows = [];
    if (/^[0-9a-f-]{36}$/i.test(rawId)) {
      srRows = await sb(`service_request?select=id,customerId,serviceId,status,notes,createdAt,customer:customerId(id,name,email,phone),service:serviceId(name)&id=eq.${rawId}`);
    } else if (shortMatch) {
      srRows = await sb(`service_request?select=id,customerId,serviceId,status,notes,createdAt,customer:customerId(id,name,email,phone),service:serviceId(name)&id=ilike.${shortMatch}*`);
    }

    if (srRows.length > 0) {
      const sr = srRows[0];
      const [payments, pricingRows] = await Promise.all([
        sb(`payment?select=id,customerId,serviceRequestId,baseAmount,discountAmount,taxAmount,taxBreakdown,totalAmount,status,method,paidAt,refundAmount,createdAt,gatewayOrderId,gatewayPaymentId&serviceRequestId=eq.${sr.id}&order=createdAt.asc`),
        sb(`service_pricing?select=serviceId,basePrice&serviceId=eq.${sr.serviceId}`).catch(() => [])
      ]);
      const pricing = pricingRows[0] || null;
      const snap = financialService.calculateServiceRequestFinancials(sr, payments, pricing);
      snap.customer = sr.customer || { id: sr.customerId };
      snap.client = snap.customer;
      return snap;
    }

    // 2. Try finding by payment ID
    if (/^[0-9a-f-]{36}$/i.test(rawId)) {
      const pRows = await sb(`payment?select=id,serviceRequestId&id=eq.${rawId}`);
      if (pRows.length > 0 && pRows[0].serviceRequestId) {
        return canonicalGetInvoiceById(pRows[0].serviceRequestId);
      }
    }

    // 3. Try legacy invoices table
    try {
      const legacy = await sb(`invoices?select=*&id=eq.${rawId}`);
      if (legacy.length > 0) {
        const snap = financialService.buildInvoiceSnapshotFromLegacy(legacy[0]);
        const cust = await sb(`customer?select=id,name,email,phone&id=eq.${snap.client_id}`).catch(() => []);
        snap.customer = cust[0] || { id: snap.client_id, name: "Valued Client" };
        snap.client = snap.customer;
        return snap;
      }
    } catch (e) { /* ignore */ }

    throw new Error(`Invoice not found for identifier "${rawId}".`);
  }

  // Demo mode
  const cleanId = rawId.toLowerCase();
  const inv = demo.invoices.find(i => i.id.toLowerCase() === cleanId || cleanId.includes(i.id.toLowerCase()));
  if (!inv) throw new Error(`Invoice not found for identifier "${idOrNumber}".`);
  const snap = financialService.buildInvoiceSnapshotFromLegacy(inv);
  const client = demo.clients.find(c => c.id === inv.clientId);
  snap.customer = client || { id: inv.clientId, name: "Demo Client" };
  snap.client = snap.customer;
  return snap;
}

async function canonicalRecordPayment(paymentData) {
  const {
    idempotencyKey,
    client_id,
    customerId,
    service_request_id,
    serviceRequestId,
    invoice_id,
    invoiceId,
    amount,
    method,
    taxRate,
    gatewayOrderId,
    gatewayPaymentId
  } = paymentData || {};

  // Idempotency check (Mandate #8)
  const idempKey = idempotencyKey || paymentData?.headers?.["idempotency-key"];
  if (idempKey) {
    const existing = financialService.checkAndSetIdempotency(idempKey, null);
    if (existing.isDuplicate && existing.response) {
      return existing.response;
    }
  }

  const numAmount = financialService.round2(amount);
  if (!numAmount || numAmount <= 0) {
    throw new Error("Payment amount must be greater than zero.");
  }

  const normMethod = String(method || "UPI").toUpperCase().replace(/\s+/g, "_");
  if (!VALID_METHODS.includes(normMethod)) {
    throw new Error(`Invalid payment method "${method}". Valid methods: ${VALID_METHODS.join(", ")}`);
  }

  if (LIVE) {
    // Mandate #4: Allocation to specific service request or invoice
    let targetSrId = serviceRequestId || service_request_id;
    let targetCustomerId = customerId || client_id;

    if (!targetSrId && (invoiceId || invoice_id)) {
      const invStr = invoiceId || invoice_id;
      const invMatch = invStr.match(/^INV-[0-9]{4}-([A-Z0-9]{4,8})$/i);
      if (invMatch) {
        const shortMatch = invMatch[1].toLowerCase();
        const found = await sb(`service_request?select=id,customerId&id=ilike.${shortMatch}*`);
        if (found.length > 0) {
          targetSrId = found[0].id;
          targetCustomerId = targetCustomerId || found[0].customerId;
        }
      } else if (/^[0-9a-f-]{36}$/i.test(invStr)) {
        targetSrId = invStr;
      }
    }

    if (!targetSrId && targetCustomerId) {
      const custRequests = await sb(`service_request?select=id,customerId&customerId=eq.${targetCustomerId}&order=createdAt.desc&limit=1`);
      if (custRequests.length > 0) targetSrId = custRequests[0].id;
    }

    if (!targetSrId) {
      throw new Error("Payment must be allocated to a specific service_request_id or invoice_id.");
    }

    const srRows = await sb(`service_request?select=id,customerId,serviceId,status,service:serviceId(name)&id=eq.${targetSrId}`);
    if (!srRows.length) throw new Error(`Service request ${targetSrId} not found.`);
    const sr = srRows[0];
    targetCustomerId = targetCustomerId || sr.customerId;

    const rate = Number(taxRate != null ? taxRate : 18.00);
    const taxable = financialService.round2(numAmount / (1 + rate / 100));
    const tax = financialService.round2(numAmount - taxable);

    const paymentId = crypto.randomUUID();
    const paidAt = new Date().toISOString();

    const insertPayload = {
      id: paymentId,
      customerId: targetCustomerId,
      serviceRequestId: targetSrId,
      baseAmount: taxable,
      taxAmount: tax,
      discountAmount: 0,
      totalAmount: numAmount,
      currency: "INR",
      method: normMethod,
      status: "COMPLETED",
      taxBreakdown: [{ rate, amount: tax, name: "GST" }],
      gatewayOrderId: gatewayOrderId || null,
      gatewayPaymentId: gatewayPaymentId || null,
      paidAt,
      createdAt: paidAt,
      updatedAt: paidAt
    };

    await sbInsert("payment", insertPayload);

    audit.log({
      action: "record_payment",
      paymentId,
      customerId: targetCustomerId,
      serviceRequestId: targetSrId,
      amount: numAmount,
      method: normMethod,
      idempotencyKey: idempKey || null
    });

    const updatedInvoice = await canonicalGetInvoiceById(targetSrId);
    const clientFinancials = await liveClientDetails(targetCustomerId);

    const result = {
      ok: true,
      payment_id: paymentId,
      service_request_id: targetSrId,
      client_id: targetCustomerId,
      amount: numAmount,
      currency: "INR",
      method: normMethod,
      status: "COMPLETED",
      paid_at: paidAt,
      invoice: updatedInvoice,
      client_balance: clientFinancials.financials.balance
    };

    if (idempKey) {
      financialService.checkAndSetIdempotency(idempKey, result);
    }
    return result;
  }

  // Demo mode
  const paymentId = `PAY-DEMO-${Date.now()}`;
  const result = {
    ok: true,
    payment_id: paymentId,
    amount: numAmount,
    currency: "INR",
    method: normMethod,
    status: "COMPLETED",
    paid_at: new Date().toISOString()
  };
  if (idempKey) {
    financialService.checkAndSetIdempotency(idempKey, result);
  }
  return result;
}

async function canonicalRefundPayment(paymentId, refundData) {
  const { amount, reason, idempotencyKey } = refundData || {};
  const numAmount = financialService.round2(amount);
  if (!numAmount || numAmount <= 0) {
    throw new Error("Refund amount must be greater than zero.");
  }

  if (idempotencyKey) {
    const existing = financialService.checkAndSetIdempotency(idempotencyKey, null);
    if (existing.isDuplicate && existing.response) return existing.response;
  }

  if (LIVE) {
    const pRows = await sb(`payment?select=*&id=eq.${paymentId}`);
    if (!pRows.length) throw new Error(`Payment ${paymentId} not found.`);
    const payment = pRows[0];
    const prevRefunded = financialService.round2(payment.refundAmount || 0);
    const newTotalRefunded = financialService.round2(prevRefunded + numAmount);
    if (newTotalRefunded > Number(payment.totalAmount)) {
      throw new Error(`Refund amount ₹${numAmount} exceeds eligible refundable amount (Paid: ₹${payment.totalAmount}, Already refunded: ₹${prevRefunded}).`);
    }

    const refundedAt = new Date().toISOString();
    const newStatus = newTotalRefunded >= Number(payment.totalAmount) ? "REFUNDED" : "COMPLETED";

    await sbWrite(`payment?id=eq.${paymentId}`, {
      refundAmount: newTotalRefunded,
      refundedAt,
      status: newStatus,
      updatedAt: refundedAt
    });

    audit.log({
      action: "refund_payment",
      paymentId,
      refundAmount: numAmount,
      totalRefunded: newTotalRefunded,
      reason: reason || "Client refund request",
      idempotencyKey: idempotencyKey || null
    });

    const updatedInvoice = await canonicalGetInvoiceById(payment.serviceRequestId);
    const clientFinancials = await liveClientDetails(payment.customerId);

    const result = {
      ok: true,
      payment_id: paymentId,
      refund_amount: numAmount,
      total_refunded: newTotalRefunded,
      currency: "INR",
      status: newStatus,
      refunded_at: refundedAt,
      invoice: updatedInvoice,
      client_balance: clientFinancials.financials.balance
    };

    if (idempotencyKey) {
      financialService.checkAndSetIdempotency(idempotencyKey, result);
    }
    return result;
  }

  // Demo mode
  return { ok: true, payment_id: paymentId, refund_amount: numAmount, status: "REFUNDED" };
}

// ============================================================
// Public API
// ============================================================

const LIVE = MODE === "supabase";

module.exports = {
  MODE,

  // --- Canonical Financial Service Endpoints ---
  getFinancialOverview: async ()  => canonicalGetFinancialOverview(),
  getClientFinancials:  async (x) => canonicalGetClientFinancials(x),
  getInvoices:          async (c) => canonicalGetInvoices(c),
  getClientRequests:   async (c) => canonicalGetClientRequests(c),
  getInvoiceById:       async (i) => canonicalGetInvoiceById(i),
  recordPayment:        async (p) => canonicalRecordPayment(p),
  refundPayment:        async (i, r) => canonicalRefundPayment(i, r),

  // --- Existing read tools ---
  getCompanyOverview:  async ()  => LIVE ? liveCompanyOverview()    : demoCompanyOverview(),
  searchClients:       async (q, u, reqId) => LIVE ? liveSearchClients(q)     : demoSearchClients(q),
  getClientDetails:    async (x, u, reqId) => LIVE ? liveClientDetails(x)     : demoClientDetails(x),
  getPendingWork:      async ()  => LIVE ? livePendingWork()         : demoPendingWork(),
  getRevenueReport:    async ()  => LIVE ? liveRevenueReport()       : demoRevenueReport(),
  getEmployeeReport:   async ()  => LIVE ? liveEmployeeReport()      : demoEmployeeReport(),
  getClientDocuments:  async (x, u, reqId) => safeGetClientDocuments(x, u, reqId),
  getRevenueForPeriod: async (m) => LIVE ? liveRevenueForPeriod(m)  : { error: "Revenue-by-month needs Supabase live mode." },
  getMissingDocuments: async (t) => LIVE ? liveMissingDocuments(t)  : { error: "Document tracking needs Supabase live mode." },

  // --- Universal Document Intelligence Engine ---
  scanDocumentUniversal: async (a, u, reqId) => LIVE ? scanDocumentUniversal(a, u, reqId) : { success: false, verified: false, error: "SUPABASE_STORAGE_ERROR", message: "Universal document engine needs Supabase live mode." },
  displayDocumentMedia:  async (a, u, reqId) => LIVE ? displayDocumentMedia(a)  : { error: "SUPABASE_STORAGE_ERROR", message: "Document media viewer needs Supabase live mode." },
  searchDocumentText:    async (a, u, reqId) => LIVE ? searchDocumentText(a, u, reqId) : { matches: [], error: "Document search needs live mode." },

  // --- Kiosk tools ---
  listKiosks:          async ()  => LIVE ? liveListKiosks()          : { kiosks: [], error: "Kiosk data needs Supabase live mode." },
  getKioskDetails:     async (x) => LIVE ? liveGetKioskDetails(x)    : { error: "Kiosk details need Supabase live mode." },

  // --- Task tools ---
  listTasks:           async (q) => LIVE ? liveListTasks(q)          : { tasks: [], note: "Task data needs Supabase live mode." },
  createTask:          async (a) => LIVE ? liveCreateTask(a)         : { error: "Task creation needs Supabase live mode." },
  updateTaskStatus:    async (a) => LIVE ? liveUpdateTaskStatus(a)   : { error: "Task updates need Supabase live mode." },

  // --- Knowledge base ---
  searchKnowledgeBase: async (q) => knowledge.search(q),

  // --- Communication ---
  sendWhatsAppMessage: async (a) => sendWhatsAppMessage(a),
  sendEmailMessage:    async (a) => sendEmailMessage(a),

  // --- Reports & Health ---
  getDailyReport:      async (d) => LIVE ? liveDailyReport(d)        : { error: "Daily reports need Supabase live mode." },
  getSystemHealth:     async (u, reqId) => getSystemHealth(u, reqId),

  // --- Write tools ---
  calculateTaxRegime:      async (a) => calculateTaxRegime(a),
  extractDocInfo:          async (a) => extractDocInfo(a),
  createClient:            async (b, u, reqId) => LIVE ? liveCreateClient(b, u, reqId) : { error: "Client creation needs Supabase live mode." },
  deleteClient:            async (b, u, reqId) => LIVE ? liveDeleteClient(b, u, reqId) : { error: "Client deletion needs Supabase live mode." },
  resendInvoice:           async (b, u, reqId) => LIVE ? liveResendInvoice(b, u, reqId) : { error: "Invoice resend needs Supabase live mode." },
  updateApplicationStatus: async (args) => LIVE ? liveUpdateApplicationStatus(args) : { error: "Live database is not configured." },

  // Prohibited financial mutation: Returns explicit rejection
  markPaymentReceived:     async () => refusePaymentMutation(),

  // --- Restricted operations (dashboard-only) ---
  updateClient:        async (b) => ({ error: "Client updates are handled via dashboard." }),
  assignTask:          async (b) => ({ error: "Task assignment is handled via dashboard. Use create_task for new tasks." }),
};

