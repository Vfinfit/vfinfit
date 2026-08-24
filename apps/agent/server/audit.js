// ============================================================
// FinFit — Audit Logger
//
// Structured audit logging for sensitive operations. Every action
// that touches identity documents, payments, client records, or
// external communications is recorded here.
//
// Phase 1: structured console output (JSON lines).
// Phase 2 (future): insert into a Supabase `audit_log` table.
// ============================================================

const LOG_LEVEL = process.env.AUDIT_LOG_LEVEL || "INFO";

/**
 * Log a sensitive action.
 *
 * @param {Object} entry
 * @param {string} entry.action     — e.g. "DOCUMENT_ACCESS", "PAYMENT_MODIFIED", "CLIENT_CREATED"
 * @param {string} entry.userId     — ID of the user performing the action (or "system")
 * @param {string} [entry.target]   — target record ID or description
 * @param {string} [entry.result]   — "SUCCESS", "FAILED", "DENIED"
 * @param {Object} [entry.details]  — additional context (redacted before logging)
 * @param {string} [entry.requestId] — correlation ID from the request
 */
function log(entry) {
  const record = {
    timestamp: new Date().toISOString(),
    level: "AUDIT",
    action: entry.action || "UNKNOWN",
    userId: entry.userId || "system",
    target: entry.target || null,
    result: entry.result || "SUCCESS",
    details: redactSensitive(entry.details || {}),
    requestId: entry.requestId || null,
  };

  // Structured JSON line output — easily parseable by log aggregators
  console.log(`[AUDIT] ${JSON.stringify(record)}`);
}

/**
 * Redact sensitive fields from audit details to prevent
 * leaking credentials, full Aadhaar numbers, etc. into logs.
 */
function redactSensitive(details) {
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

  // Remove any API keys or tokens
  for (const key of Object.keys(redacted)) {
    if (/key|token|secret|password|credential/i.test(key)) {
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
  AADHAAR_ACCESS: "AADHAAR_ACCESS",

  // Client operations
  CLIENT_CREATED: "CLIENT_CREATED",
  CLIENT_UPDATED: "CLIENT_UPDATED",
  CLIENT_DELETED: "CLIENT_DELETED",
  CLIENT_SEARCH: "CLIENT_SEARCH",

  // Payment operations
  PAYMENT_MARKED: "PAYMENT_MARKED",
  PAYMENT_MODIFIED: "PAYMENT_MODIFIED",

  // Communication
  EMAIL_SENT: "EMAIL_SENT",
  WHATSAPP_SENT: "WHATSAPP_SENT",
  MESSAGE_SENT: "MESSAGE_SENT",

  // Task operations
  TASK_CREATED: "TASK_CREATED",
  TASK_UPDATED: "TASK_UPDATED",

  // Kiosk operations
  KIOSK_CREATED: "KIOSK_CREATED",
  KIOSK_DEACTIVATED: "KIOSK_DEACTIVATED",

  // Admin operations
  REPORT_GENERATED: "REPORT_GENERATED",
  INVOICE_GENERATED: "INVOICE_GENERATED",
  RECEIPT_GENERATED: "RECEIPT_GENERATED",
};

module.exports = { log, ACTIONS, redactSensitive };
