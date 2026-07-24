// ============================================================
// Mr Finfit — Query layer (DUAL MODE)
//   Live mode: SUPABASE_URL + SUPABASE_SERVICE_KEY set
//              → reads the real dashboard database (Supabase)
//   Demo mode: no env vars → uses local sample data (data.js)
// Used by BOTH the REST API and the AI agent's tools.
// ============================================================

const demo = require("./data");

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || "";
const MODE = SUPABASE_URL && SUPABASE_KEY ? "supabase" : "demo";

const TODAY = () => new Date().toISOString().slice(0, 10);

// ---------- Supabase REST helper ----------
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

async function sbPost(table, row) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json", Prefer: "return=representation"
    },
    body: JSON.stringify(row)
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Supabase ${res.status}: ${t.slice(0, 200)}`);
  }
  return res.json();
}

async function loadEmployees() {
  // employees.id references profiles.id (name lives in profiles)
  const [emps, profiles] = await Promise.all([
    sb("employees?select=*"),
    sb("profiles?select=id,full_name,email,phone,role")
  ]);
  const pmap = Object.fromEntries(profiles.map(p => [p.id, p]));
  return emps.map(e => ({ ...e, name: (pmap[e.id] || {}).full_name || "Unknown", email: (pmap[e.id] || {}).email }));
}

// ============================================================
// LIVE (Supabase) implementations
// ============================================================

async function liveCompanyOverview() {
  const [clients, requests, tasks, invoices] = await Promise.all([
    sb("clients?select=id,status&deleted_at=is.null"),
    sb("requests?select=id,status"),
    sb("tasks?select=id,status,due_date"),
    sb("invoices?select=amount,paid,status")
  ]);
  const totalBilled = invoices.reduce((s, i) => s + Number(i.amount), 0);
  const totalCollected = invoices.reduce((s, i) => s + Number(i.paid), 0);
  const today = TODAY();
  return {
    totalClients: clients.filter(c => c.status === "active").length,
    requests: {
      total: requests.length,
      new: requests.filter(r => r.status === "new").length,
      inProgress: requests.filter(r => r.status === "in_progress").length
    },
    tasks: {
      total: tasks.length,
      todo: tasks.filter(t => t.status === "todo").length,
      inProgress: tasks.filter(t => t.status === "in_progress").length,
      done: tasks.filter(t => t.status === "done").length,
      overdue: tasks.filter(t => t.status !== "done" && t.due_date && t.due_date < today).length
    },
    revenue: { totalBilled, totalCollected, pendingDues: totalBilled - totalCollected, currency: "INR" },
    dataSource: "live Supabase dashboard database"
  };
}

async function liveSearchClients(query) {
  const clients = await sb("clients?select=id,full_name,contact_number,email,address,pan_number,status&deleted_at=is.null&order=created_at");
  const q = String(query || "").toLowerCase().trim();
  const rows = !q ? clients : clients.filter(c =>
    (c.full_name || "").toLowerCase().includes(q) ||
    (c.pan_number || "").toLowerCase().includes(q) ||
    (c.email || "").toLowerCase().includes(q) ||
    (c.address || "").toLowerCase().includes(q) ||
    (c.contact_number || "").includes(q));
  return rows.map(c => ({ id: c.id, name: c.full_name, pan: c.pan_number, phone: c.contact_number, email: c.email, address: c.address, status: c.status }));
}

async function liveClientDetails(idOrName) {
  const q = String(idOrName || "").trim();
  let rows;
  if (/^[0-9a-f-]{36}$/i.test(q)) {
    rows = await sb(`clients?select=*&id=eq.${q}`);
  } else {
    rows = await sb(`clients?select=*&full_name=ilike.*${encodeURIComponent(q)}*&deleted_at=is.null`);
  }
  if (!rows.length) return { error: `No client found matching "${idOrName}". Try search_clients first.` };
  const c = rows[0];
  const [requests, tasks, invoices] = await Promise.all([
    sb(`requests?select=*&client_id=eq.${c.id}&order=created_at.desc`),
    sb(`tasks?select=*&client_id=eq.${c.id}&order=due_date`),
    sb(`invoices?select=*&client_id=eq.${c.id}&order=invoice_date.desc`)
  ]);
  return {
    id: c.id, name: c.full_name, phone: c.contact_number, email: c.email,
    address: c.address, pan: c.pan_number, status: c.status, joined: c.created_at,
    serviceRequests: requests, tasks, invoices,
    totals: {
      billed: invoices.reduce((s, i) => s + Number(i.amount), 0),
      paid: invoices.reduce((s, i) => s + Number(i.paid), 0),
      due: invoices.reduce((s, i) => s + (Number(i.amount) - Number(i.paid)), 0)
    }
  };
}

async function liveCreateClient(info = {}) {
  const name = String(info.full_name || "").trim();
  if (name.length < 2) return { error: "Client name is required (min 2 characters)." };

  // duplicate guard: exact case-insensitive name match among non-deleted clients
  const dupes = await sb(`clients?select=id,full_name&full_name=ilike.${encodeURIComponent(name)}&deleted_at=is.null`);
  if (dupes.length) return { error: `A client named "${dupes[0].full_name}" already exists. Use get_client_details to view them, or pick a different name.` };

  const row = { full_name: name.slice(0, 120) };
  if (info.contact_number) row.contact_number = String(info.contact_number).trim().slice(0, 30);
  if (info.email) row.email = String(info.email).trim().toLowerCase().slice(0, 200);
  if (info.address) row.address = String(info.address).trim().slice(0, 300);
  if (info.pan_number) row.pan_number = String(info.pan_number).trim().toUpperCase().slice(0, 10);
  if (info.aadhaar_number) row.aadhaar_number = String(info.aadhaar_number).replace(/\s/g, "").slice(0, 12);

  const out = await sbPost("clients", row);
  const c = out[0];
  return {
    created: true,
    id: c.id, name: c.full_name, phone: c.contact_number, email: c.email,
    pan: c.pan_number, status: c.status,
    note: "Client created. You can now upload documents for them or add filings from the dashboard."
  };
}

async function liveClientDocuments(idOrName) {
  const q = String(idOrName || "").trim();
  let rows;
  if (/^[0-9a-f-]{36}$/i.test(q)) {
    rows = await sb(`clients?select=id,full_name&id=eq.${q}`);
  } else {
    rows = await sb(`clients?select=id,full_name&full_name=ilike.*${encodeURIComponent(q)}*&deleted_at=is.null`);
  }
  if (!rows.length) return { error: `No client found matching "${idOrName}". Try search_clients first.` };
  if (rows.length > 1) return { error: `"${idOrName}" matches multiple clients: ${rows.map(r => r.full_name).join(", ")}. Be more specific.` };
  const c = rows[0];

  const docs = await sb(`documents?select=id,doc_type,storage_path,created_at&client_id=eq.${c.id}&order=created_at.desc`);
  if (!docs.length) return { client: c.full_name, documents: [], note: "No documents uploaded for this client yet." };

  // signed URLs (private bucket) — valid for 1 hour
  const documents = [];
  for (const d of docs) {
    let url = null;
    try {
      const r = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/client-docs/${d.storage_path}`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ expiresIn: 3600 })
      });
      if (r.ok) url = `${SUPABASE_URL}/storage/v1${(await r.json()).signedURL}`;
    } catch { /* leave url null */ }
    const name = d.storage_path.split("/").pop().replace(/^\d+-/, "");
    documents.push({
      file: name,
      type: d.doc_type,
      uploaded: d.created_at,
      is_image: /\.(jpg|jpeg|png)$/i.test(name),
      download_url: url || "(link generation failed)"
    });
  }
  return { client: c.full_name, documents, note: "Links are private and expire in 1 hour." };
}

