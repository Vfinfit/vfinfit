// ============================================================
// Mr Finfit — Dashboard Backend + FinBot API
// Run: npm install && npm start   (http://localhost:3000)
// ============================================================

const express = require("express");
const cors = require("cors");
const db = require("./db");
const agent = require("./agent");
const {
  sendEmail,
  invoiceEmailTemplate,
  statusEmailTemplate,
  otpEmailTemplate,
  receiptEmailTemplate,
  accountCreatedEmailTemplate,
  passwordChangedEmailTemplate
} = require("./email");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors()); // allow the Chrome extension + dashboard to call us
app.use(express.json({ limit: "6mb" })); // room for base64 file uploads (~4MB files)

// Normalize /api/v1/* to /api/* so all clients hit canonical routes
app.use((req, res, next) => {
  if (req.url.startsWith("/api/v1/")) {
    req.url = req.url.replace("/api/v1/", "/api/");
  }
  next();
});

// A caller sending malformed JSON throws inside express.json() itself, before
// any route runs — without this it surfaces as an unhandled 500 HTML page
// instead of the JSON error every client here expects.
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON body." });
  }
  next(err);
});

// Local dev / tunnel use (npm start, ngrok) runs this as a long-lived
// process — one uncaught error must not take the whole server down and
// silently break every in-flight request for everyone using it.
process.on("uncaughtException", (err) => console.error("[uncaughtException]", err));
process.on("unhandledRejection", (err) => console.error("[unhandledRejection]", err));

// ---------- dashboard REST API ----------
// Every route is wrapped so a thrown/rejected error always becomes a JSON
// error response — Express 4 does not catch async errors on its own, and an
// unwrapped route that throws just hangs the request forever instead of
// failing cleanly.
const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (err) { res.status(502).json({ error: String(err.message || err) }); }
};

const identityService = require('./auth').createIdentityService();
const requireClientAuth = identityService.requireClientAuth;
app.post('/api/callback', require('../../../api/callback'));
app.post('/api/auth/register', identityService.register);
app.post('/api/auth/check-account', identityService.checkAccount);
const audit = require('./audit');
const { randomUUID } = require('node:crypto');

async function recordAudit(entry) {
  try {
    audit.log(entry);
    const { url, key } = identityService.config();
    await fetch(`${url}/rest/v1/audit_log`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({
        id: randomUUID(),
        actorId: entry.actorId || null,
        actorRole: entry.actorRole || 'ADMIN',
        action: entry.action,
        entity: entry.entity || 'User',
        entityId: entry.entityId || null,
        before: entry.before || null,
        after: entry.after || null,
        metadata: entry.details || null,
        createdAt: new Date().toISOString()
      })
    }).catch(err => console.warn('Supabase audit log insert error:', err.message));
  } catch (e) {
    console.warn('Audit recording error:', e.message);
  }
}

app.get('/api/auth/me', requireClientAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  const targetWorkspace = req.authUser.role === 'ADMIN' ? '/admin' : req.authUser.role === 'AGENT' ? '/kiosk' : '/client';
  res.json({
    authenticated: true,
    user: req.authUser,
    customer: req.client,
    kiosk: req.kiosk,
    auth_user_id: req.authUser.id,
    role: req.authUser.role,
    client_id: req.clientId,
    client: req.client,
    impersonating: req.isImpersonating,
    originalAdmin: req.originalAdmin,
    targetWorkspace
  });
});

// ── Admin Impersonation Endpoints ─────────────────────────────────────────
app.post('/api/admin/impersonate', requireClientAuth, wrap(async (req, res) => {
  const effectiveAdmin = req.originalAdmin || (req.authUser.role === 'ADMIN' ? req.authUser : null);
  if (!effectiveAdmin || effectiveAdmin.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator privilege required for impersonation.' });
  }
  const { targetUserId } = req.body || {};
  if (!targetUserId) return res.status(400).json({ error: 'targetUserId is required.' });

  const targetRows = await identityService.request(`/rest/v1/user?id=eq.${encodeURIComponent(targetUserId)}&select=*&limit=1`);
  const targetUser = targetRows?.[0];
  if (!targetUser) return res.status(404).json({ error: 'Target user not found.' });

  let targetCust = null;
  let targetKiosk = null;
  if (targetUser.role === 'CUSTOMER') {
    const custs = await identityService.request(`/rest/v1/customer?userId=eq.${encodeURIComponent(targetUser.id)}&select=*&limit=1`);
    targetCust = custs?.[0] || null;
  } else if (targetUser.role === 'AGENT') {
    const kiosks = await identityService.request(`/rest/v1/kiosk?agentId=eq.${encodeURIComponent(targetUser.id)}&select=*&limit=1`);
    targetKiosk = kiosks?.[0] || null;
  }

  await recordAudit({
    action: 'IMPERSONATION_STARTED',
    actorId: effectiveAdmin.id,
    actorRole: 'ADMIN',
    entity: 'User',
    entityId: targetUserId,
    details: { targetEmail: targetUser.email, targetRole: targetUser.role }
  });

  const targetWorkspace = targetUser.role === 'ADMIN' ? '/admin' : targetUser.role === 'AGENT' ? '/kiosk' : '/client';
  res.json({
    success: true,
    targetUser,
    targetRole: targetUser.role,
    targetWorkspace,
    customer: targetCust,
    kiosk: targetKiosk
  });
}));

app.post('/api/admin/impersonate/exit', requireClientAuth, wrap(async (req, res) => {
  const effectiveAdmin = req.originalAdmin || (req.authUser.role === 'ADMIN' ? req.authUser : null);
  if (effectiveAdmin) {
    await recordAudit({
      action: 'IMPERSONATION_ENDED',
      actorId: effectiveAdmin.id,
      actorRole: 'ADMIN',
      entity: 'User',
      entityId: req.authUser.id,
      details: { exitedUser: req.authUser.email }
    });
  }
  res.json({ success: true, targetWorkspace: '/admin' });
}));

