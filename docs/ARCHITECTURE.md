# vFINFIT Authoritative System Architecture

**Document Version:** 1.0.0  
**Status:** Authoritative Architecture Reference  
**Updated:** October 18, 2026  

---

## 1. System Topology Overview

```
                          [ Client Browser / SPA ]
                         (dashboard.html / index.html)
                                     │
                 ┌───────────────────┴───────────────────┐
                 │ HTTPS (Cookies / Bearer Auth)         │
                 ▼                                       ▼
       [ /api/* Gateway ]                      [ /api/v1/* Fastify Backend ]
     (ai-agent Express API)                    (Fastify + Prisma Engine)
                 │                                       │
                 ├───────────────────┬───────────────────┤
                 │                   │                   │
                 ▼                   ▼                   ▼
    [ Supabase Auth & Storage ]  [ PostgreSQL DB ]  [ Durable Outbox ]
        (Identity / S3 Buckets)   (Prisma Schema)    (portal_email_outbox)
                 │                                       │
                 ▼                                       ▼
     [ External Notifications ]               [ Payment Gateways ]
      (Resend / Meta WhatsApp)                 (PayU / Cashfree)
```

---

## 2. Component Boundaries & Ownership

### 2.1 Frontend Single Page Applications
- **Files:** `index.html`, `dashboard.html`, `portal.html`, `invoice-generator.html`
- **Client Logic:** `js/auth-core.js`, `js/api.js`, `js/app.js`
- **Trust Model:** Zero trust. Frontend is strictly a presentation and input interface.
- **Rules:**
  - No client-side role authorization.
  - No client-side price or tax calculations for financial transactions.
  - No fallback to fictional mock data in hosted environments.
  - All sensitive actions require verified server-side session.

### 2.2 Backend Architecture & Consolidation
The system historically evolved with two backend frameworks:
1. **ai-agent Express Server (`ai-agent/server` routed via `/api/*`):**
   - Handles cookie-based web session lifecycle (`/api/auth/*`).
   - Direct PostgREST query layer (`db.js`) for company metrics, assistant, and document OCR.
   - Authoritative notification dispatcher (`api/notification-jobs.js`) pulling from Supabase `portal_email_outbox`.
   - Authoritative billing PDF rendering (`billing-pdf.js`).
2. **Fastify + Prisma Backend (`backend/src` routed via `/api/v1/*`):**
   - Authoritative business domain logic: Customer profiles, Service Requests, Documents, Deliverables, Pricing, Offers, Commissions, Wallet.
   - Authoritative Payment Processing: PayU integration with row-level locking (`SELECT ... FOR UPDATE`), transaction rollback, and manual refunds.

**Consolidation Principle (Phase 2 & Phase 5):**
- Fastify + Prisma is the authoritative domain and database CRUD owner.
- Both backends must honor the unified authentication session (HttpOnly cookies + validated Bearer JWTs).
- All status transitions, invoices, payments, and receipts write directly to persistent database tables.

---

## 3. Authoritative Database Layer
- **Host:** Supabase Managed PostgreSQL 15+
- **Access Paths:**
  1. **Prisma ORM (`backend/src`):** Type-safe query engine using `@prisma/adapter-pg` with connection pooling via `DATABASE_URL`.
  2. **Direct Connection:** `DIRECT_URL` for running non-pooled schema migrations.
  3. **Row-Level Invariants:**
     - Unique invoice numbers.
     - Unique payment transaction identifiers (`gatewayOrderId`, `gatewayPaymentId`).
     - Atomic service request status transitions.
     - Enforced foreign keys between `user`, `customer`, `kiosk`, `service_request`, `payment`, and `audit_log`.

---

## 4. Authentication & Authorization Architecture
- **Provider:** Supabase Auth (GoTrue).
- **Session Types:**
  - **Browser Sessions:** Strict HttpOnly, Secure, SameSite=Lax/Strict session cookies (`vfinfit_session`, `vfinfit_refresh`).
  - **API / Mobile Sessions:** Cryptographically validated JWT Bearer tokens issued by Supabase Auth.
- **Roles:**
  - `CUSTOMER`: Limited strictly to own customer profile, own requests, own invoices, own payments, own delivery vault.
  - `AGENT` (Kiosk): Scoped strictly to assigned kiosk, kiosk-submitted requests, and kiosk commissions.
  - `EMPLOYEE`: Scoped to assigned review tasks.
  - `ADMIN`: Full administrative privileges, mandatory MFA enforced, complete audit logging on all actions and impersonation.

---

## 5. Transactional Payment Engine
- **Gateway:** PayU Hosted Checkout / Bolt.
- **Security Principles:**
  - Amounts and tax breakdown calculated strictly server-side from `servicePricing` and `tax` tables.
  - SHA512 hash generated server-side using secret salt (`PAYU_SALT`).
  - Return callbacks (`surl`, `furl`) verify reverse SHA512 hash before processing.
  - Payment finalization executes within an ACID database transaction with row-level locks to prevent double-finalization.
  - Webhooks verified cryptographically; unverified webhooks rejected immediately.

---

## 6. Durable Notification & Outbox Pipeline
- **Outbox Store:** Database-backed table `portal_email_outbox`.
- **Worker:** `api/notification-jobs.js` invoked via Vercel Cron or authenticated manual trigger.
- **Delivery Providers:**
  - Email: Resend REST API with `Idempotency-Key` headers.
  - WhatsApp: Meta Cloud API / MSG91 fallback.
- **Safety Guarantees:**
  - Atomic job claiming (`portal_claim_emails` RPC).
  - Exponential backoff with jitter on network failure.
  - No fake success: A job is marked `accepted` only when the provider returns a confirmed message ID.
