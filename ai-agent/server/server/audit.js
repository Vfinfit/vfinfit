// ============================================================
// FinFit — Audit Logger
//
// Structured audit logging for sensitive operations. Every action
// that touches identity documents, client records, administrative tools,
// or external communications is recorded here.
//
// Outputs structured JSON lines to console and persists to Supabase
// `portal_audit_events` table for durable forensic attribution.
// ============================================================

const LOG_LEVEL = process.env.AUDIT_LOG_LEVEL || "INFO";
const SUPABASE_URL = (process.env.SUPABASE_URL || "https://soxsxeubcnmkmilgkhus.supabase.co").replace(/\/+$/, "");
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "";

/**
 * Log a sensitive action and persist to portal_audit_events.
 *
 * @param {Object} entry
 * @param {string} entry.action      — e.g. "DOCUMENT_ACCESS", "CLIENT_CREATED", "CLIENT_DELETED"
 * @param {string} [entry.actorId]   — Verified UUID of the admin/user performing the action
 * @param {string} [entry.userId]    — Fallback alias for actorId
 * @param {string} [entry.role]      — Role of the user (e.g. 'ADMIN')
 * @param {string} [entry.target]    — Target record ID or description
 * @param {string} [entry.result]    — "SUCCESS", "FAILED", "DENIED"
 * @param {Object} [entry.details]   — Additional context (redacted before logging/saving)
 * @param {string} [entry.requestId] — Correlation ID from the request
 */
function log(entry) {
  const actorId = entry.actorId || entry.userId || null;
  const record = {
    timestamp: new Date().toISOString(),
    level: "AUDIT",
    action: entry.action || "UNKNOWN",
    actorId: actorId,
    role: entry.role || "ADMIN",
    target: entry.target || null,
    result: entry.result || "SUCCESS",
    details: redactSensitive(entry.details || {}),
    requestId: entry.requestId || null,
  };

  // 1. Structured JSON line output to console
  console.log(`[AUDIT] ${JSON.stringify(record)}`);

  // 2. Durable persistence to Supabase portal_audit_events table
  if (actorId && SUPABASE_URL && SUPABASE_KEY && actorId !== "system" && actorId !== "agent") {
    persistAuditEvent(record).catch(err => {
      console.warn("[audit persistence error]", err.message);
    });
  }
}

async function persistAuditEvent(record) {
  try {
    const payload = {
      actor_id: record.actorId,
      resource: record.action,
      entity_id: record.target || record.actorId,
      before_value: record.requestId ? JSON.stringify({ requestId: record.requestId, role: record.role }) : null,
      after_value: JSON.stringify({
        result: record.result,
        ...record.details
      })
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/portal_audit_events`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000)
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn(`[audit] DB write returned ${res.status}: ${errText.slice(0, 100)}`);
    }
  } catch (e) {
    // Audit failure must not crash in-flight operations, but is warned
    console.warn("[audit] Database persistence failed:", e.message);
  }
}

/**
 * Redact sensitive fields from audit details to prevent
 * leaking credentials, full Aadhaar numbers, etc. into logs and audit tables.
 */
function redactSensitive(details) {
  if (!details || typeof details !== "object") return {};
  const redacted = { ...details };

  // Mask Aadhaar numbers (keep last 4 digits)
  if (redacted.aadhaar && typeof redacted.aadhaar === "string") {
    const digits = redacted.aadhaar.replace(/\D/g, "");
    if (digits.length >= 8) {
      redacted.aadhaar = "XXXX XXXX " + digits.slice(-4);
    }
  }

  // Mask PAN (keep first 2 and last 1 character)
  if (redacted.pan && typeof redacted.pan === "string" && redacted.pan.length >= 5) {
    redacted.pan = redacted.pan.slice(0, 2) + "XXXXXX" + redacted.pan.slice(-1);
  }

  // Remove any API keys, secrets, tokens, or passwords
  for (const key of Object.keys(redacted)) {
    if (/key|token|secret|password|credential|cookie|auth_header/i.test(key)) {
      redacted[key] = "[REDACTED]";
    }
  }

  return redacted;
}

// Pre-defined action types for consistency
const ACTIONS = {
  // Document operations
  DOCUMENT_ACCESS: "DOCUMENT_ACCESS",
  DOCUMENT_OCR: "DOCUMENT_OCR",
  DOCUMENT_SEARCH: "DOCUMENT_SEARCH",
  AADHAAR_ACCESS: "AADHAAR_ACCESS",

  // Client operations
  CLIENT_CREATED: "CLIENT_CREATED",
  CLIENT_UPDATED: "CLIENT_UPDATED",
  CLIENT_DELETED: "CLIENT_DELETED",
  CLIENT_SEARCH: "CLIENT_SEARCH",
  CLIENT_VIEW: "CLIENT_VIEW",

  // Invoices & Health
  INVOICE_RESENT: "INVOICE_RESENT",
  INVOICE_GENERATED: "INVOICE_GENERATED",
  SYSTEM_HEALTH_CHECK: "SYSTEM_HEALTH_CHECK",

  // Communication
  EMAIL_SENT: "EMAIL_SENT",
  WHATSAPP_SENT: "WHATSAPP_SENT",
  MESSAGE_SENT: "MESSAGE_SENT",

  // Task operations
  TASK_CREATED: "TASK_CREATED",
  TASK_UPDATED: "TASK_UPDATED",

  // Security enforcement
  ACTION_DENIED: "ACTION_DENIED",
  CONFIRMATION_ISSUED: "CONFIRMATION_ISSUED",
  CONFIRMATION_CONSUMED: "CONFIRMATION_CONSUMED"
};

module.exports = { log, ACTIONS, redactSensitive };
