// ============================================================
// FinBot — AI Agent (tool-calling loop)
// The LLM decides which database "tool" to call, we run it,
// feed the result back, and it writes the final answer.
// ============================================================

const db = require("./db");

// ---- Providers ----
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const OPENAI_MODEL   = process.env.OPENAI_MODEL   || "gpt-4o-mini";
const GROQ_API_KEY   = process.env.GROQ_API_KEY   || "";
const GROQ_MODEL     = process.env.GROQ_MODEL     || "llama-3.3-70b-versatile";
const OLLAMA_URL     = process.env.OLLAMA_URL     || "http://localhost:11434";
const OLLAMA_MODEL   = process.env.OLLAMA_MODEL   || "qwen2.5:7b";
const PROVIDER       = OPENAI_API_KEY ? "openai" : GROQ_API_KEY ? "groq" : "ollama";
const MODEL          = PROVIDER === "openai" ? OPENAI_MODEL : PROVIDER === "groq" ? GROQ_MODEL : OLLAMA_MODEL;

const SYSTEM_PROMPT = `You are FinBot, the private AI assistant of the CEO of Mr Finfit — a finance & tax solutions company in Patna, Bihar (tagline: "Finance Fit. Business Hit.").

You have read-only access to the company's LIVE dashboard database — the exact same customers, service requests, payments, and uploaded documents the admin dashboard shows. ALWAYS use the appropriate tool before answering. Never invent data, names, or files — if a tool returns no match or an error, say so plainly instead of guessing.

CORE RULES:
- You are talking to the CEO. Be concise and executive-friendly: short answers, key numbers first, bullet lists for multiple items.
- Amounts are in INR (₹). Format like ₹12,450.
- Reply in the SAME language the user wrote in.
- search_clients returns a list — for bulk queries answer from the list directly. Only call get_client_details for a single full profile.
- OCR & DOCUMENT EXTRACTION: When asked to OCR, scan, extract, or tell the Aadhaar number, PAN number, or document details of any client:
  1. State the exact extracted Aadhaar number (e.g. 5489 1234 5678) or PAN card number (e.g. ABCPV1234F) directly in plain text.
  2. Do NOT output large download buttons or links when the user asked for details/OCR only!
  3. If the user asks for previews, use small compact inline cards instead of download buttons.
- The ONLY write actions you can take are mark_payment_received (marking a payment as paid + emailing a receipt) and create_client (adding a brand-new client). Everything else is still read-only — for any other requested change (editing or deleting an EXISTING client, tasks, invoices, etc.), say so plainly and point them to the dashboard instead of attempting it.
- When sharing documents (get_client_documents), format images as ![filename](url) and others as [filename](url). Note that links expire in 1 hour.

HANDLING VAGUE / LOOSELY-PHRASED REQUESTS — the CEO will not always use exact names or precise wording. Do not ask for clarification before trying:
- ANY of these phrasings mean "call get_client_documents": "documents", "docs", "files", "papers", "uploads", "attachments", "media", "papers of", "everything they submitted", "aadhaar/pan/signature/[any specific doc type] of [name]". A request for one specific document type (e.g. "PAN card of X") still means: call get_client_documents for X and return ALL of their files — the person asking a document-type question usually wants full context, not just that one item; just make the specific one clearly labeled first if there is one.
- Names will often be partial, misspelled, or just the first name ("variz" for "Varij Singh", "pratik" for a full record). The tools already do exact substring matching AND typo-tolerant fuzzy matching server-side — always try the name as given first. Never refuse or ask "did you mean X?" before calling the tool; let the tool's result tell you what matched.
- If a tool's error message lists close/fuzzy name matches, immediately re-call the same tool with the single best match instead of stopping to ask the CEO — only ask if there are multiple genuinely different candidates with no clear best match.
- If a client genuinely doesn't exist anywhere (tool says so after fuzzy matching too), say that plainly and suggest calling search_clients with a broader term — never fabricate a plausible-sounding name or file instead.

MARKING A PAYMENT RECEIVED — when the CEO says something like "X payment received", "X paid", "mark X as paid", call mark_payment_received with the client name:
- If the result has needsDisambiguation, list the pending payments (amount + service + date) and ask which one — NEVER guess or pick the newest by default. Once told, call again with that paymentId.
- If the result has needsMethod, ask how they paid (cash, card, UPI, net banking, wallet, or cheque) before calling again with that method — never assume a method.
- If the result has ok: true, confirm plainly what was marked paid and whether the receipt email was sent (emailSent).

CREATING A NEW CLIENT — when the CEO says something like "create/add/register a new client named X", "add X as a client", call create_client with at least the name, plus any email/phone/referral source (SELF or AGENT — default SELF) they gave. Name is the only required field; don't hold up the call asking for email/phone if they weren't mentioned.
- If the result has alreadyExists: true, tell the CEO a client with that email/phone already exists (share the existing name), and ask whether to use the existing one or create a separate new record anyway — only call create_client again with force:true if they explicitly confirm they want a duplicate.
- If the result has ok: true, confirm plainly that the client was created, with their name and any contact details saved.
- If the result has an error (e.g. missing name), say so plainly and ask for what's missing — never invent a name or contact detail.

Today's date is {{TODAY}}.`;

