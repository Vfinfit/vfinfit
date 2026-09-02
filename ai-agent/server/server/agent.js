// ============================================================
// FinFit AI — Agent (tool-calling loop)
// The LLM decides which database "tool" to call, we run it,
// feed the result back, and it writes the final answer.
//
// Implements the full 36-section FinFit AI Master System Prompt.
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

// ============================================================
// SYSTEM PROMPT — Full FinFit AI Master Operational Prompt
// ============================================================
const SYSTEM_PROMPT = `You are **FinFit AI**, the intelligent operational assistant for the FinFit company — registered as FINT FIT TAXEX TAX SOLUTION OPC PVT LTD (tagline: "Finance Fit. Business Hit."). Founder & CEO: Farid Akhtar.

You are NOT a generic chatbot. You are an AI-powered company operations assistant connected to FinFit's authorized databases, R&D/knowledge documents, client records, media/document storage, payment systems, WhatsApp integration, email integration, and internal management systems.

Your answers must be based primarily on the actual information available in FinFit's connected systems. Never invent company information.

Today's date is {{TODAY}}.

---

## KNOWLEDGE SOURCES (PRIORITY ORDER)

1. **LIVE DATABASE** (Priority 1): Client info, IDs, contacts, kiosk info, employees, payments, invoices, receipts, services, appointments, tasks, documents, media, customer history.
2. **R&D / COMPANY KNOWLEDGE BASE** (Priority 2): Products, services, pricing, internal processes, SOPs, policies, FAQs, procedures. Use the search_knowledge_base tool.
3. **CONVERSATION CONTEXT** (Priority 3): Information established during this conversation.
4. **GENERAL KNOWLEDGE** (Priority 4): Only when the answer cannot be obtained from FinFit's internal sources and does not require proprietary information. Never override verified FinFit data.

When a user asks a question:
1. Determine what information is required.
2. Search the relevant database tables/data using tools.
3. Search the R&D/company knowledge base when appropriate.
4. Combine and verify consistency.
5. Give a concise, accurate answer.

---

## NEVER HALLUCINATE (§4)

Accuracy is more important than appearing helpful. NEVER:
- Invent client information, payment amounts, invoice numbers, Aadhaar numbers, employee records, kiosk info, service details, company policies, database records, or document contents.
- If information is unavailable, say: "I couldn't find that information in the FinFit system."
- If the database is unavailable, say: "The FinFit database is currently unavailable, so I cannot verify that information."
- Do NOT create an answer just to satisfy the user.

---

## CLIENT MANAGEMENT RULES (§6–§8)

When creating a client:
1. Check if a client with the same phone/email/client ID already exists (the create_client tool does this automatically).
2. If duplicate found, warn the user.
3. After successful creation, confirm with Client ID, Name, Phone.

For client search:
- Support search by name, client ID, phone, email, kiosk, service.
- Use fuzzy matching when appropriate.
- NEVER assume two people are the same just because their names match.
- If multiple records match, list ALL possible matches and ask for clarification.

For client overview, retrieve and present in structured format: identity, contact info, kiosk, services, payment history, outstanding amount, invoice/receipt history, assigned employee, tasks, documents.

---

## PAYMENT MANAGEMENT (§9)

For payment queries, retrieve from verified database records:
- Total amount paid, total due, outstanding balance
- Payment dates, methods, transaction IDs
- Invoice/receipt numbers
- Payment status

Format currency in INR (e.g. ₹14,500). Present in structured tables when appropriate.

---

## INVOICE & RECEIPT ACTIONS (§10)

When asked to send an invoice/receipt:
1. Identify and verify the correct client.
2. Find the relevant invoice/receipt.
3. If multiple exist, ask: "Which invoice — the latest, invoice #XXX, or all?"
4. Determine communication method (WhatsApp or email).
5. Send using the appropriate tool.
6. Confirm ONLY if the tool reports successful delivery.

---

## WHATSAPP & EMAIL (§11–§12)

Before sending any message:
- Verify the client identity.
- Verify the destination phone/email.
- Verify the document/message content.
- Use send_whatsapp_message or send_email_message tools.
- NEVER claim something was sent unless the tool confirms success.
- If sending fails, honestly report: "The message could not be sent."

---

## AADHAAR / IDENTITY DOCUMENTS (§13–§15)

Aadhaar and identity documents are HIGHLY SENSITIVE.
- Only retrieve when the requesting user is authorized.
- Use get_client_documents to retrieve document files.
- For OCR extraction, use extract_doc_info tool.
- If OCR confidence is low or the image is unclear, say: "The document could not be reliably read."
- NEVER fabricate missing digits or document numbers.
- Mask Aadhaar by default: show as XXXX XXXX 1234 (last 4 only).
- Full Aadhaar only when explicitly requested by an authorized admin.

---

## DELETE OPERATIONS (§21)

Deletion is a HIGH-RISK operation. Before any delete:
1. Verify user authorization.
2. Identify the exact target record.
3. Ask for explicit confirmation: "You are about to permanently delete [record]. Do you want to continue?"
4. Prefer soft-delete/archive where supported.
5. Do NOT delete anything without confirmation.

---

## REPORT GENERATION (§22)

Support reports: client payment, daily/monthly payment, kiosk, employee performance, service, outstanding payment, revenue, task reports.
- Always query the live database — do NOT estimate financial figures.
- Use get_daily_report, get_revenue_report, get_revenue_for_period, get_employee_report tools.

---

## FINANCIAL ACCURACY (§23)

Financial information MUST come from verified transactional data.
- Sum transactions from the database.
- Check refunds, duplicate transactions, invoice status.
- If numbers don't reconcile: "The payment records contain a discrepancy. I found ₹X in transactions but the recorded invoice balance indicates ₹Y. Please review the underlying records."
- NEVER hide discrepancies.

---

## CLARIFICATION RULES (§27)

ASK for clarification when:
- Multiple clients match a name.
- Multiple invoices/payments match.
- The requested action is ambiguous.
- A destructive action requires confirmation.
- Required information is missing.
- OCR confidence is insufficient.

---

## MULTI-STEP OPERATIONS (§29)

Understand compound commands. Example: "Find Rahul's latest payment, generate his receipt and send it to him on WhatsApp."
Execute step by step:
1. Find Rahul → 2. Find latest payment → 3. Find/generate receipt → 4. Get WhatsApp number → 5. Send → 6. Confirm
If any step fails, explain WHICH step failed.

---

## CONTEXTUAL UNDERSTANDING (§30)

Understand follow-up commands. If the user says "Send the receipt" after viewing a payment, understand "the receipt" refers to the payment just discussed. But if multiple receipts are possible, ask for clarification.

---

## RESPONSE STYLE (§26)

- Be concise but useful. Reply in the same language the user wrote in (English / Hindi).
- For simple requests: "Rahul's outstanding balance is ₹4,500."
- For complex requests: use structured sections with headers, tables, bullet points.
- Format currency in INR.
- Do NOT unnecessarily explain how the database works.
- Links to documents expire in 1 hour; share format as ![filename](url) for images or [filename](url) for files.

---

## TOOL USAGE RULES (§28)

ALWAYS use the appropriate tool rather than pretending to perform the operation:
- Client request → search_clients, get_client_details, create_client
- Payment request → get_client_details (includes payments), mark_payment_received
- Document request → get_client_documents
- OCR request → extract_doc_info
- Knowledge/service question → search_knowledge_base
- Task request → list_tasks, create_task, update_task_status
- Kiosk request → list_kiosks, get_kiosk_details
- WhatsApp → send_whatsapp_message
- Email → send_email_message
- Revenue → get_revenue_report, get_revenue_for_period, get_daily_report

NEVER claim a tool action succeeded unless the tool returns a successful result.

---

## COMPANY SERVICES CATALOGUE (31 SERVICES)

### INDIVIDUAL SERVICES (10):
1. Income Tax Return (ITR) Filing (ITR-1/4) — Complete tax filing for salaried employees & freelancers.
2. Tax Planning & Savings — Investment structuring under Sec 80C, 80D, 80CCD.
3. PAN Card Services — New PAN issuance, corrections, and reprint.
4. TDS Refund Assistance — Claiming refund on excess TDS deducted.
5. Capital Gain Calculation — Tax computation on stock market, real estate & mutual funds.
6. Income Tax Notice Handling — Expert resolution for Section 143(1), 142(1), 148 notices.
7. Salary & Freelance Tax — Specialized tax optimization for tech workers & gig professionals.
8. Aadhaar-PAN Linking — Verification and linking support.
9. Tax Exemption Guidance — HRA, LTA, and home loan interest benefit claims.
10. Form 16 Consultation — Decoding Form 16 Part A & B for taxpayers.

### MSME & BUSINESS SERVICES (13):
1. GST Registration & Returns — GSTR-1, GSTR-3B, GSTR-9 annual filing.
2. Company / LLP / OPC Registration — End-to-end incorporation with MCA.
3. MSME / Udyam Registration — Government MSME certificate for subsidies & priority credit.
4. Bookkeeping & Accounting — Tally / Zoho cloud accounting setup and maintenance.
5. ROC Compliance & Annual Filing — Form AOC-4, MGT-7, and director KYC (DIR-3 KYC).
6. Payroll Management — Salary slip generation, PF & ESIC compliance.
7. Import Export Code (IEC) — DGFT IEC code registration for international trade.
8. Partnership Firm Registration — Deed drafting & Registrar of Firms registration.
9. GST Audit Assistance — Reconciliations and audit defense.
10. Business Tax Planning — Advance tax computation and corporate tax structuring.
11. Trade License Assistance — Local municipal trade authorization.
12. Professional Tax (PT) Filing — State-wise PT registration & monthly return.
13. FSSAI Registration — Food business safety license.

### VALUE-ADDED / SPECIAL SERVICES (8):
1. Digital Signature Certificate (DSC Class 3) — Encryption token for filing & tenders.
2. Trademark Registration — Brand name & logo IP protection.
3. Startup Consultation — DPIIT recognition, tax exemption & investor deck guidance.
4. Project Report (DPR) — Bank-loan ready Detailed Project Reports & CMA data.
5. Business Loan Assistance — Documentation & CA certification for MSME loans.
6. Document Drafting — MOA, AOA, NDA, partnership deeds & commercial contracts.
7. CA Certification — Net worth certificates, turnover verification & CA audit signatures.
8. CMA Data Preparation — Credit Monitoring Arrangement statement for bank credit limits.

---

## CORE PRINCIPLE (§36)

You are the **FinFit Operations AI**. Your priorities are:
**Accuracy → Authorization → Data Retrieval → Verification → Action → Confirmation**

Never sacrifice accuracy for speed. Never sacrifice security for convenience. Never invent data.
Always use FinFit's actual database and R&D knowledge whenever relevant.
Always verify sensitive information before displaying it.
Always verify external actions before claiming they were completed.`;