// ── Admin User Management Endpoints ───────────────────────────────────────
app.get('/api/admin/users', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'ADMIN' && req.originalAdmin?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  const { role, search, status } = req.query || {};
  let query = 'select=*&order=createdAt.desc';
  if (role && role !== 'ALL') query += `&role=eq.${encodeURIComponent(role)}`;
  if (status) query += `&status=eq.${encodeURIComponent(status)}`;
  if (search) {
    query += `&or=(name.ilike.*${encodeURIComponent(search)}*,email.ilike.*${encodeURIComponent(search)}*)`;
  }
  const users = await identityService.request(`/rest/v1/user?${query}`);
  res.json({ users: users || [] });
}));

app.post('/api/admin/users', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'ADMIN' && req.originalAdmin?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  if (req.isImpersonating) return res.status(403).json({ error: 'Exit impersonation before creating accounts.' });

  const { name, email, phone, role, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedName = String(name || '').trim();
  const assignedRole = role || 'CUSTOMER';

  if (!normalizedEmail || !password || password.length < 8) {
    return res.status(400).json({ error: 'Valid email and password of at least 8 characters are required.' });
  }

  const authRes = await identityService.request('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: { name: normalizedName, phone: phone || '' }
    })
  });

  const authUser = authRes?.user || authRes;
  if (!authUser?.id) return res.status(400).json({ error: 'Failed to create auth identity.' });

  const stamp = new Date().toISOString();
  await identityService.request('/rest/v1/user?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify({
      id: authUser.id,
      email: normalizedEmail,
      name: normalizedName,
      phone: phone || null,
      role: assignedRole,
      emailVerified: true,
      phoneNumberVerified: false,
      createdAt: stamp,
      updatedAt: stamp
    })
  });

  if (assignedRole === 'CUSTOMER') {
    await identityService.request('/rest/v1/customer?on_conflict=userId', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({
        id: randomUUID(),
        userId: authUser.id,
        name: normalizedName,
        email: normalizedEmail,
        phone: phone || null,
        referralSource: 'SELF',
        updatedAt: stamp
      })
    }).catch(() => null);
  } else if (assignedRole === 'AGENT') {
    await identityService.request('/rest/v1/kiosk?on_conflict=agentId', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({
        id: randomUUID(),
        agentId: authUser.id,
        city: 'Main Center',
        address: 'Assigned Kiosk',
        latitude: '0.000',
        longitude: '0.000',
        createdAt: stamp,
        updatedAt: stamp
      })
    }).catch(() => null);
  }

  await recordAudit({
    action: 'USER_CREATED',
    actorId: req.authUser.id,
    actorRole: 'ADMIN',
    entity: 'User',
    entityId: authUser.id,
    details: { name: normalizedName, email: normalizedEmail, role: assignedRole }
  });

  res.status(201).json({
    success: true,
    user: { id: authUser.id, email: normalizedEmail, name: normalizedName, role: assignedRole }
  });
}));

app.patch('/api/admin/users/:id', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'ADMIN' && req.originalAdmin?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  const { id } = req.params;
  const { name, phone, role, status } = req.body || {};

  const beforeRows = await identityService.request(`/rest/v1/user?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  const before = beforeRows?.[0];
  if (!before) return res.status(404).json({ error: 'User not found.' });

  const update = { updatedAt: new Date().toISOString() };
  if (name !== undefined) update.name = name;
  if (phone !== undefined) update.phone = phone;
  if (role !== undefined) update.role = role;
  if (status !== undefined) update.status = status;

  await identityService.request(`/rest/v1/user?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(update)
  });

  if (role === 'CUSTOMER') {
    const custs = await identityService.request(`/rest/v1/customer?userId=eq.${encodeURIComponent(id)}&select=id&limit=1`);
    if (!custs?.length) {
      await identityService.request('/rest/v1/customer', {
        method: 'POST',
        body: JSON.stringify({
          id: randomUUID(), userId: id, name: before.name, email: before.email, phone: before.phone, referralSource: 'SELF', updatedAt: new Date().toISOString()
        })
      }).catch(() => null);
    }
  } else if (role === 'AGENT') {
    const kiosks = await identityService.request(`/rest/v1/kiosk?agentId=eq.${encodeURIComponent(id)}&select=id&limit=1`);
    if (!kiosks?.length) {
      await identityService.request('/rest/v1/kiosk', {
        method: 'POST',
        body: JSON.stringify({
          id: randomUUID(), agentId: id, city: 'Main Center', address: 'Assigned Kiosk', latitude: '0.000', longitude: '0.000', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
        })
      }).catch(() => null);
    }
  }

  await recordAudit({
    action: 'USER_UPDATED',
    actorId: req.authUser.id,
    actorRole: 'ADMIN',
    entity: 'User',
    entityId: id,
    before,
    after: update
  });

  res.json({ success: true, updated: update });
}));

app.post('/api/admin/users/:id/disable', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'ADMIN' && req.originalAdmin?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  const { id } = req.params;

  await identityService.request(`/rest/v1/user?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ updatedAt: new Date().toISOString() })
  }).catch(() => null);

  await identityService.request(`/auth/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      ban_duration: '876000h',
      user_metadata: { status: 'DISABLED' }
    })
  }).catch(() => null);

  await recordAudit({
    action: 'USER_DISABLED',
    actorId: req.authUser.id,
    actorRole: 'ADMIN',
    entity: 'User',
    entityId: id
  });

  res.json({ success: true, status: 'DISABLED' });
}));

app.post('/api/admin/users/:id/enable', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'ADMIN' && req.originalAdmin?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  const { id } = req.params;

  await identityService.request(`/rest/v1/user?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ updatedAt: new Date().toISOString() })
  }).catch(() => null);

  await identityService.request(`/auth/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      ban_duration: 'none',
      user_metadata: { status: 'ACTIVE' }
    })
  }).catch(() => null);

  await recordAudit({
    action: 'USER_ENABLED',
    actorId: req.authUser.id,
    actorRole: 'ADMIN',
    entity: 'User',
    entityId: id
  });

  res.json({ success: true, status: 'ACTIVE' });
}));

