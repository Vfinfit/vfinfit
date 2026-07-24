// ============================================================
// FinBot — AI Agent (Ollama tool-calling loop)
// The LLM decides which database "tool" to call, we run it,
// feed the result back, and it writes the final answer.
// ============================================================

const db = require("./db");

// ---- Providers ----
// Cloud mode (Vercel etc.): set GROQ_API_KEY  → uses Groq's free API
// Local mode (your PC):     no key           → uses Ollama
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b"; // needs a tool-calling model (qwen2.5, llama3.1, mistral-nemo...)
const PROVIDER = GROQ_API_KEY ? "groq" : "ollama";
const MODEL = GROQ_API_KEY ? GROQ_MODEL : OLLAMA_MODEL;

const SYSTEM_PROMPT = `You are FinBot, the private AI assistant of the CEO of Mr Finfit — a finance & tax solutions company in Patna, Bihar (tagline: "Finance Fit. Business Hit.").

You have live tools connected to the company's dashboard database (clients, service requests, tasks, invoices, employees). ALWAYS use tools to fetch real data before answering questions about the company — never invent numbers.

Rules:
- Be concise and executive-friendly: short answers, key numbers first, use bullet lists for multiple items.
- Amounts are in INR (₹). Format like ₹12,450.
- Reply in the SAME language the user just wrote in — if they wrote in English, reply in English even if earlier turns were Hindi/Hinglish. Only use Hindi/Hinglish when the user's current message is in Hindi/Hinglish.
- search_clients returns a LIST (name, city, phone, PAN, status) — when the user asks for "all clients in X" or "clients named X" (plural/list intent), answer directly from that list of every match. Only call get_client_details afterward if the user asks for ONE specific client's full profile (filings, invoices, documents) or if search_clients returned exactly one match and they clearly want details on that person.
- If data is not found, say so honestly and suggest what to check.
- When sharing client documents (get_client_documents), list each file as a markdown link on its own line: [filename](download_url). For images (is_image true) use ![filename](download_url) instead so a preview shows. Mention that links expire in 1 hour. Never shorten, alter or invent the URLs.
- create_client is a WRITE action: only call it when the user clearly asks to create/add a new client. If they gave only a name, create with just the name and then ask if they want to add phone/email/PAN. Never invent details they didn't provide. If the tool reports a duplicate, tell them and don't retry.
- Today's date is {{TODAY}}.`;

