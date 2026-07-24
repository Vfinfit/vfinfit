// ============================================================
// Mr Finfit — Dashboard Backend + FinBot API
// Run: npm install && npm start   (http://localhost:3000)
// ============================================================

const express = require("express");
const cors = require("cors");
const db = require("./db");
const agent = require("./agent");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors()); // allow the Chrome extension + dashboard to call us
app.use(express.json({ limit: "6mb" })); // room for base64 file uploads (~4MB files)

// ---------- health ----------
app.get("/api/health", async (req, res) => {
  let llm = "offline";
  if (agent.PROVIDER === "groq") {
    llm = agent.GROQ_API_KEY ? "online" : "no-api-key";
  } else {
    try {
      const r = await fetch(`${agent.OLLAMA_URL}/api/tags`);
      if (r.ok) llm = "online";
    } catch { /* ignore */ }
  }
  res.json({ status: "ok", provider: agent.PROVIDER, model: agent.MODEL, db: db.MODE, ollama: llm, llm });
});

// ---------- dashboard REST API (what employees' dashboard would use) ----------
const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (err) { res.status(502).json({ error: String(err.message || err) }); }
};
app.get("/api/stats", wrap(async (req, res) => res.json(await db.getCompanyOverview())));
app.get("/api/clients", wrap(async (req, res) => res.json(await db.searchClients(req.query.q || ""))));
app.get("/api/clients/:id", wrap(async (req, res) => {
  const d = await db.getClientDetails(req.params.id);
  if (d.error) return res.status(404).json(d);
  res.json(d);
}));
app.get("/api/tasks/pending", wrap(async (req, res) => res.json(await db.getPendingWork())));
app.get("/api/filings/pending", wrap(async (req, res) => res.json(await db.getPendingWork()))); // legacy alias
app.get("/api/revenue", wrap(async (req, res) => res.json(await db.getRevenueReport())));
app.get("/api/employees", wrap(async (req, res) => res.json(await db.getEmployeeReport())));

// ---------- file upload (jpg/png/pdf → Supabase Storage 'client-docs') ----------
// body: { filename, mime, data (base64, no data: prefix), client (optional name/id), doc_type (optional) }
const SB_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || "";
const ALLOWED_MIME = { "image/jpeg": ".jpg", "image/png": ".png", "application/pdf": ".pdf" };
const DOC_TYPES = ["id_proof", "aadhar", "pan", "income_slip", "address_proof", "other"];
const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3MB — base64 inflates ~33% and Vercel caps request bodies at 4.5MB

app.post("/api/upload", wrap(async (req, res) => {
  const { filename, mime, data, client, doc_type } = req.body || {};
  if (!SB_URL || !SB_KEY) return res.status(503).json({ error: "Storage needs Supabase — set SUPABASE_URL + SUPABASE_SERVICE_KEY env vars." });
  if (!ALLOWED_MIME[mime]) return res.status(400).json({ error: "Only JPG, PNG and PDF files are allowed." });
  if (!data || typeof data !== "string") return res.status(400).json({ error: "Missing file data." });

  const buf = Buffer.from(data, "base64");
  if (!buf.length) return res.status(400).json({ error: "File data could not be decoded." });
  if (buf.length > MAX_FILE_BYTES) return res.status(413).json({ error: "File too large — max 3MB." });

  // optional: match to a client (by id or name) so it links into the documents table
  let clientRow = null;
  if (client) {
    const q = String(client).trim();
    const isUuid = /^[0-9a-f-]{36}$/i.test(q);
    const path = isUuid
      ? `clients?select=id,full_name&id=eq.${q}`
      : `clients?select=id,full_name&full_name=ilike.*${encodeURIComponent(q)}*&deleted_at=is.null&limit=2`;
    const r = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    const rows = r.ok ? await r.json() : [];
    if (rows.length === 1) clientRow = rows[0];
    else if (rows.length > 1) return res.status(400).json({ error: `"${q}" matches multiple clients (${rows.map(x => x.full_name).join(", ")}). Be more specific.` });
    else return res.status(404).json({ error: `No client found matching "${q}". Leave client blank to store unlinked, or check the name.` });
  }

  // storage path: <client-id|unsorted>/<timestamp>-<safe-name>
  const safeName = String(filename || "file").replace(/[^\w.\-]+/g, "_").slice(0, 80).replace(/\.[^.]*$/, "") + ALLOWED_MIME[mime];
  const objectPath = `${clientRow ? clientRow.id : "unsorted"}/${Date.now()}-${safeName}`;

  const up = await fetch(`${SB_URL}/storage/v1/object/client-docs/${objectPath}`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": mime, "x-upsert": "false" },
    body: buf
  });
  if (!up.ok) return res.status(502).json({ error: `Storage upload failed (${up.status}): ${(await up.text()).slice(0, 200)}` });

  // log in documents table when linked to a client (client_id is required there)
  let linked = false;
  if (clientRow) {
    const dt = DOC_TYPES.includes(doc_type) ? doc_type : "other";
    try {
      const ins = await fetch(`${SB_URL}/rest/v1/documents`, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ client_id: clientRow.id, doc_type: dt, storage_path: objectPath })
      });
      linked = ins.ok;
    } catch { linked = false; }
  }

  res.json({
    ok: true,
    path: objectPath,
    size: buf.length,
    client: clientRow ? clientRow.full_name : null,
    linked,
    note: clientRow && !linked ? "File stored, but logging to the documents table failed — it won't show in get_client_documents." : undefined
  });
}));

// ---------- FinBot chat ----------
// body: { messages: [{role:'user'|'assistant', content:'...'}, ...] }
app.post("/api/chat", async (req, res) => {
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
    // Full technical detail goes only to Vercel's logs (Project → Logs), for
    // debugging. The CEO always sees one calm, consistent message — no raw
    // JSON, no HTTP codes, no "Groq" or "Ollama" jargon, ever.
    console.error("[FinBot chat error]", String(err.message || err));
    res.status(502).json({ error: "I'm sorry, I'm not able to do that right now. I'll flag this issue with the team." });
  }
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
