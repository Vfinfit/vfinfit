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
app.use(express.json({ limit: "1mb" }));

// ---------- health ----------
app.get("/api/health", async (req, res) => {
  let llm = "offline";
  if (agent.PROVIDER === "anthropic") {
    llm = process.env.ANTHROPIC_API_KEY ? "online" : "no-api-key";
  } else if (agent.PROVIDER === "openai") {
    llm = process.env.OPENAI_API_KEY ? "online" : "no-api-key";
  } else if (agent.PROVIDER === "groq") {
    llm = agent.GROQ_API_KEY ? "online" : "no-api-key";
  } else {
    try {
      const r = await fetch(`${agent.OLLAMA_URL}/api/tags`);
      if (r.ok) llm = "online";
    } catch { /* ignore */ }
  }
  res.json({ status: "ok", provider: agent.PROVIDER, model: agent.MODEL, db: db.MODE, llm });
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
    const raw = String(err.message || err);
    let hint = raw;
    if (agent.PROVIDER === "ollama" && raw.includes("fetch failed")) {
      hint = `Cannot reach Ollama at ${agent.OLLAMA_URL}. Is Ollama running? (run: ollama serve, then: ollama pull ${agent.MODEL})`;
    } else if (agent.PROVIDER === "groq" && (raw.includes("401") || !agent.GROQ_API_KEY)) {
      hint = "Groq API key missing/invalid. Add GROQ_API_KEY in Vercel → Project → Settings → Environment Variables, then redeploy.";
    } else if (agent.PROVIDER === "anthropic" && (raw.includes("401") || !process.env.ANTHROPIC_API_KEY)) {
      hint = "Anthropic API key missing/invalid. Add ANTHROPIC_API_KEY in Vercel → Project → Settings → Environment Variables, then redeploy.";
    } else if (agent.PROVIDER === "openai" && (raw.includes("401") || !process.env.OPENAI_API_KEY)) {
      hint = "OpenAI API key missing/invalid. Add OPENAI_API_KEY in Vercel → Project → Settings → Environment Variables, then redeploy.";
    }
    res.status(502).json({ error: hint });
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