async function livePendingWork() {
  const [tasks, requests, clients] = await Promise.all([
    sb("tasks?select=*&status=neq.done&order=due_date"),
    sb("requests?select=id,service_type,message,status"),
    sb("clients?select=id,full_name")
  ]);
  const rmap = Object.fromEntries(requests.map(r => [r.id, r]));
  const cmap = Object.fromEntries(clients.map(c => [c.id, c.full_name]));
  const today = TODAY();
  return tasks.map(t => ({
    taskId: t.id,
    client: cmap[t.client_id] || t.client_id,
    service: (rmap[t.request_id] || {}).service_type || "General",
    note: (rmap[t.request_id] || {}).message || null,
    status: t.status,
    dueDate: t.due_date,
    overdue: !!(t.due_date && t.due_date < today)
  }));
}

async function liveRevenueReport() {
  const [invoices, clients] = await Promise.all([
    sb("invoices?select=*&order=invoice_date"),
    sb("clients?select=id,full_name")
  ]);
  const cmap = Object.fromEntries(clients.map(c => [c.id, c.full_name]));
  const byStatus = { paid: 0, partial: 0, unpaid: 0 };
  const byMonth = {};
  invoices.forEach(i => {
    byStatus[i.status] = (byStatus[i.status] || 0) + Number(i.amount);
    const m = String(i.invoice_date).slice(0, 7);
    byMonth[m] = (byMonth[m] || 0) + Number(i.paid);
  });
  return {
    totalBilled: invoices.reduce((s, i) => s + Number(i.amount), 0),
    totalCollected: invoices.reduce((s, i) => s + Number(i.paid), 0),
    totalDue: invoices.reduce((s, i) => s + (Number(i.amount) - Number(i.paid)), 0),
    billedByStatus: byStatus,
    collectedByMonth: byMonth,
    outstandingInvoices: invoices.filter(i => i.status !== "paid").map(i => ({
      id: i.id, client: cmap[i.client_id] || i.client_id, service: i.service,
      amount: Number(i.amount), paid: Number(i.paid), due: Number(i.amount) - Number(i.paid), date: i.invoice_date
    }))
  };
}

