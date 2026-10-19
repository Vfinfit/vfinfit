# vFINFIT Production Threat Model

**Document Version:** 1.0.0  
**Methodology:** STRIDE / Zero Trust  
**Scope:** Full Platform (Frontend, Express Gateway, Fastify Backend, Database, Third-Party Providers)  

---

## 1. Protected Assets & Value Classification

| Asset | Sensitivity | Impact of Compromise |
|---|---|---|
| **Supabase Service Role Key** | CRITICAL | Complete administrative control over PostgreSQL database, storage buckets, and auth users. |
| **Payment Gateway Secrets (PayU / Cashfree)** | CRITICAL | Unauthorized transaction refunds, fraudulent chargebacks, spoofed payment verifications. |
| **Resend / Meta WhatsApp API Tokens** | HIGH | Phishing emails, spam broadcasts from corporate domain, reputational and carrier bans. |
| **Customer Financial Records & Tax Documents** | HIGH (PII) | PAN, Aadhaar, ITR documents, bank statements leaked; regulatory non-compliance. |
| **Admin Accounts & Sessions** | HIGH | Unauthorized service approvals, unauthorized refunds, client data manipulation. |
| **Agent / Kiosk Wallets & Commissions** | MEDIUM-HIGH | Fraudulent commission accrual, unauthorized withdrawal requests. |

---

## 2. Trust Boundaries & Attack Surfaces

```
[ UNTRUSTED INTERNET / BROWSERS ]
─────────────── Boundary 1: Public Internet / TLS Termination ───────────────
[ Vercel Edge / Serverless Functions ]
  - public endpoints: /api/auth/login, /api/auth/register, /api/callback
  - webhooks: /api/v1/payments/payu/webhook, /api/v1/auth/webhook, /api/whatsapp/webhook
─────────────── Boundary 2: Authenticated Application Layer ───────────────
[ Fastify / Express Handlers ]
  - requireAuth(), requireRole("ADMIN"|"CUSTOMER"|"AGENT"|"EMPLOYEE")
─────────────── Boundary 3: Data & Identity Layer ───────────────
[ PostgreSQL DB / Supabase GoTrue Auth / S3 Storage / Third-Party APIs ]
```

---

## 3. Threat Actors & Threat Scenarios

### 3.1 External Unauthenticated Attacker
- **Threat:** Credential stuffing, brute force against `/api/auth/login`.
  - *Mitigation:* Distributed rate limiting, IP + email throttling, generic error messages.
- **Threat:** Webhook spoofing (forging PayU payment callbacks or Supabase auth webhooks).
  - *Mitigation:* Mandatory SHA512 reverse hash verification for PayU; mandatory `x-webhook-secret` verification for auth webhooks; fail closed if secrets are missing.
- **Threat:** Public email trigger abuse (`POST /api/v1/email/trigger`).
  - *Mitigation:* Require strict role-based authorization (`ADMIN` role only).

### 3.2 Malicious / Compromised Client (Tenant Isolation / IDOR)
- **Threat:** Manipulating `customerId`, `invoiceId`, or `requestId` in API requests to view or alter another client's documents or financial invoices.
  - *Mitigation:* Object-level authorization (BOLA/IDOR prevention). The user ID is extracted strictly from the verified session, not from request parameters.
- **Threat:** Tampering with payment amounts or tax values sent to checkout.
  - *Mitigation:* Amounts, taxes, and discounts are computed strictly server-side from immutable database pricing rules.

### 3.3 Malicious / Compromised Kiosk Agent
- **Threat:** Querying data belonging to another kiosk or claiming unauthorized commissions.
  - *Mitigation:* Strict kiosk ownership validation (`resolveAgentKiosk` + `assertOwnership`). Agents can only access leads and service requests attributed to their own kiosk.

### 3.4 Rogue Admin / Impersonation Abuse
- **Threat:** Untracked viewing or tampering with client records during impersonation.
  - *Mitigation:* Mandatory Multi-Factor Authentication (TOTP) for Admin accounts. Immutable audit logging of all impersonation sessions (`ADMIN_IMPERSONATION_STARTED`, `ADMIN_IMPERSONATION_ENDED`).

---

## 4. Specific STRIDE Risk Analysis

| Threat Category | Target Component | Threat Scenario | Implemented Zero-Trust Defense |
|---|---|---|---|
| **Spoofing** | Payment Webhooks | Attacker sends fake POST to `/api/v1/payments/payu/webhook` with `status: success` | Verify SHA512 signature using private `PAYU_SALT`. Reject and log unverified requests. |
| **Tampering** | Invoices & Orders | Attacker submits client payload with modified `amount: 1.00` | Ignore client amounts. Recalculate totals directly from server DB pricing records. |
| **Repudiation** | Admin Actions | Admin denies rejecting a service request or issuing a manual refund | Append-only `audit_log` records actor ID, timestamp, before/after states, and client IP. |
| **Information Disclosure** | Error Messages / JS Bundles | Leaking database schema, stack traces, or mock PII in production code | Generic client error responses with `requestId`. Elimination of mock databases with real PII in client bundles. |
| **Denial of Service** | In-memory Outbox | Worker restart destroys pending notifications or floods provider | Persistent database outbox (`portal_email_outbox`) with exponential backoff and worker claiming locks. |
| **Elevation of Privilege** | User Registration | User registers with `raw_user_meta_data: { role: "ADMIN" }` | Hardcoded `role = "CUSTOMER"` during signup. Privilege changes restricted to Admin API with audit log. |