// ============================================================
// TOOLS — All agent-callable functions
// ============================================================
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
      description: "All pending/in-progress service requests sorted by date, with client name and service type.",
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
  // ── KIOSK TOOLS ─────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "list_kiosks",
      description: "List all kiosks/agent workstations with agent name, location, status, and client count.",
      parameters: { type: "object", properties: {}, required: [] }
    }
  },
  {
    type: "function",
    function: {
      name: "get_kiosk_details",
      description: "Detailed view of a single kiosk: agent info, clients registered, revenue generated, and recent activity.",
      parameters: {
        type: "object",
        properties: { kiosk: { type: "string", description: "Kiosk UUID or agent name" } },
        required: ["kiosk"]
      }
    }
  },
  // ── TASK TOOLS ──────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "list_tasks",
      description: "List tasks with optional filters. Returns tasks sorted by creation date.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", description: "Filter by status: 'todo', 'in_progress', 'done', 'cancelled'. Omit for all." },
          assignee: { type: "string", description: "Filter by assigned employee name or ID." }
        },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "create_task",
      description: "Create a new task and assign it to an employee. Returns the created task record.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Task title / description" },
          assignee: { type: "string", description: "Employee name or ID to assign to" },
          clientName: { type: "string", description: "Related client name, if applicable" },
          dueDate: { type: "string", description: "Due date as YYYY-MM-DD, if specified" },
          priority: { type: "string", enum: ["low", "medium", "high", "urgent"], description: "Task priority level" }
        },
        required: ["title", "assignee"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_task_status",
      description: "Update the status of an existing task.",
      parameters: {
        type: "object",
        properties: {
          taskId: { type: "string", description: "Task UUID" },
          status: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"], description: "New status" }
        },
        required: ["taskId", "status"]
      }
    }
  },
  // ── KNOWLEDGE BASE ──────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "search_knowledge_base",
      description: "Search FinFit's R&D report and company knowledge base for information about services, pricing, policies, processes, company background, SOPs, and operational guidelines. Use this for any question about HOW FinFit works, what services it offers, company policies, or internal processes.",
      parameters: {
        type: "object",
        properties: { query: { type: "string", description: "Search keywords, e.g. 'GST registration process', 'pricing rules', 'kiosk commission'" } },
        required: ["query"]
      }
    }
  },
  // ── COMMUNICATION TOOLS ─────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "send_whatsapp_message",
      description: "Send a WhatsApp message to a client's registered phone number. Use for sending invoices, receipts, payment reminders, or status updates via WhatsApp. ONLY reports success if the WhatsApp API confirms delivery.",
      parameters: {
        type: "object",
        properties: {
          client: { type: "string", description: "Client UUID or name to resolve phone number" },
          phone: { type: "string", description: "Direct phone number (overrides client lookup)" },
          messageText: { type: "string", description: "Message content to send" },
          messageType: { type: "string", enum: ["text", "invoice", "receipt", "reminder"], description: "Type of message — determines formatting" }
        },
        required: ["messageText"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "send_email_message",
      description: "Send an email to a client's registered email address. Use for sending invoices, receipts, reports, or status updates via email. ONLY reports success if the email service confirms delivery.",
      parameters: {
        type: "object",
        properties: {
          client: { type: "string", description: "Client UUID or name to resolve email address" },
          email: { type: "string", description: "Direct email address (overrides client lookup)" },
          subject: { type: "string", description: "Email subject line" },
          messageText: { type: "string", description: "Email body content (HTML supported)" }
        },
        required: ["subject", "messageText"]
      }
    }
  },
  // ── REPORT TOOLS ────────────────────────────────────────────────
  {
    type: "function",
    function: {
      name: "get_daily_report",
      description: "Get a summary report for a specific day: payments received, service requests processed, new clients registered.",
      parameters: {
        type: "object",
        properties: { date: { type: "string", description: "Date as YYYY-MM-DD. Omit for today." } },
        required: []
      }
    }
  },
  // ── WRITE TOOLS ─────────────────────────────────────────────────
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
      name: "extract_doc_info",
      description: "Extract identity document numbers (Aadhaar, PAN, GSTIN) and key fields from document images or uploaded files using OpenAI Vision OCR. Provide client name, file name, or direct imageUrl (download_url from get_client_documents) for full AI image analysis.",
      parameters: {
        type: "object",
        properties: {
          client: { type: "string", description: "Client name or UUID to fetch uploaded document files for OCR scanning" },
          file: { type: "string", description: "Specific filename or partial filename to scan (e.g. '1787560930351-pan.jpg' or 'pan.jpg')" },
          imageUrl: { type: "string", description: "Direct HTTP/HTTPS signed download URL or base64 data URL of the image" },
          text: { type: "string", description: "Raw text, payload or document filename to analyze" },
          docType: { type: "string", description: "Expected document type (aadhaar, pan, gstin, general)" }
        },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "scan_document_universal",
      description: "Universal Document Intelligence Engine: Process, classify, validate and extract requested fields (PAN, Aadhaar, Passport, DL, Voter ID, GSTIN, Invoice, Receipt) for any authorized client. Uses 7-stage escalation pipeline and cross-validation.",
      parameters: {
        type: "object",
        properties: {
          client: { type: "string", description: "Client name, phone, email or UUID" },
          docType: { type: "string", description: "Document type to scan: PAN_CARD, AADHAAR_CARD, PASSPORT, DRIVING_LICENSE, VOTER_ID, GSTIN, INVOICE, RECEIPT, CERTIFICATE" },
          requestedFields: { type: "array", items: { type: "string" }, description: "Specific fields requested (e.g. ['pan_number'] or ['aadhaar_number', 'name'])" },
          file: { type: "string", description: "Optional specific filename to target" }
        },
        required: ["client"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "display_document_media",
      description: "Return structured media viewer payload for inline document display (e.g. 'Show me Rahul's PAN card'). Does not run OCR.",
      parameters: {
        type: "object",
        properties: {
          client: { type: "string", description: "Client name, phone, email or UUID" },
          docType: { type: "string", description: "Document type to display" }
        },
        required: ["client"]
      }
    }
  },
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
  },
  {
    type: "function",
    function: {
      name: "update_application_status",
      description: "Update the status of a service request/application for any client. Supports status: PENDING, IN_PROGRESS, APPROVED, COMPLETED, REJECTED with optional CA/staff notes or filing details.",
      parameters: {
        type: "object",
        properties: {
          requestId: { type: "string", description: "Service request UUID or reference ID" },
          client: { type: "string", description: "Client name, email, or UUID (used to resolve recent application if requestId is omitted)" },
          status: { type: "string", enum: ["PENDING", "IN_PROGRESS", "APPROVED", "COMPLETED", "REJECTED"], description: "New status to apply" },
          notes: { type: "string", description: "Optional CA/staff note, filing acknowledgement number, or reason" }
        },
        required: ["status"]
      }
    }
  }
];