async function liveRevenueForPeriod(month) {
  // month: "YYYY-MM" (e.g. "2026-07"). Defaults to current month if omitted/invalid.
  const m = /^\d{4}-\d{2}$/.test(String(month || "")) ? month : TODAY().slice(0, 7);
  const [invoices, clients] = await Promise.all([
    sb(`invoices?select=*&invoice_date=gte.${m}-01&invoice_date=lt.${nextMonth(m)}-01&order=invoice_date`),
    sb("clients?select=id,full_name")
  ]);
  const cmap = Object.fromEntries(clients.map(c => [c.id, c.full_name]));
  const billed = invoices.reduce((s, i) => s + Number(i.amount), 0);
  const collected = invoices.reduce((s, i) => s + Number(i.paid), 0);
  return {
    month: m,
    invoiceCount: invoices.length,
    totalBilled: billed,
    totalCollected: collected,
    totalDue: billed - collected,
    note: "This is revenue billed/collected, not profit — no expense data is tracked yet, so true profit can't be calculated.",
    invoices: invoices.map(i => ({
      client: cmap[i.client_id] || i.client_id, service: i.service,
      amount: Number(i.amount), paid: Number(i.paid), status: i.status, date: i.invoice_date
    }))
  };
}
function nextMonth(m) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo, 1)); // mo is 1-based here -> rolls to next month
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function liveMissingDocuments(docType) {
  const type = String(docType || "").trim().toLowerCase();
  const valid = ["id_proof", "aadhar", "pan", "income_slip", "address_proof"];
  if (!valid.includes(type)) return { error: `doc_type must be one of: ${valid.join(", ")}` };

  const [clients, docs] = await Promise.all([
    sb("clients?select=id,full_name,contact_number&deleted_at=is.null&status=eq.active"),
    sb(`documents?select=client_id&doc_type=eq.${type}`)
  ]);
  const have = new Set(docs.map(d => d.client_id));
  const missing = clients.filter(c => !have.has(c.id));
  return {
    doc_type: type,
    totalActiveClients: clients.length,
    missingCount: missing.length,
    clients: missing.map(c => ({ name: c.full_name, phone: c.contact_number }))
  };
}