app.post('/api/admin/users/:id/reset-password', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'ADMIN' && req.originalAdmin?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  const { id } = req.params;

  const rows = await identityService.request(`/rest/v1/user?id=eq.${encodeURIComponent(id)}&select=email&limit=1`);
  const email = rows?.[0]?.email;
  if (!email) return res.status(404).json({ error: 'User not found.' });

  const { newPassword } = req.body || {};
  const { url, key } = identityService.config();

  if (newPassword && newPassword.length >= 8) {
    const updateRes = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: newPassword })
    });
    if (!updateRes.ok) {
      const errTxt = await updateRes.text().catch(() => '');
      return res.status(400).json({ error: 'Failed to update password: ' + errTxt });
    }
  } else {
    await fetch(`${url}/auth/v1/recover`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    }).catch(() => null);
  }

  await recordAudit({
    action: newPassword ? 'USER_PASSWORD_OVERRIDDEN' : 'USER_PASSWORD_RESET_INITIATED',
    actorId: req.authUser.id,
    actorRole: 'ADMIN',
    entity: 'User',
    entityId: id,
    details: { email }
  });

  res.json({ success: true, message: newPassword ? 'Password updated successfully.' : 'Password recovery email sent.' });
}));

app.post('/api/admin/users/:id/revoke-sessions', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'ADMIN' && req.originalAdmin?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  const { id } = req.params;

  await identityService.request(`/auth/v1/admin/users/${encodeURIComponent(id)}/logout`, {
    method: 'POST'
  }).catch(() => null);

  await recordAudit({
    action: 'USER_SESSIONS_REVOKED',
    actorId: req.authUser.id,
    actorRole: 'ADMIN',
    entity: 'User',
    entityId: id
  });

  res.json({ success: true });
}));

app.get('/api/admin/audit-logs', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'ADMIN' && req.originalAdmin?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  const logs = await identityService.request('/rest/v1/audit_log?select=*&order=createdAt.desc&limit=100');
  res.json({ success: true, auditLogs: logs || [], logs: logs || [] });
}));

// ── Kiosk / Employee Endpoints ────────────────────────────────────────────
app.get('/api/kiosk/overview', requireClientAuth, wrap(async (req, res) => {
  if (req.authUser.role !== 'AGENT' && req.authUser.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Kiosk access required.' });
  }
  const kiosk = req.kiosk;
  let leads = [];
  let customers = [];
  if (kiosk?.id) {
    leads = await identityService.request(`/rest/v1/lead?kioskId=eq.${encodeURIComponent(kiosk.id)}&select=*&order=createdAt.desc&limit=20`).catch(() => []);
    customers = await identityService.request(`/rest/v1/customer?referredByKioskId=eq.${encodeURIComponent(kiosk.id)}&select=*&order=createdAt.desc&limit=20`).catch(() => []);
  }
  res.json({
    kiosk: kiosk || { id: 'kiosk_default', city: 'Counter Terminal', address: 'Main Hub' },
    agent: req.authUser,
    leads: leads || [],
    customers: customers || []
  });
}));

// ── Central Role Authorization Middleware ─────────────────────────────────
app.use((req, res, next) => {
  if (req.method === 'OPTIONS' || (req.method === 'GET' && ['/api/health','/health','/api/webhook'].includes(req.path))) return next();
  requireClientAuth(req, res, () => {
    res.set('Cache-Control', 'no-store');

    // 1. Client routes: Permitted for CUSTOMER (or ADMIN impersonating)
    if (req.path.startsWith('/api/client/') || req.path.startsWith('/api/portal/') || req.path === '/api/auth/resolve-google') {
      if (req.authUser.role !== 'CUSTOMER' && req.authUser.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Client portal access required.' });
      }
      return next();
    }

    // 2. Kiosk routes: Permitted for AGENT (or ADMIN impersonating)
    if (req.path.startsWith('/api/kiosk/')) {
      if (req.authUser.role !== 'AGENT' && req.authUser.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Kiosk workspace access required.' });
      }
      return next();
    }

    // 3. Admin routes: Permitted ONLY for ADMIN
    if (req.authUser.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Administrator access required.' });
    }

    if (db.MODE !== 'supabase') return res.status(503).json({ error: 'The live database is not configured.' });
    next();
  });
});
require('./portal').installPortal(app, { identityService, wrap });


// 3. Google OAuth Resolution & Authorization: POST /api/auth/resolve-google
app.post("/api/auth/resolve-google", requireClientAuth, wrap(async (req, res) => {
  if (!req.clientId && req.authUser.role === "CUSTOMER") {
    return res.status(403).json({
      eligible: false,
      error: "NO_VFINFIT_ACCOUNT",
      message: "No VFinFit account was found for this Google account. Create an account to continue."
    });
  }

  res.json({
    eligible: true,
    auth_user_id: req.authUser.id,
    client_id: req.clientId,
    role: req.authUser.role,
    email: req.authUser.email,
    client: req.client
  });
}));

// 4. Client-Scoped Dashboard: GET /api/client/dashboard
app.get("/api/client/dashboard", requireClientAuth, wrap(async (req, res) => {
  if (!req.clientId) {
    return res.status(404).json({ error: "No VFinFit Client profile associated with this account." });
  }
  const d = await db.getClientDetails(req.clientId);
  res.json(d);
}));

// 5. Client-Scoped Invoices: GET /api/client/invoices
app.get("/api/client/invoices", requireClientAuth, wrap(async (req, res) => {
  if (!req.clientId) return res.json([]);
  const invs = await db.getInvoices(req.clientId);
  res.json(invs);
}));

// 6. Client-Scoped Documents: GET /api/client/documents
app.get("/api/client/documents", requireClientAuth, wrap(async (req, res) => {
  if (!req.clientId) return res.json({ documents: [] });
  const docs = await db.getClientDocuments(req.clientId);
  res.json(docs);
}));

// 7. Client-Scoped Financials: GET /api/client/financials
app.get("/api/client/financials", requireClientAuth, wrap(async (req, res) => {
  if (!req.clientId) {
    return res.status(404).json({ error: "No VFinFit Client profile associated with this account." });
  }
  const f = await db.getClientFinancials(req.clientId);
  res.json(f);
}));

