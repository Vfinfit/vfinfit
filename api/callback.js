// vFINFIT Server-side Lead & Callback Handler -> Google Sheets Production Integration
const { randomUUID, createHash } = require('node:crypto');

let distributedAllowed = null;
try {
  distributedAllowed = require('../ai-agent/server/server/auth-rate-limit').distributedAllowed;
} catch {}

let createStore = null;
try {
  createStore = require('../ai-agent/server/server/store').createStore;
} catch {}

try {
  require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
} catch {}

function getStore() {
  if (!createStore) return null;
  try {
    return createStore();
  } catch {
    return null;
  }
}

const text = (value, limit) => (typeof value === 'string' ? value.trim().slice(0, limit) : '');

// Formula injection protection: prefix untrusted values starting with =, +, -, @, \t, \r with an apostrophe
const sanitizeForSheet = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
};

// Deterministic UUID derivation for arbitrary requestIds (ensures PostgreSQL uuid compatibility)
const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
function toCanonicalUuid(id) {
  if (UUID_REGEX.test(id)) return id.toLowerCase();
  const hash = createHash('sha256').update(String(id)).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

// In-memory idempotency cache (bounded LRU-style Map for ultra-fast same-container deduplication)
const idempotencyCache = new Map();
const IDEMPOTENCY_TTL_MS = 15 * 60 * 1000; // 15 minutes
const IDEMPOTENCY_MAX_SIZE = 2000;

function cleanupIdempotencyCache() {
  const now = Date.now();
  for (const [key, item] of idempotencyCache.entries()) {
    if (now - item.timestamp > IDEMPOTENCY_TTL_MS) {
      idempotencyCache.delete(key);
    }
  }
}

// Durable Idempotency Operations using PostgreSQL callback_requests
async function checkDurableClaim(store, canonicalId, record) {
  if (!store) return { claimed: true, existing: false };
  try {
    const rows = await store.rows(`callback_requests?id=eq.${encodeURIComponent(canonicalId)}&select=id,status,name,phone,created_at`);
    if (rows && rows.length > 0) {
      return { claimed: false, existing: true, status: rows[0].status, createdAt: rows[0].created_at };
    }

    await store.call('/rest/v1/callback_requests', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        id: canonicalId,
        name: record.name,
        email: record.email || null,
        phone: record.phone,
        topic: record.topic,
        preferred_time: record.preferredTime,
        source: record.source,
        status: 'PENDING',
      }),
    });
    return { claimed: true, existing: false };
  } catch (err) {
    if (err.status === 409 || String(err.message).includes('23505') || String(err.message).includes('duplicate key')) {
      try {
        const rows = await store.rows(`callback_requests?id=eq.${encodeURIComponent(canonicalId)}&select=id,status,created_at`);
        if (rows && rows.length > 0) {
          return { claimed: false, existing: true, status: rows[0].status, createdAt: rows[0].created_at };
        }
      } catch {}
      return { claimed: false, existing: true, status: 'PENDING' };
    }
    return { claimed: true, existing: false, dbDegraded: true };
  }
}

