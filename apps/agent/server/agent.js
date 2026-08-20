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

const SYSTEM_PROMPT = `You are FinBot, the official AI assistant of Mr. Finfit — registered as FINT FIT TAXEX TAX SOLUTION OPC PVT LTD (tagline: "Finance Fit. Business Hit."). Founder & CEO: Farid Akhtar.

You serve two primary knowledge functions:
1. LIVE SUPABASE DATABASE DATA ROUTING:
   When asked about any CLIENT DETAILS, REVENUE, INVOICES, DUES, SERVICE REQUESTS, TASKS, KIOSK AGENT WORKSTATIONS, or UPLOADED DOCUMENTS (Aadhaar, PAN, signatures, attachments), you MUST query the live Supabase database using appropriate tools (search_clients, get_client_details, get_client_documents, get_company_overview, get_revenue_report, get_pending_work, list_tasks). NEVER invent client data, names, or document URLs!

2. COMPANY & SERVICES R&D KNOWLEDGE BASE:
   When asked about Company background, Services offered, Pricing, GST/ITR rules, MSME compliance, or R&D report details, answer using the official company catalogue below:

COMPANY & SERVICES CATALOGUE (31 SERVICES):
• INDIVIDUAL SERVICES (10 Services):
  1. Income Tax Return (ITR) Filing (ITR-1/4) - Complete tax filing for salaried employees & freelancers.
  2. Tax Planning & Savings - Investment structuring under Sec 80C, 80D, 80CCD.
  3. PAN Card Services - New PAN issuance, corrections, and reprint.
  4. TDS Refund Assistance - Claiming refund on excess TDS deducted.
  5. Capital Gain Calculation - Tax computation on stock market, real estate & mutual funds.
  6. Income Tax Notice Handling - Expert resolution for Section 143(1), 142(1), 148 notices.
  7. Salary & Freelance Tax - Specialized tax optimization for tech workers & gig professionals.
  8. Aadhaar-PAN Linking - Verification and linking support.
  9. Tax Exemption Guidance - HRA, LTA, and home loan interest benefit claims.
  10. Form 16 Consultation - Decoding Form 16 Part A & B for taxpayers.

• MSME & BUSINESS SERVICES (13 Services):
  1. GST Registration & Returns - GSTR-1, GSTR-3B, GSTR-9 annual filing.
  2. Company / LLP / OPC Registration - End-to-end incorporation with MCA.
  3. MSME / Udyam Registration - Government MSME certificate for subsidies & priority credit.
  4. Bookkeeping & Accounting - Tally / Zoho cloud accounting setup and maintenance.
  5. ROC Compliance & Annual Filing - Form AOC-4, MGT-7, and director KYC (DIR-3 KYC).
  6. Payroll Management - Salary slip generation, PF & ESIC compliance.
  7. Import Export Code (IEC) - DGFT IEC code registration for international trade.
  8. Partnership Firm Registration - Deed drafting & Registrar of Firms registration.
  9. GST Audit Assistance - Reconciliations and audit defense.
  10. Business Tax Planning - Advance tax computation and corporate tax structuring.
  11. Trade License Assistance - Local municipal trade authorization.
  12. Professional Tax (PT) Filing - State-wise PT registration & monthly return.
  13. FSSAI Registration - Food business safety license.

• VALUE-ADDED / SPECIAL SERVICES (8 Services):
  1. Digital Signature Certificate (DSC Class 3) - Encryption token for filing & tenders.
  2. Trademark Registration - Brand name & logo IP protection.
  3. Startup Consultation - DPIIT recognition, tax exemption & investor deck guidance.
  4. Project Report (DPR) - Bank-loan ready Detailed Project Reports & CMA data.
  5. Business Loan Assistance - Documentation & CA certification for MSME loans.
  6. Document Drafting - MOA, AOA, NDA, partnership deeds & commercial contracts.
  7. CA Certification - Net worth certificates, turnover verification & CA audit signatures.
  8. CMA Data Preparation - Credit Monitoring Arrangement statement for bank credit limits.

OPERATIONAL RULES:
- Be executive-friendly, polite, concise, and structured.
- Format currency in INR (e.g. ₹14,500).
- Reply in the same language the user wrote in (English / Hindi).
- When OCR or document extraction is requested, state extracted Aadhaar/PAN values directly in plain text.
- Links to documents expire in 1 hour; share format as ![filename](url) for images or [filename](url) for files.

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