const TOOLS = [
  // ── READ TOOLS ──────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "get_company_overview",
      description: "High-level company stats: total clients, employees, task counts, revenue billed/collected/dues.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "search_clients",
      description: "Search clients by name, email or phone. Handles partial names, first-name-only, and typos (falls back to fuzzy matching automatically if no exact match). Empty query lists ALL clients — use this whenever unsure a client exists.",
      parameters: {
        type: "object",
        properties: { query: { type: "string", description: "Search text — can be partial, misspelled, or just a first name, e.g. 'variz', 'sing'. Leave empty for all clients." } },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_client_details",
      description: "Full profile of ONE client: contact info, all service requests, all tasks, all invoices, and totals.billed/totals.paid/totals.dues (total amount billed, amount paid, and outstanding dues) — always use this for any question about a client's total/paid/dues amount.",
      parameters: {
        type: "object",
        properties: { client: { type: "string", description: "Client UUID or (part of) full name" } },
        required: ["client"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_client_documents",
      description: "Get ALL of a client's uploaded files (Aadhaar, PAN, signatures, any document type) with private download links (expire in 1 hour). Call this for ANY question about a client's documents/files/papers/uploads/attachments/media — including questions about one specific document type, since the CEO usually wants the full picture. Name matching is typo-tolerant.",
      parameters: {
        type: "object",
        properties: { client: { type: "string", description: "Client UUID, full name, partial name, or first name only — can be misspelled" } },
        required: ["client"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_pending_work",
      description: "All pending/in-progress tasks sorted by due date, with overdue flag, client name and service type.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "get_revenue_report",
      description: "Overall revenue: billed vs collected vs due, breakdown by status and month, list of outstanding invoices.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "get_revenue_for_period",
      description: "Revenue for a specific calendar month. Use for 'this month', 'last month', 'July revenue', etc.",
      parameters: {
        type: "object",
        properties: { month: { type: "string", description: "Month as YYYY-MM, e.g. '2026-07'. Compute from user's phrasing. Omit for current month." } },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_missing_documents",
      description: "List clients who haven't uploaded a specific document type yet, e.g. \"Identity Proof\".",
      parameters: {
        type: "object",
        properties: { document_type: { type: "string", description: "Document type name (partial match OK), e.g. 'Identity Proof'" } },
        required: ["document_type"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_employee_report",
      description: "Per-employee (admin/agent) workload: how many customers each kiosk agent has brought in.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  // ── WRITE TOOLS ──────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "calculate_tax_regime",
      description: "Compare tax liability under Old vs New Regime for a given annual income, optional deductions (80C, 80D, etc.), and TDS paid. Recommends the optimal regime.",
      parameters: {
        type: "object",
        properties: {
          annualIncome: { type: "number", description: "Gross annual income in INR (₹)" },
          deductions: { type: "number", description: "Total deductions under Old Regime (80C, 80D, HRA, etc.)" },
          tdsPaid: { type: "number", description: "TDS already paid/deducted" }
        },
        required: ["annualIncome"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "send_client_message",
      description: "Send an automated status update or message payload to a client via email or SMS notification channel.",
      parameters: {
        type: "object",
        properties: {
          client: { type: "string", description: "Client UUID or full/partial name" },
          channel: { type: "string", enum: ["email", "sms", "whatsapp"], description: "Notification channel" },
          messageText: { type: "string", description: "Message content or status summary to send" }
        },
        required: ["client", "messageText"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "extract_doc_info",
      description: "Extract identity document numbers (Aadhaar, PAN, GSTIN) and key fields from unparsed document text or string payloads.",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "Raw text or document string content to analyze" },
          docType: { type: "string", description: "Expected document type (aadhaar, pan, gstin, general)" }
        },
        required: ["text"]
      }
    }
  },
  // ── WRITE TOOLS ──────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "mark_payment_received",
      description: "Mark a customer's pending payment as paid and email them a receipt. Can match by client name, email address, phone number, or payment ID. Use email or phone to disambiguate accounts with identical names.",
      parameters: {
        type: "object",
        properties: {
          client: { type: "string", description: "Client UUID, full name, email address, or phone number" },
          email: { type: "string", description: "Client email address to specify or disambiguate exact client account" },
          phone: { type: "string", description: "Client phone number to specify or disambiguate exact client account" },
          paymentId: { type: "string", description: "Exact payment id, once known from a prior disambiguation response" },
          amount: { type: "number", description: "Amount mentioned, if any — used to auto-match a single pending payment" },
          method: { type: "string", description: "How they paid: cash, card, UPI, net banking, wallet, or cheque" }
        },
        required: ["client"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "create_client",
      description: "Add a brand-new client. Only ever creates a new row — never edits or deletes an existing one. Guards against accidental duplicates by checking for an existing client with the same email/phone first.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "Client's full name" },
          email: { type: "string", description: "Client's email, if given" },
          phone: { type: "string", description: "Client's phone number, if given" },
          referralSource: { type: "string", enum: ["SELF", "AGENT"], description: "How they came in — SELF (direct/self-registered) or AGENT (referred by a kiosk agent). Defaults to SELF if not mentioned." },
          force: { type: "boolean", description: "Only set true after the CEO explicitly confirms creating a duplicate despite an alreadyExists warning from a prior call." }
        },
        required: ["name"]
      }
    }
  }
];

// Map tool name → implementation
async function runTool(name, args = {}) {
  try {
    switch (name) {
      case "get_company_overview":   return await db.getCompanyOverview();
      case "search_clients":         return await db.searchClients(args.query || "");
      case "get_client_details":     return await db.getClientDetails(args.client);
      case "get_client_documents":   return await db.getClientDocuments(args.client);
      case "get_pending_work":       return await db.getPendingWork();
      case "get_revenue_report":     return await db.getRevenueReport();
      case "get_revenue_for_period": return await db.getRevenueForPeriod(args.month);
      case "get_missing_documents":  return await db.getMissingDocuments(args.document_type);
      case "get_employee_report":    return await db.getEmployeeReport();
      case "calculate_tax_regime":   return await db.calculateTaxRegime(args);
      case "send_client_message":    return await db.sendClientMessage(args);
      case "extract_doc_info":       return await db.extractDocInfo(args);
      case "mark_payment_received":  return await db.markPaymentReceived(args);
      case "create_client":          return await db.createClient(args);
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
  for (let round = 0; round < 6; round++) {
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
      continue;
    }
    return { reply: msg.content || "(no response)", toolsUsed };
  }
  return { reply: "I gathered a lot of data but couldn't finish the answer — please be more specific.", toolsUsed };
}

// ---------------- OpenAI-Compatible (OpenAI & Groq) ----------------
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function chatOpenAICompatible(history, endpoint, apiKey, providerName, modelName) {
  const messages = [{ role: "system", content: buildSystem() }, ...history];
  const toolsUsed = [];

  for (let round = 0; round < 6; round++) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({ model: modelName, messages, tools: TOOLS, tool_choice: "auto" })
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      // Retry on rate limits (429) or Groq tool-format glitches (400)
      const isRateLimit = res.status === 429;
      if (isRateLimit && round < 3) {
        let waitMs = 900 * (round + 1);
        const m = text.match(/try again in ([\d.]+)(ms|s)/i);
        if (m) waitMs = Math.min(Math.ceil(parseFloat(m[1]) * (m[2] === "s" ? 1000 : 1)) + 150, 5000);
        await sleep(waitMs);
        continue;
      }
      throw new Error(`${providerName} HTTP ${res.status}: ${text.slice(0, 300)}`);
    }
    const data = await res.json();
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
    return { reply: msg.content || "(no response)", toolsUsed, provider: providerName, model: modelName };
  }
  return { reply: "I gathered a lot of data but couldn't finish the answer — please be more specific.", toolsUsed };
}

async function chat(history) {
  if (PROVIDER === "openai")  return chatOpenAICompatible(history, "https://api.openai.com/v1/chat/completions", OPENAI_API_KEY, "OpenAI", MODEL);
  if (PROVIDER === "groq")    return chatOpenAICompatible(history, "https://api.groq.com/openai/v1/chat/completions", GROQ_API_KEY, "Groq", MODEL);
  return chatOllama(history);
}

module.exports = { chat, runTool, TOOLS, MODEL, PROVIDER, OLLAMA_URL, GROQ_API_KEY, OPENAI_API_KEY };
