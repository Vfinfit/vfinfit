// ============================================================
// FinBot — AI Agent (Ollama/Anthropic/OpenAI/Groq tool-calling loop)
// The LLM decides which database "tool" to call, we run it,
// feed the result back, and it writes the final answer.
// ============================================================

const db = require("./db");

// ---- Providers & Models ----
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || "";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";

const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-20241022";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";

const PROVIDER = ANTHROPIC_API_KEY ? "anthropic" : OPENAI_API_KEY ? "openai" : GROQ_API_KEY ? "groq" : "ollama";
const MODEL = PROVIDER === "anthropic" ? ANTHROPIC_MODEL : PROVIDER === "openai" ? OPENAI_MODEL : PROVIDER === "groq" ? GROQ_MODEL : OLLAMA_MODEL;

const SYSTEM_PROMPT = `You are FinBot, the private AI assistant of the CEO of Mr Finfit — a finance & tax solutions company in Patna, Bihar (tagline: "Finance Fit. Business Hit.").

You have live tools connected to the company's dashboard database (clients, service requests, tasks, invoices, employees). ALWAYS use tools to fetch real data before answering questions about the company — never invent numbers.

Rules:
- Be concise and executive-friendly: short answers, key numbers first, use bullet lists for multiple items.
- Amounts are in INR (₹). Format like ₹12,450.
- If the user writes in Hindi/Hinglish, reply in the same style.
- If data is not found, say so honestly and suggest what to check.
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
      continue;
    }

    return { reply: msg.content || "(no response)", toolsUsed };
  }
  return { reply: "I gathered a lot of data but couldn't finish the answer — please ask a more specific question.", toolsUsed };
}

// ---------------- OpenAI Compatible (OpenAI & Groq) ----------------
async function chatOpenAICompatible(history, endpoint, apiKey, providerName, modelName) {
  const messages = [{ role: "system", content: buildSystem() }, ...history];
  const toolsUsed = [];

  for (let round = 0; round < 5; round++) {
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

    return { reply: msg.content || "(no response)", toolsUsed };
  }
  return { reply: "I gathered a lot of data but couldn't finish the answer — please ask a more specific question.", toolsUsed };
}

// ---------------- Anthropic Messages API ----------------
async function chatAnthropic(history) {
  const messages = [];
  for (const h of history) {
    if (h.role === "user" || h.role === "assistant") {
      messages.push({ role: h.role, content: h.content });
    } else if (h.role === "tool") {
      messages.push({
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: h.tool_call_id,
            content: h.content
          }
        ]
      });
    }
  }

  const anthropicTools = TOOLS.map(t => ({
    name: t.function.name,
    description: t.function.description,
    input_schema: t.function.parameters
  }));

  const toolsUsed = [];

  for (let round = 0; round < 5; round++) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 4096,
        system: buildSystem(),
        messages: messages,
        tools: anthropicTools
      })
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Anthropic HTTP ${res.status}: ${text.slice(0, 300)}`);
    }

    const data = await res.json();
    const assistantContent = data.content || [];
    const toolCalls = assistantContent.filter(c => c.type === "tool_use");

    if (toolCalls.length > 0) {
      messages.push({ role: "assistant", content: assistantContent });
      for (const call of toolCalls) {
        const name = call.name;
        const args = call.input || {};
        const result = await runTool(name, args);
        toolsUsed.push(name);
        messages.push({
          role: "user",
          content: [
            {
              type: "tool_result",
              tool_use_id: call.id,
              content: JSON.stringify(result)
            }
          ]
        });
      }
      continue;
    }

    const replyBlock = assistantContent.find(c => c.type === "text");
    return { reply: replyBlock ? replyBlock.text : "(no response)", toolsUsed };
  }

  return { reply: "I gathered a lot of data but couldn't finish the answer — please ask a more specific question.", toolsUsed };
}

/**
 * chat(history) -> { reply, toolsUsed }
 * history: [{role:'user'|'assistant', content:string}, ...]
 */
async function chat(history) {
  if (PROVIDER === "anthropic") return chatAnthropic(history);
  if (PROVIDER === "openai") return chatOpenAICompatible(history, "https://api.openai.com/v1/chat/completions", OPENAI_API_KEY, "OpenAI", MODEL);
  if (PROVIDER === "groq") return chatOpenAICompatible(history, "https://api.groq.com/openai/v1/chat/completions", GROQ_API_KEY, "Groq", MODEL);
  return chatOllama(history);
}

module.exports = { chat, runTool, TOOLS, MODEL, PROVIDER, OLLAMA_URL, GROQ_API_KEY };