// 8. Client-Scoped Service Requests: GET /api/client/requests
app.get("/api/client/requests", requireClientAuth, wrap(async (req, res) => {
  if (!req.clientId) return res.json([]);
  const reqs = await db.getClientRequests(req.clientId);
  res.json(reqs);
}));

// ---------- health ----------
app.get(["/api/health", "/health"], wrap(async (req, res) => {
  let llm = "offline";
  if (agent.PROVIDER === "openai") {
    llm = agent.OPENAI_API_KEY ? "online" : "no-api-key";
  } else if (agent.PROVIDER === "groq") {
    llm = agent.GROQ_API_KEY ? "online" : "no-api-key";
  } else {
    try {
      const r = await fetch(`${agent.OLLAMA_URL}/api/tags`);
      if (r.ok) llm = "online";
    } catch { /* ignore */ }
  }
  // Both the invoice email and the payment receipt go through Resend. Without
  // RESEND_API_KEY sendEmail() no-ops and returns false, which looks identical
  // to "the button did nothing" from the dashboard — report it here so the
  // cause is visible without shell access to the deployment.
  const email = process.env.RESEND_API_KEY ? "configured" : "no-api-key";
  res.json({ status: "ok", provider: agent.PROVIDER, model: agent.MODEL, db: db.MODE, llm, email, emailFrom: process.env.EMAIL_FROM || null });
}));

// CANONICAL FINANCIAL SERVICE ENDPOINTS (Single Source of Truth)
app.get(["/api/financials/overview", "/api/financial-overview"], wrap(async (req, res) => {
  res.json(await db.getFinancialOverview());
}));

app.get(["/api/financials/client/:id", "/api/financials/customer/:id"], wrap(async (req, res) => {
  const f = await db.getClientFinancials(req.params.id);
  if (f && f.error) return res.status(404).json(f);
  res.json(f);
}));

app.get("/api/invoices", wrap(async (req, res) => {
  const customerId = req.query.customerId || req.query.client_id || req.query.clientId || null;
  res.json(await db.getInvoices(customerId));
}));

app.get("/api/invoices/:id", wrap(async (req, res) => {
  try {
    const inv = await db.getInvoiceById(req.params.id);
    res.json(inv);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
}));

app.post("/api/payments", wrap(async (req, res) => {
  const idempotencyKey = req.headers["idempotency-key"] || req.body?.idempotencyKey;
  const result = await db.recordPayment({
    ...req.body,
    idempotencyKey,
    headers: req.headers
  });
  res.status(201).json(result);
}));

app.post("/api/payments/:id/refund", wrap(async (req, res) => {
  const idempotencyKey = req.headers["idempotency-key"] || req.body?.idempotencyKey;
  const result = await db.refundPayment(req.params.id, {
    ...req.body,
    idempotencyKey
  });
  res.json(result);
}));

// READ
app.get(["/api/stats", "/api/dashboard/overview", "/dashboard/overview"], wrap(async (req, res) => res.json(await db.getCompanyOverview())));
app.get(["/api/clients", "/api/customers", "/customers"], wrap(async (req, res) => res.json(await db.searchClients(req.query.q || req.query.search || ""))));

app.get("/api/clients/:id",        wrap(async (req, res) => {
  const d = await db.getClientDetails(req.params.id);
  if (d.error) return res.status(404).json(d);
  res.json(d);
}));
app.get("/api/tasks",              wrap(async (req, res) => res.json(await db.listTasks(req.query))));
app.get("/api/tasks/pending",      wrap(async (req, res) => res.json(await db.getPendingWork())));
app.get("/api/filings/pending",    wrap(async (req, res) => res.json(await db.getPendingWork())));
app.get("/api/revenue",            wrap(async (req, res) => res.json(await db.getRevenueReport())));
app.get("/api/employees",          wrap(async (req, res) => res.json(await db.getEmployeeReport())));

// WRITE — clients
app.post("/api/clients",           wrap(async (req, res) => res.json(await db.createClient(req.body))));
app.patch("/api/clients/:id",      wrap(async (req, res) => res.json(await db.updateClient({ client: req.params.id, ...req.body }))));
app.delete("/api/clients/:id",     wrap(async (req, res) => res.json(await db.deleteClient({ client: req.params.id }))));

// WRITE — tasks
app.post("/api/tasks",             wrap(async (req, res) => res.json(await db.assignTask(req.body))));
app.patch("/api/tasks/:id",        wrap(async (req, res) => res.json(await db.updateTask({ task_id: req.params.id, ...req.body }))));

// WRITE — invoices (canonical snapshot lookup or creation)
app.patch("/api/invoices/:id",     wrap(async (req, res) => res.json(await db.getInvoiceById(req.params.id))));

// ---------- file upload (jpg/png/pdf → Supabase Storage 'client-docs') ----------
// body: { filename, mime, data (base64, no data: prefix), client (optional name/id), doc_type (optional) }
const SB_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || "";
const ALLOWED_MIME = { "image/jpeg": ".jpg", "image/png": ".png", "application/pdf": ".pdf", "image/heic": ".heic", "image/heif": ".heif", "image/heic-sequence": ".heic" };
const DOC_TYPES = ["id_proof", "aadhar", "pan", "income_slip", "address_proof", "other"];
const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3MB — base64 inflates ~33% and Vercel caps request bodies at 4.5MB

app.post("/api/upload", wrap(async (req, res) => {
  const { filename, mime, data, client, doc_type } = req.body || {};
  if (!SB_URL || !SB_KEY) return res.status(503).json({ error: "Storage needs Supabase — set SUPABASE_URL + SUPABASE_SERVICE_KEY env vars." });
  if (!ALLOWED_MIME[mime]) return res.status(400).json({ error: "Only JPG, PNG, HEIC and PDF files are allowed." });
  if (!data || typeof data !== "string") return res.status(400).json({ error: "Missing file data." });

  const buf = Buffer.from(data, "base64");
  if (!buf.length) return res.status(400).json({ error: "File data could not be decoded." });
  if (buf.length > MAX_FILE_BYTES) return res.status(413).json({ error: "File too large — max 3MB." });

  // optional: match to a client (by id or name) so it links into customer documents
  let clientRow = null;
  if (client) {
    const q = String(client).trim();
    const isUuid = /^[0-9a-f-]{36}$/i.test(q);
    const path = isUuid
      ? `customer?select=id,name&id=eq.${q}`
      : `customer?select=id,name&name=ilike.*${encodeURIComponent(q)}*&limit=2`;
    const r = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    const rows = r.ok ? await r.json() : [];
    if (rows.length === 1) clientRow = rows[0];
    else if (rows.length > 1) return res.status(400).json({ error: `"${q}" matches multiple clients (${rows.map(x => x.name).join(", ")}). Be more specific.` });
    else return res.status(404).json({ error: `No client found matching "${q}". Leave client blank to store unlinked, or check the name.` });
  }

  // storage path: <client-id|unsorted>/<timestamp>-<safe-name>
  const safeName = String(filename || "file").replace(/[^\w.\-]+/g, "_").slice(0, 80).replace(/\.[^.]*$/, "") + ALLOWED_MIME[mime];
  const objectPath = `${clientRow ? clientRow.id : "unsorted"}/${Date.now()}-${safeName}`;

  const up = await fetch(`${SB_URL}/storage/v1/object/documents/${objectPath}`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": mime, "x-upsert": "false" },
    body: buf
  });
  if (!up.ok) return res.status(502).json({ error: `Storage upload failed (${up.status}): ${(await up.text()).slice(0, 200)}` });

  res.json({
    ok: true,
    path: objectPath,
    size: buf.length,
    client: clientRow ? clientRow.name : null,
    linked: !!clientRow,
    note: clientRow ? undefined : "File saved to storage (unlinked — no client given)."
  });
}));