async function liveEmployeeReport() {
  const [employees, clients, tasks] = await Promise.all([
    loadEmployees(),
    sb("clients?select=id,assigned_employee_id&deleted_at=is.null"),
    sb("tasks?select=id,assigned_to,status")
  ]);
  if (!employees.length) {
    return { note: "No employees are registered in the dashboard yet (employees sign up via the app). Clients/tasks are currently unassigned.", employees: [] };
  }
  return employees.map(e => ({
    id: e.id, name: e.name, department: e.department, active: e.active,
    clientsHandled: clients.filter(c => c.assigned_employee_id === e.id).length,
    tasksOpen: tasks.filter(t => t.assigned_to === e.id && t.status !== "done").length,
    tasksDone: tasks.filter(t => t.assigned_to === e.id && t.status === "done").length
  }));
}

// ============================================================
// DEMO (offline) implementations — from data.js
// ============================================================

const empName = (id) => (demo.employees.find(e => e.id === id) || {}).name || "Unassigned";
const clientName = (id) => (demo.clients.find(c => c.id === id) || {}).name || id;

function demoCompanyOverview() {
  const totalBilled = demo.invoices.reduce((s, i) => s + i.amount, 0);
  const totalCollected = demo.invoices.reduce((s, i) => s + i.paid, 0);
  return {
    totalClients: demo.clients.length,
    totalEmployees: demo.employees.length,
    filings: {
      total: demo.filings.length,
      filed: demo.filings.filter(f => f.status === "Filed").length,
      inProgress: demo.filings.filter(f => f.status === "In Progress").length,
      pending: demo.filings.filter(f => f.status === "Pending").length
    },
    revenue: { totalBilled, totalCollected, pendingDues: totalBilled - totalCollected, currency: "INR" },
    dataSource: "local demo data (set SUPABASE_URL + SUPABASE_SERVICE_KEY for live mode)"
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
  const ci = demo.invoices.filter(i => i.clientId === client.id);
  return {
    ...client, assignedTo: empName(client.assignedTo),
    filings: demo.filings.filter(f => f.clientId === client.id),
    invoices: ci,
    totals: {
      billed: ci.reduce((s, i) => s + i.amount, 0),
      paid: ci.reduce((s, i) => s + i.paid, 0),
      due: ci.reduce((s, i) => s + (i.amount - i.paid), 0)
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
// Public API (async in both modes)
// ============================================================

const LIVE = MODE === "supabase";

module.exports = {
  MODE,
  getCompanyOverview: async () => LIVE ? liveCompanyOverview() : demoCompanyOverview(),
  searchClients:      async (q) => LIVE ? liveSearchClients(q) : demoSearchClients(q),
  getClientDetails:   async (x) => LIVE ? liveClientDetails(x) : demoClientDetails(x),
  getPendingWork:     async () => LIVE ? livePendingWork() : demoPendingWork(),
  getRevenueReport:   async () => LIVE ? liveRevenueReport() : demoRevenueReport(),
  getEmployeeReport:  async () => LIVE ? liveEmployeeReport() : demoEmployeeReport(),
  getClientDocuments: async (x) => LIVE ? liveClientDocuments(x) : { error: "Document storage needs Supabase live mode (set SUPABASE_URL + SUPABASE_SERVICE_KEY)." },
  createClient:       async (x) => LIVE ? liveCreateClient(x) : { error: "Creating clients needs Supabase live mode (set SUPABASE_URL + SUPABASE_SERVICE_KEY)." },
  getRevenueForPeriod: async (m) => LIVE ? liveRevenueForPeriod(m) : { error: "Revenue-by-month needs Supabase live mode (set SUPABASE_URL + SUPABASE_SERVICE_KEY)." },
  getMissingDocuments: async (t) => LIVE ? liveMissingDocuments(t) : { error: "Document tracking needs Supabase live mode (set SUPABASE_URL + SUPABASE_SERVICE_KEY)." }
};