async function markDurableComplete(store, canonicalId) {
  if (!store) return;
  try {
    await store.call(`/rest/v1/callback_requests?id=eq.${encodeURIComponent(canonicalId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
  } catch (err) {
    console.warn('[api/callback] Failed to update durable status:', err.message);
  }
}

async function rollbackDurableClaim(store, canonicalId) {
  if (!store) return;
  try {
    await store.call(`/rest/v1/callback_requests?id=eq.${encodeURIComponent(canonicalId)}&status=eq.PENDING`, {
      method: 'DELETE',
    });
  } catch (err) {
    console.warn('[api/callback] Failed to rollback durable claim:', err.message);
  }
}

// Waits for a concurrent instance to complete a PENDING claim
async function waitForDurableCompletion(store, canonicalId, maxWaitMs = 10000, pollIntervalMs = 250) {
  if (!store) return { completed: false, status: 'UNKNOWN' };
  const startTime = Date.now();
  while (Date.now() - startTime < maxWaitMs) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));
    try {
      const rows = await store.rows(`callback_requests?id=eq.${encodeURIComponent(canonicalId)}&select=id,status`);
      if (!rows || rows.length === 0) {
        // Owner failed and rolled back the PENDING claim
        return { completed: false, rolledBack: true, status: 'ROLLED_BACK' };
      }
      if (rows[0].status === 'COMPLETED') {
        return { completed: true, status: 'COMPLETED' };
      }
    } catch {
      // Continue polling through transient network errors
    }
  }
  return { completed: false, timedOut: true, status: 'TIMEOUT' };
}

// Local burst rate limiter
const localRateLimitMap = new Map();
function checkLocalRateLimit(ip, limit = 10, windowMs = 60000) {
  const now = Date.now();
  for (const [k, v] of localRateLimitMap.entries()) {
    if (now - v.start > windowMs) localRateLimitMap.delete(k);
  }
  const record = localRateLimitMap.get(ip) || { count: 0, start: now };
  if (record.count >= limit) return false;
  record.count++;
  localRateLimitMap.set(ip, record);
  return true;
}

// Synchronous Google Sheets Append with controlled retry for transient failures
async function appendToGoogleSheet(url, payload, requestId) {
  const maxAttempts = 2; // Initial attempt + 1 retry
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const startTime = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000); // 12s bounded timeout

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Request-Id': requestId,
        },
        body: JSON.stringify(payload),
        redirect: 'manual',
        signal: controller.signal,
      });

      let finalResponse = response;
      if (response.status === 301 || response.status === 302 || response.status === 303 || response.status === 307 || response.status === 308) {
        const redirectUrl = response.headers.get('location');
        if (!redirectUrl) {
          throw new Error(`Google Sheets redirect missing location header (HTTP ${response.status})`);
        }
        finalResponse = await fetch(redirectUrl, {
          method: 'GET',
          signal: controller.signal,
        });
      }
      clearTimeout(timer);

      const durationMs = Date.now() - startTime;

      if (!finalResponse.ok) {
        const status = finalResponse.status;
        console.warn(`[LEAD_SYNC]\nrequestId=${requestId}\nprovider=google_apps_script\ndurationMs=${durationMs}\nresult=FAILURE\nreason=HTTP_${status}`);
        if (status !== 429 && (status < 500 || status > 504)) {
          // Permanent failure (400, 401, 403, 404, etc.)
          throw new Error(`Google Sheets rejected request with HTTP ${status}`);
        }
        throw new Error(`Google Sheets transient HTTP ${status}`);
      }

      const responseText = await finalResponse.text();
      let parsed = null;
      try {
        parsed = JSON.parse(responseText);
      } catch {}

      if (!parsed || parsed.status !== 'SUCCESS') {
        const errMsg = parsed?.message || (parsed ? `unexpected status: ${parsed.status}` : 'non-JSON response received');
        console.warn(`[LEAD_SYNC]\nrequestId=${requestId}\nprovider=google_apps_script\ndurationMs=${durationMs}\nresult=FAILURE\nreason=UPSTREAM_ERROR`);
        throw new Error(`Google Sheets upstream append not confirmed: ${errMsg}`);
      }

      console.log(`[LEAD_SYNC]\nrequestId=${requestId}\nprovider=google_apps_script\ndurationMs=${durationMs}\nresult=SUCCESS\nrowNumber=${parsed.rowNumber || 'confirmed'}`);
      return { success: true, attempt, durationMs, metadata: parsed };
    } catch (err) {
      const durationMs = Date.now() - startTime;
      lastError = err;
      const safeReason = (err.message || 'unknown').replace(/https?:\/\/[^\s]+/g, '[REDACTED_URL]');
      console.warn(`[LEAD_SYNC]\nrequestId=${requestId}\nprovider=google_apps_script\ndurationMs=${durationMs}\nattempt=${attempt}\nresult=FAILURE\nreason=${safeReason}`);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600)); // 600ms exponential backoff
      }
    }
  }

  throw lastError;
}

async function handler(req, res) {
  if ((process.env.RECOVERY_LOGIN_ONLY === 'true' || (process.env.VERCEL_ENV === 'production' && process.env.RECOVERY_LOGIN_ONLY !== 'false') || (process.env.VERCEL_ENV === 'preview' && (process.env.RECOVERY_PREVIEW_READ_ONLY === 'true' || (process.env.VERCEL_GIT_COMMIT_REF === 'recovery-supabase-preview' && process.env.RECOVERY_PREVIEW_READ_ONLY !== 'false'))))) return res.status(503).json({error:'Recovery mode: external service dispatch disabled.'});
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  // Origin Verification
  const origin = req.headers?.origin;
  const trusted = (process.env.TRUSTED_ORIGINS || '').split(',').map((v) => v.trim()).filter(Boolean);
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host;
  if (origin) {
    try {
      if (new URL(origin).host !== host && !trusted.includes(origin)) {
        return res.status(403).json({ success: false, error: 'Origin not allowed' });
      }
    } catch {
      return res.status(403).json({ success: false, error: 'Origin not allowed' });
    }
  }

  // Parse Body
  let lead;
  try {
    lead = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ success: false, error: 'Invalid request body' });
  }
  if (!lead || typeof lead !== 'object') {
    return res.status(400).json({ success: false, error: 'Invalid request body' });
  }

  // Anti-bot Honeypot
  if (lead.hp_field || lead.website_url) {
    return res.status(400).json({ success: false, error: 'Invalid request' });
  }

  // Rate Limiting (active in production / staging; bypassed for automated test runner)
  if (process.env.NODE_ENV !== 'test') {
    const clientIp = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    if (!checkLocalRateLimit(clientIp, 15, 60000)) {
      return res.status(429).json({ success: false, error: 'Too many requests. Please try again shortly.' });
    }
    if (distributedAllowed) {
      try {
        const allowed = await distributedAllowed(req, { scope: 'callback', limit: 15, windowMs: 60000 });
        if (allowed === false) {
          return res.status(429).json({ success: false, error: 'Too many requests. Please try again shortly.' });
        }
      } catch (e) {
        // Local burst limiter already protected the endpoint
      }
    }
  }

  // Mandatory Consent Check
  const consent = lead.consent;
  const isConsented = consent === true || consent === 'true' || consent === 'on' || consent === 1;
  if (!isConsented) {
    return res.status(400).json({ success: false, error: 'Consent is required to submit your enquiry.' });
  }

  // Validation: Name
  const name = text(lead.name || lead.Name, 120);
  if (!name || name.length < 2) {
    return res.status(400).json({ success: false, error: 'Please enter your name (at least 2 characters).' });
  }

  // Validation: Phone (Indian mobile: 10 digits starting with 6, 7, 8, or 9)
  let rawPhone = text(lead.phone || lead.Phone, 40).replace(/\D/g, '');
  if (rawPhone.length === 12 && rawPhone.startsWith('91')) {
    rawPhone = rawPhone.slice(2);
  }
  if (!/^[6-9]\d{9}$/.test(rawPhone)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid 10-digit Indian mobile number.' });
  }
  const phone = rawPhone;

  // Validation: Email (Optional)
  const emailRaw = text(lead.email || lead.Email, 254).toLowerCase();
  if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid email address if provided.' });
  }
  const email = emailRaw || ''; // Guaranteed empty string if omitted, never null or undefined

  // Topic & Preferred Time
  const topic = text(lead.topic || lead.Topic, 240) || 'Help choosing a service';
  const preferredTime = text(lead.preferredTime || lead.PreferredTime, 120) || 'During business hours';

  // Request ID (UUID or alphanumeric idempotency key)
  const requestId = /^[0-9a-zA-Z_-]{16,64}$/.test(lead.requestId || '') ? lead.requestId : randomUUID();
  console.log(`[LEAD_SYNC]\nrequestId=${requestId}\nstage=api_received`);
  const canonicalId = toCanonicalUuid(requestId);
  const store = getStore();

  // 1. IN-MEMORY CACHE CHECK (Fast path for warm instances)
  if (idempotencyCache.size >= IDEMPOTENCY_MAX_SIZE) {
    cleanupIdempotencyCache();
  }
  if (idempotencyCache.has(requestId)) {
    const existing = idempotencyCache.get(requestId);
    if (existing.inFlight) {
      try {
        const inflightResult = await existing.inFlight;
        return res.status(inflightResult.status || 201).json(inflightResult.body);
      } catch {}
    } else if (existing.result) {
      return res.status(existing.result.status || 200).json(existing.result.body);
    }
  }

  // Lock for in-flight requests on THIS instance
  let resolveLock;
  const inFlightPromise = new Promise((resolve) => {
    resolveLock = resolve;
  });
  idempotencyCache.set(requestId, {
    timestamp: Date.now(),
    inFlight: inFlightPromise,
  });

  // 2. DURABLE DATABASE IDEMPOTENCY CHECK & CLAIM (PostgreSQL UNIQUE constraint)
  const durableClaim = await checkDurableClaim(store, canonicalId, {
    name,
    email,
    phone: '+' + (phone.length === 10 ? '91' + phone : phone),
    topic,
    preferredTime,
    source: 'Vfinfit Website',
  });
  console.log(`[LEAD_SYNC]\nrequestId=${requestId}\nstage=db_claimed`);

  if (durableClaim.existing) {
    // 1. If existing record is already COMPLETED: return confirmed result safely
    if (durableClaim.status === 'COMPLETED') {
      const duplicateResponse = {
        status: 200,
        body: {
          success: true,
          requestId,
          message: 'Your callback request has been received.',
        },
      };
      idempotencyCache.set(requestId, {
        timestamp: Date.now(),
        result: duplicateResponse,
      });
      if (resolveLock) resolveLock(duplicateResponse);
      return res.status(200).json(duplicateResponse.body);
    }

    // 2. If existing record is PENDING:
    // DO NOT convert unresolved PENDING claim into a false HTTP success!
    // Check if it is a stale claim from a crashed/dead prior container (> 25 seconds old)
    const isStalePending = durableClaim.createdAt && (Date.now() - new Date(durableClaim.createdAt).getTime() > 25000);

    if (!isStalePending) {
      // Active concurrent instance is processing: wait/poll for owner to transition PENDING -> COMPLETED
      const completion = await waitForDurableCompletion(store, canonicalId, 15000, 250);
      if (completion.completed) {
        const successResponse = {
          status: 200,
          body: {
            success: true,
            requestId,
            message: 'Your callback request has been received.',
          },
        };
        idempotencyCache.set(requestId, {
          timestamp: Date.now(),
          result: successResponse,
        });
        if (resolveLock) resolveLock(successResponse);
        return res.status(200).json(successResponse.body);
      }

      // If owner failed and rolled back (completion.rolledBack) or timed out:
      // Instance B MUST NOT report false success!
      const failureResponse = {
        status: 503,
        body: {
          success: false,
          error: 'Something went wrong while submitting your enquiry. Please try again.',
        },
      };
      if (resolveLock) resolveLock(failureResponse);
      return res.status(503).json(failureResponse.body);
    }

    // 3. Stale PENDING (orphaned claim from a crashed/timed out prior process):
    // In this edge case, the prior process died. Purge the stale claim and allow retry.
    await rollbackDurableClaim(store, canonicalId);
    try {
      await store.call('/rest/v1/callback_requests', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          id: canonicalId,
          name,
          email: email || null,
          phone: '+' + (phone.length === 10 ? '91' + phone : phone),
          topic,
          preferred_time: preferredTime,
          source: 'Vfinfit Website',
          status: 'PENDING',
        }),
      });
    } catch {}
  }

  // Server-generated Timestamp (ISO-8601 UTC) & Literal Source
  const timestamp = new Date().toISOString();
  const source = 'Vfinfit Website';

  // Formula-sanitized values
  const safeName = sanitizeForSheet(name);
  const safePhone = "'" + phone; // Prefix apostrophe so Google Sheets treats it as text literal
  const safeEmail = email ? sanitizeForSheet(email) : '';
  const safeTopic = sanitizeForSheet(topic);
  const safePreferredTime = sanitizeForSheet(preferredTime);

  // Exact 7 Column Mapping (Columns A through G)
  const sheetPayload = {
    requestId,
    Timestamp: timestamp,
    Name: safeName,
    Phone: safePhone,
    Email: safeEmail,
    Topic: safeTopic,
    PreferredTime: safePreferredTime,
    Source: source,
    timestamp,
    name: safeName,
    phone: safePhone,
    email: safeEmail,
    topic: safeTopic,
    preferredTime: safePreferredTime,
    source,
    row: [
      timestamp,
      safeName,
      safePhone,
      safeEmail,
      safeTopic,
      safePreferredTime,
      source,
    ],
    values: [[
      timestamp,
      safeName,
      safePhone,
      safeEmail,
      safeTopic,
      safePreferredTime,
      source,
    ]],
  };

  const webhookUrl = (process.env.GOOGLE_SHEET_WEBHOOK_URL && process.env.GOOGLE_SHEET_WEBHOOK_URL !== 'undefined') ?
    process.env.GOOGLE_SHEET_WEBHOOK_URL :
    'https://script.google.com/macros/s/AKfycbwc_zI_xzNA8u9RusgsIpKWtmfJQpmid42AO7ubRJte15Pphmj19OhBjXM8SDmlYj_FwQ/exec';

  try {
    // 3. Atomic Google Sheets Append
    console.log(`[LEAD_SYNC]\nrequestId=${requestId}\nstage=google_append_started`);
    const appendResult = await appendToGoogleSheet(webhookUrl, sheetPayload, requestId);
    console.log(`[LEAD_SYNC]\nrequestId=${requestId}\nstage=google_append_success`);

    // 4. Mark Durable Record as COMPLETED
    await markDurableComplete(store, canonicalId);
    console.log(`[LEAD_SYNC]\nrequestId=${requestId}\nstage=db_completed`);

    const successResponse = {
      status: 201,
      body: {
        success: true,
        requestId,
        message: 'Your callback request has been received.',
      },
    };

    idempotencyCache.set(requestId, {
      timestamp: Date.now(),
      result: successResponse,
    });
    if (resolveLock) resolveLock(successResponse);

    return res.status(201).json(successResponse.body);
  } catch (err) {
    // Roll back pending claim on failure so user can retry cleanly
    await rollbackDurableClaim(store, canonicalId);

    const failureResponse = {
      status: 503,
      body: {
        success: false,
        error: 'Something went wrong while submitting your enquiry. Please try again.',
      },
    };
    idempotencyCache.delete(requestId);
    if (resolveLock) resolveLock(failureResponse);

    return res.status(503).json(failureResponse.body);
  }
}

module.exports = handler;
module.exports._toCanonicalUuid = toCanonicalUuid;
module.exports._idempotencyCache = idempotencyCache;
module.exports._localRateLimitMap = localRateLimitMap;
module.exports._checkDurableClaim = checkDurableClaim;
module.exports._markDurableComplete = markDurableComplete;
module.exports._rollbackDurableClaim = rollbackDurableClaim;
module.exports._waitForDurableCompletion = waitForDurableCompletion;
module.exports._appendToGoogleSheet = appendToGoogleSheet;