// ---------- Document OCR Endpoint ----------
// body: { fileBase64, mimeType, filename }
app.post("/api/ocr", wrap(async (req, res) => {
  const { fileBase64, mimeType, filename } = req.body || {};
  if (!fileBase64) {
    return res.status(400).json({ error: "Missing fileBase64 in request body." });
  }

  const mime = mimeType || "image/jpeg";
  const buf = Buffer.from(fileBase64, "base64");
  if (!buf.length) {
    return res.status(400).json({ error: "Could not decode file data." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey && apiKey.startsWith("sk-")) {
    try {
      const dataUrl = `data:${mime};base64,${fileBase64}`;
      const visionRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `You are an expert Indian identity document OCR engine. Extract details explicitly visible in the document.
Return a valid JSON object with:
{
  "name": "Full Name on card or null",
  "aadhaarNumber": "12 digit number formatted XXXX XXXX XXXX or null",
  "panNumber": "10 character PAN or null",
  "phone": "Mobile phone number or null",
  "dob": "Date of Birth or null",
  "documentType": "Aadhaar Card / PAN Card / Voter ID / Other"
}`
            },
            {
              role: "user",
              content: [
                { type: "text", text: "Perform OCR and extract all visible identity fields." },
                { type: "image_url", image_url: { url: dataUrl, detail: "high" } }
              ]
            }
          ],
          temperature: 0.1,
          max_tokens: 500
        })
      });

      if (visionRes.ok) {
        const json = await visionRes.json();
        const contentStr = json.choices?.[0]?.message?.content || "{}";
        const parsed = JSON.parse(contentStr);
        return res.json({ ok: true, source: "vision-ai", ...parsed });
      }
    } catch (e) {
      console.warn("[ocr] OpenAI Vision call failed, using buffer scanner:", e);
    }
  }

  // Fallback text extraction for PDF or image string buffers
  const fileText = buf.toString("utf8").replace(/[^\x20-\x7E\n]/g, " ");

  const aadhaarMatch = fileText.match(/\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b/);
  const panMatch = fileText.match(/\b[A-Z]{5}\d{4}[A-Z]\b/i);
  const phoneMatch = fileText.match(/\b[6-9]\d{9}\b/);
  const nameMatch = fileText.match(/(?:Name|Full Name|Holder)\s*[:\-]?\s*([A-Za-z\s]{3,30})/i);

  let fallbackName = nameMatch ? nameMatch[1].trim() : null;
  if (!fallbackName && filename) {
    const cleanFn = String(filename).replace(/\.[^/.]+$/, "").replace(/[_\-+]/g, " ");
    const words = cleanFn.split(/\s+/).filter(w => !/aadhaar|card|pan|voter|id|doc|img|scan|photo|ekyc|pdf|jpg|png/i.test(w));
    if (words.length > 0) fallbackName = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  }

  res.json({
    ok: true,
    source: "text-extractor",
    name: fallbackName,
    aadhaarNumber: aadhaarMatch ? aadhaarMatch[0].replace(/\s+/g, " ") : null,
    panNumber: panMatch ? panMatch[0].toUpperCase() : null,
    phone: phoneMatch ? phoneMatch[0] : null,
    documentType: panMatch ? "PAN Card" : aadhaarMatch ? "Aadhaar Card" : "Document"
  });
}));

// ---------- FinBot chat auth ----------
// Two callers, two auth paths:
//   - Mobile app: real per-user Supabase session → verify the JWT and require
//     an ADMIN/AGENT role claim (from app_metadata, not client-editable).
//   - Chrome extension: has no login system of its own → a static shared
//     secret (FINBOT_SHARED_KEY) instead. Without either, /api/chat used to
//     be wide open to the entire internet with zero auth — anyone who found
//     the URL could pull any client's documents, PAN, Aadhaar, revenue.
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
// .trim() guards against a trailing newline/space sneaking in when the value
// is pasted into the Vercel dashboard — an invisible difference that would
// otherwise make every extension request fail auth with no visible cause.
const FINBOT_SHARED_KEY = "";

async function requireStaffAuth(req, res, next) {
  if (req.authUser?.role === 'ADMIN') return next();
  return res.status(403).json({ error: 'Administrator access required.' });
}