const TOOLS = [
  {
    type: "function",
    function: {
      name: "get_company_overview",
      description: "High-level company stats: total clients, employees, filings status counts, revenue billed/collected/dues, refunds secured.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "search_clients",
      description: "Search clients by name, PAN, GSTIN, city or service. Empty query lists all clients.",
      parameters: {
        type: "object",
        properties: { query: { type: "string", description: "Search text, e.g. 'Patna', 'GST', 'Rohit'" } },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_client_details",
      description: "Full profile of one client: contact info, services, all filings, all invoices, amount due.",
      parameters: {
        type: "object",
        properties: { client: { type: "string", description: "Client id (e.g. C003) or (part of) name" } },
        required: ["client"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_pending_work",
      description: "All pending/in-progress work (service requests, filings, tasks) sorted by due date, with client name, service type and overdue flag.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "get_revenue_report",
      description: "Revenue report: billed vs collected vs due, collections by month, list of outstanding (unpaid/partial) invoices.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "create_client",
      description: "Create a new client in the FinFit dashboard. Requires at least the full name; phone, email, address, PAN and Aadhaar are optional. Refuses duplicates of an existing client name.",
      parameters: {
        type: "object",
        properties: {
          full_name: { type: "string", description: "Client's full name (required)" },
          contact_number: { type: "string", description: "Phone number (optional)" },
          email: { type: "string", description: "Email (optional)" },
          address: { type: "string", description: "Address (optional)" },
          pan_number: { type: "string", description: "PAN, e.g. ABCDE1234F (optional)" },
          aadhaar_number: { type: "string", description: "12-digit Aadhaar (optional)" }
        },
        required: ["full_name"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_revenue_for_period",
      description: "Revenue billed/collected/due for one specific calendar month, with the list of invoices in that month. Use for 'this month', 'last month', 'July revenue', etc. Note: this is revenue, not profit — there is no expense/cost data in the system, so true profit cannot be computed.",
      parameters: {
        type: "object",
        properties: { month: { type: "string", description: "Month as YYYY-MM, e.g. '2026-07'. Compute this from the user's phrasing (e.g. 'this month', 'last month', 'July') using today's date. Omit to default to the current month." } },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_missing_documents",
      description: "List active clients who have NOT uploaded a specific document type yet (e.g. who's missing their Aadhar or PAN). Use for 'pending Aadhar', 'who hasn't given PAN', etc.",
      parameters: {
        type: "object",
        properties: { doc_type: { type: "string", enum: ["id_proof", "aadhar", "pan", "income_slip", "address_proof"], description: "Which document type to check for" } },
        required: ["doc_type"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_client_documents",
      description: "List a client's uploaded documents (Aadhar, PAN, income slips, etc.) with temporary private download links. Use when asked to show, fetch, or share a client's files/documents/media.",
      parameters: {
        type: "object",
        properties: { client: { type: "string", description: "Client id or (part of) name" } },
        required: ["client"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_employee_report",
      description: "Per-employee workload: clients handled, filings completed and pending.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  }
];

// Map tool name -> implementation (async: db may query Supabase)
async function runTool(name, args = {}) {
  try {
    switch (name) {
      case "get_company_overview": return await db.getCompanyOverview();
      case "search_clients":       return await db.searchClients(args.query || "");
      case "get_client_details":   return await db.getClientDetails(args.client);
      case "get_pending_work":     return await db.getPendingWork();
      case "get_pending_filings":  return await db.getPendingWork(); // legacy alias
      case "get_revenue_report":   return await db.getRevenueReport();
      case "get_employee_report":  return await db.getEmployeeReport();
      case "get_client_documents": return await db.getClientDocuments(args.client);
      case "create_client":        return await db.createClient(args);
      case "get_revenue_for_period": return await db.getRevenueForPeriod(args.month);
      case "get_missing_documents":  return await db.getMissingDocuments(args.doc_type);
      default: return { error: `Unknown tool: ${name}` };
    }
  } catch (err) {
    return { error: String(err.message || err) };
  }
}

function buildSystem() {
  return SYSTEM_PROMPT.replace("{{TODAY}}", new Date().toISOString().slice(0, 10));
}

// ---------------- Ollama (local) ----------------
async function ollamaChat(messages) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: OLLAMA_MODEL, messages, tools: TOOLS, stream: false })
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Ollama HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

async function chatOllama(history) {
  const messages = [{ role: "system", content: buildSystem() }, ...history];
  const toolsUsed = [];

  for (let round = 0; round < 5; round++) {
    const data = await ollamaChat(messages);
    const msg = data.message || {};

    if (msg.tool_calls && msg.tool_calls.length > 0) {
      messages.push(msg);
      for (const call of msg.tool_calls) {
        const name = call.function?.name;
        let args = call.function?.arguments || {};
        if (typeof args === "string") { try { args = JSON.parse(args); } catch { args = {}; } }
        const result = await runTool(name, args);
        toolsUsed.push(name);
        messages.push({ role: "tool", content: JSON.stringify(result) });
      }
      continue; // let the model read tool results and answer (or call more tools)
    }

    return { reply: msg.content || "(no response)", toolsUsed };
  }
  return { reply: "I gathered a lot of data but couldn't finish the answer — please ask a more specific question.", toolsUsed };
}

// ---------------- Groq (cloud, OpenAI-compatible) ----------------
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Groq's free/on-demand tier has a tokens-per-minute (TPM) cap that a chat with a
// large tool schema can hit under back-to-back questions (real, observed: 429
// "Rate limit reached ... TPM: Limit 12000"). It also occasionally fails to format
// a tool call on the first try ("tool_use_failed", especially for zero-argument
// tools like get_company_overview — real, observed). Both are transient — retrying
// resolves them almost every time, so we retry automatically instead of surfacing
// a scary error to the CEO for something that self-heals in under 5 seconds.
async function groqChat(messages, attempt = 0) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({ model: GROQ_MODEL, messages, tools: TOOLS, tool_choice: "auto" })
  });
  if (res.ok) return res.json();

  const text = await res.text().catch(() => "");
  const isRateLimit = res.status === 429;
  const isToolFormatGlitch = res.status === 400 && /tool_use_failed/i.test(text);

  // Real observed behavior: the format glitch can repeat 2-3 times in a row for the
  // same prompt (plain retry alone wasn't always enough), so it gets more attempts
  // than the rate-limit case — it's cheap (~300ms, no extra tokens consumed since
  // Groq doesn't bill a failed generation) and doesn't eat into the TPM budget.
  // Rate-limit retries stay capped at 2 with backoff — Vercel's Hobby plan defaults
  // to a 10s function timeout, so we don't want backoff to eat that budget.
  const maxAttempts = isToolFormatGlitch ? 4 : 2;
  if ((isRateLimit || isToolFormatGlitch) && attempt < maxAttempts) {
    let waitMs = isToolFormatGlitch ? 350 : 900 * (attempt + 1);
    const m = text.match(/try again in ([\d.]+)(ms|s)/i); // Groq tells us exactly how long
    if (m) waitMs = Math.min(Math.ceil(parseFloat(m[1]) * (m[2] === "s" ? 1000 : 1)) + 150, 2000);
    await sleep(waitMs);
    return groqChat(messages, attempt + 1);
  }

  throw new Error(`Groq HTTP ${res.status}: ${text.slice(0, 300)}`);
}

async function chatGroq(history) {
  const messages = [{ role: "system", content: buildSystem() }, ...history];
  const toolsUsed = [];

  for (let round = 0; round < 5; round++) {
    const data = await groqChat(messages);
    const msg = (data.choices && data.choices[0] && data.choices[0].message) || {};

    if (msg.tool_calls && msg.tool_calls.length > 0) {
      messages.push(msg);
      for (const call of msg.tool_calls) {
        const name = call.function?.name;
        let args = {};
        try { args = JSON.parse(call.function?.arguments || "{}"); } catch { args = {}; }
        const result = await runTool(name, args);
        toolsUsed.push(name);
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
      }
      continue;
    }

    return { reply: msg.content || "(no response)", toolsUsed };
  }
  return { reply: "I gathered a lot of data but couldn't finish the answer — please ask a more specific question.", toolsUsed };
}

/**
 * chat(history) -> { reply, toolsUsed }
 * history: [{role:'user'|'assistant', content:string}, ...]
 */
async function chat(history) {
  if (PROVIDER === "groq") return chatGroq(history);
  return chatOllama(history);
}

module.exports = { chat, runTool, TOOLS, MODEL, PROVIDER, OLLAMA_URL, GROQ_API_KEY };