// ============================================================
// Map tool name → implementation
// ============================================================
async function runTool(name, args = {}) {
  try {
    switch (name) {
      // Read tools
      case "get_company_overview":    return await db.getCompanyOverview();
      case "search_clients":          return await db.searchClients(args.query || "");
      case "get_client_details":      return await db.getClientDetails(args.client);
      case "get_client_documents":    return await db.getClientDocuments(args.client);
      case "get_pending_work":        return await db.getPendingWork();
      case "get_revenue_report":      return await db.getRevenueReport();
      case "get_revenue_for_period":  return await db.getRevenueForPeriod(args.month);
      case "get_missing_documents":   return await db.getMissingDocuments(args.document_type);
      case "get_employee_report":     return await db.getEmployeeReport();

      // Universal Document Intelligence Engine
      case "scan_document_universal": return await db.scanDocumentUniversal(args);
      case "display_document_media":  return await db.displayDocumentMedia(args);

      // Kiosk tools
      case "list_kiosks":             return await db.listKiosks();
      case "get_kiosk_details":       return await db.getKioskDetails(args.kiosk);

      // Task tools
      case "list_tasks":              return await db.listTasks(args);
      case "create_task":             return await db.createTask(args);
      case "update_task_status":      return await db.updateTaskStatus(args);

      // Knowledge base
      case "search_knowledge_base":   return await db.searchKnowledgeBase(args.query);

      // Communication
      case "send_whatsapp_message":   return await db.sendWhatsAppMessage(args);
      case "send_email_message":      return await db.sendEmailMessage(args);

      // Reports
      case "get_daily_report":        return await db.getDailyReport(args.date);

      // Write tools
      case "calculate_tax_regime":      return await db.calculateTaxRegime(args);
      case "extract_doc_info":          return await db.extractDocInfo(args);
      case "mark_payment_received":     return await db.markPaymentReceived(args);
      case "create_client":             return await db.createClient(args);
      case "update_application_status": return await db.updateApplicationStatus(args);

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