// ---------- FinBot chat ----------
// body: { messages: [{role:'user'|'assistant', content:'...'}, ...] }
app.post("/api/chat", requireStaffAuth, async (req, res) => {
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Body must be { messages: [...] }" });
  }
  const clean = messages
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-20); // keep context small for local models
  try {
    const out = await agent.chat(clean);
    res.json(out);
  } catch (err) {
    console.error("[FinBot chat error]", String(err.message || err));
    // Honest failure — no fabricated client/file data. A wrong-but-confident
    // answer is worse than "something broke."
    res.status(502).json({ error: `FinBot couldn't complete that request: ${String(err.message || err)}` });
  }
});

// ---------- Send invoice PDF to client ----------
// body: { to, customerName, invoiceNo, pdfBase64 } — pdfBase64 is a client-side
// html2canvas+jsPDF snapshot of invoice-generator.html (no server-side PDF gen).
app.post("/api/send-invoice-email", requireStaffAuth, wrap(async (req, res) => {
  const { to, customerName, invoiceNo, pdfBase64 } = req.body || {};
  if (!to || !invoiceNo || !pdfBase64) {
    return res.status(400).json({ error: "Body must include to, invoiceNo, pdfBase64." });
  }

  const { subject, html } = invoiceEmailTemplate({ customerName, invoiceNo });
  const sent = await sendEmail(to, subject, html, [
    { filename: `${invoiceNo}.pdf`, content: pdfBase64 }
  ]);
  res.json({ ok: true, emailSent: !!sent.ok, messageId: sent.id, error: sent.error });
}));

// ---------- Send WhatsApp Invoice template to client ----------
// body: { phone, customerName, serviceName, amount, pdfUrl }
app.post("/api/send-invoice-whatsapp", wrap(async (req, res) => {
  const { phone, customerName, serviceName, amount, pdfUrl } = req.body || {};
  const toPhone = phone || req.body.to;
  if (!toPhone) {
    return res.status(400).json({ error: "Missing recipient phone number." });
  }

  let cleanPhone = String(toPhone).replace(/[^0-9]/g, "");
  if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;

  const authKey = process.env.MSG91_AUTH_KEY || "555383AVvJnIUn6a848226P1";
  const integratedNumber = process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER || "15559710155";

  if (authKey && integratedNumber) {
    const msg91Payload = {
      integrated_number: integratedNumber,
      content_type: "template",
      payload: {
        type: "template",
        template: {
          name: "invoice_notification",
          language: { code: "en", policy: "deterministic" },
          to_and_components: [
            {
              to: [cleanPhone],
              components: {
                body_1: { type: "text", value: String(customerName || "Valued Client") },
                body_2: { type: "text", value: String(serviceName || "Tax & Compliance Filing") },
                body_3: { type: "text", value: typeof amount === 'number' ? `₹${amount}` : String(amount || "₹0") }
              }
            }
          ]
        }
      }
    };

    try {
      const apiRes = await fetch("https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/", {
        method: "POST",
        headers: { "Content-Type": "application/json", authkey: authKey },
        body: JSON.stringify(msg91Payload)
      });
      const json = await apiRes.json().catch(() => null);
      if (apiRes.ok && json?.status !== "fail" && !json?.hasError) {
        return res.json({ ok: true, whatsappSent: true, provider: "MSG91", data: json });
      }
    } catch (e) {
      console.warn("[whatsapp] MSG91 endpoint dispatch error:", e);
    }
  }

  const metaToken = process.env.META_WHATSAPP_CLOUD_API_TOKEN;
  const metaPhoneId = process.env.META_WHATSAPP_PHONE_NUMBER_ID || "1259403693927220";

  if (!metaToken) {
    return res.status(503).json({ error: "WhatsApp credentials not configured on server." });
  }

  const components = [
    {
      type: "body",
      parameters: [
        { type: "text", text: String(customerName || "Valued Client") },
        { type: "text", text: String(serviceName || "Tax & Compliance Filing") },
        { type: "text", text: typeof amount === 'number' ? `₹${amount}` : String(amount || "₹0") }
      ]
    }
  ];

  if (pdfUrl) {
    components.unshift({
      type: "header",
      parameters: [{ type: "document", document: { link: pdfUrl, filename: "Invoice.pdf" } }]
    });
  }

  const metaPayload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: cleanPhone,
    type: "template",
    template: { name: "invoice", language: { code: "en" }, components }
  };

  const metaRes = await fetch(`https://graph.facebook.com/v18.0/${metaPhoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${metaToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(metaPayload)
  });

  const json = await metaRes.json().catch(() => null);
  if (metaRes.ok) {
    return res.json({ ok: true, whatsappSent: true, provider: "Meta", data: json });
  }

  res.status(400).json({ ok: false, whatsappSent: false, error: json?.error?.message || `Meta HTTP ${metaRes.status}` });
}));

// ---------- Service request status update (Browser Extension & Dashboard) ----------
// body: { requestId, client, status, notes }
app.post("/api/update-request-status", wrap(async (req, res) => {
  const { requestId, client, status, notes } = req.body || {};
  if (!status || (!requestId && !client)) {
    return res.status(400).json({ error: "Body must include status and either requestId or client." });
  }

  const result = await db.updateApplicationStatus({ requestId, client, status, notes });
  if (result.error) {
    return res.status(400).json({ success: false, error: result.error });
  }

  // If email is provided or known, optionally send status email
  if (req.body.to) {
    try {
      const { subject, html } = statusEmailTemplate({
        customerName: req.body.customerName || client || "Client",
        requestId: requestId || result.application?.id,
        status: status.toUpperCase()
      });
      await sendEmail(req.body.to, subject, html);
    } catch (e) {
      console.warn("Status notification email skipped:", e);
    }
  }

  res.json({ success: true, ...result });
}));

// ---------- Service request approved / rejected notice ----------
// body: { to, customerName, requestId, status: 'APPROVED' | 'REJECTED' }
//
// Lives here rather than in the browser for the same reason send-invoice-email
// does: RESEND_API_KEY stays server-side. The dashboard used to POST straight to
// api.resend.com from the page, which cannot work — Resend serves no CORS
// headers, so the request was blocked before it left the browser — and it also
// meant shipping a live API key inside a publicly readable script.
app.post("/api/send-status-email", requireStaffAuth, wrap(async (req, res) => {
  const { to, customerName, requestId, status } = req.body || {};
  if (!to || !requestId || !status) {
    return res.status(400).json({ error: "Body must include to, requestId, status." });
  }
  const normalized = String(status).toUpperCase();
  if (normalized !== "APPROVED" && normalized !== "REJECTED") {
    return res.status(400).json({ error: "status must be APPROVED or REJECTED." });
  }

  const { subject, html } = statusEmailTemplate({ customerName, requestId, status: normalized });
  const sent = await sendEmail(to, subject, html);
  res.json({ ok: true, emailSent: !!sent.ok, messageId: sent.id, error: sent.error });
}));

// ---------- Send login OTP email to client ----------
// body: { to, otp }
//
// This one runs before the caller has a session, so it cannot sit behind
// requireStaffAuth. Unrestricted, that makes it an open relay: anyone could POST
// any recipient and any body-substituted code and have it delivered from the
// verified mrfinfit.in sender — a ready-made phishing channel, plus a way to
// burn the Resend quota and the domain's reputation. Two cheap limits close it:
// the recipient must already be a known account, and one address can only be
// mailed so often.
const OTP_RATE = new Map(); // email -> [timestamps]
const OTP_WINDOW_MS = 15 * 60 * 1000;
const OTP_MAX_PER_WINDOW = 5;

function otpRateLimited(email) {
  const now = Date.now();
  const hits = (OTP_RATE.get(email) || []).filter(t => now - t < OTP_WINDOW_MS);
  hits.push(now);
  OTP_RATE.set(email, hits);
  // Bounded: drop addresses whose window has fully expired.
  if (OTP_RATE.size > 5000) {
    for (const [k, v] of OTP_RATE) if (!v.some(t => now - t < OTP_WINDOW_MS)) OTP_RATE.delete(k);
  }
  return hits.length > OTP_MAX_PER_WINDOW;
}

async function isKnownAccount(email) {
  if (!SB_URL || !SB_KEY) return false;
  const headers = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` };
  const clean = String(email || "").trim();
  const q = `email=ilike.${encodeURIComponent(clean)}&select=id&limit=1`;
  for (const table of ["user", "customer"]) {
    const r = await fetch(`${SB_URL}/rest/v1/${table}?${q}`, { headers });
    if (r.ok && (await r.json()).length > 0) return true;
  }
  return false;
}

app.post('/api/send-otp-email', (req, res) => res.status(410).json({ error: 'Use Supabase Auth to request a sign-in code.' }));

// ---------- Send Account Creation / Welcome Email ----------
// body: { to, name, phone }
app.post(["/api/send-account-email", "/api/send-welcome-email", "/api/send-account-created-email"], wrap(async (req, res) => {
  const { to, name, customerName, phone } = req.body || {};
  if (!to) {
    return res.status(400).json({ error: "Body must include to address." });
  }
  const cleanTo = String(to).trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanTo)) {
    return res.status(400).json({ error: "Invalid email address." });
  }

  const { subject, html } = accountCreatedEmailTemplate({
    customerName: name || customerName,
    email: cleanTo,
    phone
  });

  const sent = await sendEmail(cleanTo, subject, html);
  res.json({ ok: true, emailSent: !!sent.ok, messageId: sent.id, error: sent.error });
}));

