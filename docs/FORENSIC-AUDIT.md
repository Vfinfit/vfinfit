# vFINFIT Full Repository Forensic Audit Report

**Date of Audit:** October 19, 2026  
**Auditor Mode:** Adversarial Zero-Trust & Forensic Inspection  
**Platform Scope:** Frontend (`website/`, `dashboard/`, `js/`), Backend (`backend/src/`), AI Agent (`ai-agent/server/`), Database (`prisma/`, Supabase migrations), APIs, and Deployments.  
**Payment Engine Policy:** **CASHFREE PAYMENTS ONLY** (PayU Deprecation & Eradication)

---

## 1. Forensic Assessment Matrix

| Area | Current Implementation | Risk Level | Required Action |
| :--- | :--- | :---: | :--- |
| **Authentication** | Hybrid session resolution via `ai-agent/server/server/web-auth.js` and Supabase Auth JWT. HttpOnly cookies for sessions, verified customer mapping in database. | **MEDIUM** | Enforce strict cookie-only authentication across all endpoints; maintain defense-in-depth burst rate limiter on `/api/auth/login`; enforce Admin MFA (`ENFORCE_ADMIN_MFA=true`). |
| **Authorization / RBAC** | Role enforcement (`CUSTOMER`, `AGENT`, `EMPLOYEE`, `ADMIN`) via `requireRole` in backend and database RPC security. Remediated `listPayments` AGENT IDOR in `payment.service.ts`. | **LOW** | Verify all object lookups (invoices, requests, deliverables, payments) check customer ownership and kiosk scoping. Disallow any frontend role self-assignment. |
| **Database** | PostgreSQL hosted on Supabase with Prisma ORM in `backend/src` and raw SQL RPCs for financial actions (`portal_issue_invoice`, `portal_reconcile_cashfree_payment`). | **MEDIUM** | Verify database unique constraints on payment gateway IDs; ensure `SELECT ... FOR UPDATE` row locks are active on payment rows during finalization. |
| **Payments** | Previously split between Cashfree (`ai-agent/server/server/cashfree.js`) and PayU (`backend/src/.../payment.service.ts`). | **HIGH** | **Eradicate all active PayU routes, hashes, and callbacks.** Consolidate 100% of payment flows on Cashfree server-authoritative checkout and verified webhooks. |
| **Cashfree** | Implemented in `ai-agent/server/server/cashfree.js` and backend migration `20260914120000_cashfree_invoice_checkout`. HMAC-SHA256 signature verification with timestamp. | **LOW** | Wire Cashfree as the sole payment gateway in `backend/src/src/modules/payments/`. Enforce server-authoritative invoice amount verification; reject raw body tampering. |
| **Email** | Outbox pattern in `backend/src/src/modules/email/email-outbox.service.ts` backed by PostgreSQL table `public.portal_email_outbox`. Real Resend HTTP dispatch with `X-Idempotency-Key`. | **LOW** | Maintain persistent outbox. Guarantee worker crash recovery by reclaiming jobs with expired `available_at`. Ensure no mock IDs are ever returned as success. |
| **Notifications** | Transactional triggers for 6 key events: `ACCOUNT_VERIFIED`, `REQUEST_APPROVED`, `REQUEST_REJECTED`, `INVOICE_ISSUED`, `PAYMENT_RECEIVED`, `RECEIPT_ISSUED`. | **LOW** | Ensure every financial and lifecycle state transition automatically commits an outbox event within the same database transaction. |
| **Realtime** | Supabase Realtime channel listening to `postgres_changes` on `service_request` table. On `SUBSCRIBED`, debounced (150ms) fetch queries authoritative REST API. | **LOW** | Keep realtime strictly as an invalidation notification trigger. Maintain 10-second polling fallback and `visibilitychange` listener for network drop recovery. |
| **Invoices** | Generated via database RPC `portal_issue_invoice` using PostgreSQL sequence `public.billing_number_seq`. Integer minor units (paise). Immutable update trigger. | **LOW** | Retain sequence numbering and immutable database trigger. Ensure invoices cannot be modified after issuance. |
| **Receipts** | Created strictly post-payment reconciliation inside `portal_reconcile_cashfree_payment` or `portal_reconcile_invoice`. Rejects duplicate references. | **LOW** | Enforce database uniqueness on receipt payment reference; guarantee exactly-once receipt issuance even under concurrent webhooks. |
| **Secrets** | Leaked in commit `c3ae8b5` (`frontend/vfinfit.env`). Tracked tree is clean, but leaked keys remain valid on upstream providers (Resend and Supabase). | **CRITICAL** | **Rotate Supabase service role key and Resend API key immediately in provider dashboards.** Purge commit `c3ae8b5` from Git history using `git-filter-repo`. |
| **Backups & DR** | Automated daily backups and WAL-G continuous archiving enabled on Supabase. | **HIGH** | Perform an isolated staging database restore drill. Time the restore to empirically determine RTO and document RPO in `docs/DISASTER-RECOVERY-DRILL.md`. |
| **Deployment** | Vercel frontend / node backend server. | **MEDIUM** | Maintain backwards-compatible database migrations; document full rollback plan in `docs/ROLLBACK.md`. |

---

## 2. Identified Vulnerabilities & Architectural Deficiencies

1. **Active Secret Exposure in Git History (SEC-01):**
   - Git object `cc502ec1785d88d64ab99631d779b1929f5fbb8e` in commit `c3ae8b5` exposed full production keys.
   - Status: **CRITICAL RELEASE BLOCKER**. Upstream rotation in Supabase and Resend dashboards required.
2. **PayU Residue and Dead Paths:**
   - Active routes `/payments/payu/initiate`, `/payments/payu/verify`, `/payments/payu/callback`, and PayU webhook handlers exist in `backend/src/src/modules/payments/payment.service.ts`.
   - Status: **MUST BE REMOVED**. Must replace with unified Cashfree implementation.
3. **Database Unique Constraints on Gateway IDs:**
   - Prisma schema in `backend/src/prisma/schema.prisma` lacks explicit `@unique` on `gatewayOrderId` and `gatewayPaymentId`.
   - Current mitigation: Application row-level lock (`SELECT ... FOR UPDATE`) and database partial index prevent duplicate settlements.
4. **Disaster Recovery Restore Drill:**
   - No automated test or documented empirical restore drill exists.
   - Status: Must document and test disaster recovery procedures with measured RTO/RPO.