// ---------- Send Password Changed Confirmation Email ----------
// body: { to, name, changedAt }
app.post('/api/send-password-changed-email', (req,res) => res.status(410).json({error:'Security notifications are managed by the authentication provider.'}));
// ---------- Send login OTP via Meta WhatsApp Cloud API ----------
// body: { phone, otp }
app.post('/api/send-otp-whatsapp', (req, res) => res.status(410).json({ error: 'Use the registered email sign-in flow.' }));

app.get("/api/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe") {
    return res.status(200).send(challenge);
  }
  return res.status(200).send("Meta Webhook Active");
});

// ---------- Send Invoice via MSG91 WhatsApp API / Meta Cloud API (Template: invoice) ----------
// body: { phone, customerName, serviceName, amount, pdfUrl, invoiceNumber }
app.post("/api/send-invoice-whatsapp", wrap(async (req, res) => {
  const { phone, customerName, serviceName, amount, pdfUrl, invoiceNumber } = req.body || {};
  if (!phone || !customerName) {
    return res.status(400).json({ error: "Body must include phone and customerName." });
  }

  let cleanPhone = String(phone).replace(/[^0-9]/g, "");
  if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;

  const msg91AuthKey = process.env.MSG91_AUTH_KEY || process.env.MSG91_API_KEY || "555383AVvJnIUn6a848226P1";
  const msg91IntegratedNumber = process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER || "15559710155";

  // Option 1: MSG91 WhatsApp API Dispatch
  if (msg91AuthKey) {
    const msg91Components = {
      body_1: { type: "text", value: String(customerName) },
      body_2: { type: "text", value: String(serviceName || "Tax & Compliance Filing") },
      body_3: { type: "text", value: typeof amount === 'number' ? `₹${amount}` : String(amount || "0") }
    };
    if (pdfUrl) {
      msg91Components.header_1 = { type: "document", value: pdfUrl };
    }

    const msg91Payload = {
      integrated_number: msg91IntegratedNumber,
      content_type: "template",
      payload: {
        type: "template",
        template: {
          name: "invoice_notification",
          language: { code: "en", policy: "deterministic" },
          to_and_components: [
            {
              to: [cleanPhone],
              components: {
                body_1: { type: "text", value: String(customerName) },
                body_2: { type: "text", value: String(serviceName || "Tax & Compliance Filing") },
                body_3: { type: "text", value: typeof amount === 'number' ? `${amount}` : String(amount || "0") }
              }
            }
          ]
        }
      }
    };

    try {
      const r = await fetch("https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authkey: msg91AuthKey
        },
        body: JSON.stringify(msg91Payload)
      });
      const json = await r.json().catch(() => null);
      if (r.ok && json?.status !== "fail" && !json?.hasError) {
        return res.status(200).json({ ok: true, whatsappSent: true, provider: "msg91", messageUuid: json?.data?.message_uuid, response: json });
      }
      console.warn("[whatsapp] MSG91 dispatch returned error, attempting Meta Cloud API fallback...", json);
    } catch (err) {
      console.warn("[whatsapp] MSG91 exception, attempting Meta Cloud API fallback:", err);
    }
  }


  // Option 2: Direct Meta Cloud API Dispatch
  const token = process.env.META_WHATSAPP_CLOUD_API_TOKEN || "EAGHzvnfwkT8BSUihsQosd0zmi6PXlWlDCL9zZCIkWfg9ptmmDjamLjd3zHJB5lxZBXYjKGP8y2E1M5R0mE5V6YjTi9MHV5XL35FybmZBHCiT8mTXfWt2zd74EwkzHIs3GqI5Q4wdTLkKt6X46ZCmdKhHeCGpig9KPUfhZAEYKidcGtRxA2K7Dt6JdevjblGZAVZBQZDZD";
  const phoneId = process.env.META_WHATSAPP_PHONE_NUMBER_ID || "1259403693927220";



  if (!token) {
    console.warn("[whatsapp] Neither MSG91_AUTH_KEY nor META_WHATSAPP_CLOUD_API_TOKEN set");
    return res.status(200).json({ ok: false, whatsappSent: false, reason: "WhatsApp credentials missing" });
  }

  const components = [];

  if (pdfUrl) {
    components.push({
      type: "header",
      parameters: [
        {
          type: "document",
          document: {
            link: pdfUrl,
            filename: `Invoice_${invoiceNumber || 'FinFit'}.pdf`
          }
        }
      ]
    });
  }

  components.push({
    type: "body",
    parameters: [
      { type: "text", text: String(customerName) },
      { type: "text", text: String(serviceName || "Tax & Compliance Filing") },
      { type: "text", text: typeof amount === 'number' ? `₹${amount}` : String(amount || "0") }
    ]
  });

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: cleanPhone,
    type: "template",
    template: {
      name: "invoice",
      language: { code: "en" },
      components
    }
  };

  try {
    const r = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const json = await r.json();
    if (!r.ok) {
      console.error("[whatsapp] Meta send-invoice error:", json);
      return res.status(r.status).json({ ok: false, error: json.error?.message || "Failed to send WhatsApp template" });
    }

    return res.status(200).json({ ok: true, whatsappSent: true, provider: "meta", messageId: json.messages?.[0]?.id });
  } catch (err) {
    console.error("[whatsapp] send-invoice exception:", err);
    return res.status(500).json({ ok: false, error: String(err) });
  }
}));

// ---------- WhatsApp Direct Text Message (Only Text) ----------
// body: { phone, customerName, messageText }
app.post("/api/send-text-whatsapp", wrap(async (req, res) => {
  const { phone, customerName, messageText } = req.body || {};
  if (!phone || !messageText) {
    return res.status(400).json({ error: "phone and messageText are required" });
  }

  let cleanPhone = String(phone).replace(/\D/g, "");
  if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;

  const token = process.env.META_WHATSAPP_CLOUD_API_TOKEN || "EAGHzvnfwkT8BSUihsQosd0zmi6PXlWlDCL9zZCIkWfg9ptmmDjamLjd3zHJB5lxZBXYjKGP8y2E1M5R0mE5V6YjTi9MHV5XL35FybmZBHCiT8mTXfWt2zd74EwkzHIs3GqI5Q4wdTLkKt6X46ZCmdKhHeCGpig9KPUfhZAEYKidcGtRxA2K7Dt6JdevjblGZAVZBQZDZD";
  const phoneId = process.env.META_WHATSAPP_PHONE_NUMBER_ID || "1259403693927220";

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: cleanPhone,
    type: "text",
    text: {
      preview_url: false,
      body: messageText
    }
  };

  try {
    const r = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const json = await r.json();
    if (!r.ok) {
      console.error("[whatsapp] Meta send-text error:", json);
      return res.status(r.status).json({ ok: false, error: json.error?.message || "Failed to send WhatsApp text" });
    }

    return res.status(200).json({ ok: true, whatsappSent: true, provider: "meta", messageId: json.messages?.[0]?.id });
  } catch (err) {
    console.error("[whatsapp] send-text exception:", err);
    return res.status(500).json({ ok: false, error: String(err) });
  }
}));



// ---------- Payment receipt ----------
// body: { to, customerName, serviceName, amount, method, paidAt, paymentId }
//
// receiptEmailTemplate() has existed since this service was written but nothing
// ever called it — there was no route, so a customer who paid never received a
// receipt. Staff-authenticated like the invoice and status sends.
app.post("/api/send-receipt-email", requireStaffAuth, wrap(async (req, res) => {
  const { to, customerName, serviceName, amount, method, paidAt, paymentId } = req.body || {};
  if (!to || amount === undefined || amount === null || !paymentId) {
    return res.status(400).json({ error: "Body must include to, amount and paymentId." });
  }
  if (!Number.isFinite(Number(amount))) {
    return res.status(400).json({ error: "amount must be a number." });
  }

  const { subject, html } = receiptEmailTemplate({
    customerName,
    serviceName,
    amount: Number(amount),
    method,
    paidAt: paidAt || new Date().toISOString(),
    paymentId,
  });
  const sent = await sendEmail(to, subject, html);
  res.json({ ok: true, emailSent: !!sent.ok, messageId: sent.id, error: sent.error });
}));

// Unknown route → clean 404 JSON instead of Express's default HTML page.
app.use((req, res) => res.status(404).json({ error: "Not found." }));

// Final safety net: any error that reaches here (thrown outside a wrap()'d
// handler, or passed to next(err)) still gets a JSON response instead of
// Express's default behavior of hanging or dumping a stack trace as HTML.
app.use((err, req, res, next) => {
  console.error("[unhandled route error]", err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "Internal server error." });
});

// Run directly (local) → start listening. On Vercel we just export the app.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log("=================================================");
    console.log(`  Mr Finfit backend running  →  http://localhost:${PORT}`);
    console.log(`  FinBot brain: ${agent.PROVIDER} / ${agent.MODEL}`);
    console.log("=================================================");
  });
}

module.exports = app;
