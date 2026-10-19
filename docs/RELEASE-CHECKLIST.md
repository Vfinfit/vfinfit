# vFINFIT Production Release Gate Checklist

**Document Version:** 1.1.0  
**Status: PRODUCTION RELEASE BLOCKED**  

---

## 1. Zero-Trust Security Gates

- [ ] **No Exposed Secrets: BLOCKED** — Production keys (Supabase Service Role Key, Resend API Key, Cashfree Secret Key, Meta WhatsApp Token) committed in Git commit `c3ae8b5` (`frontend/vfinfit.env`) and present in `extra.env` were verified live and active upstream. Must be rotated and purged before certification.
- [x] **Secure Authentication:** Single authoritative authentication flow with HttpOnly, Secure, SameSite cookies or verified Bearer tokens.
- [x] **Mandatory Admin MFA:** Admin accounts require 2FA TOTP before performing administrative operations (`ENFORCE_ADMIN_MFA=true`).
- [x] **Role & Tenant Isolation:** Server-side RBAC and object-level authorization verified. Remediated AGENT IDOR in `listPayments`.
- [x] **Rate Limiting:** Dual-layer distributed and in-process burst limiting active on `/api/auth/login` (attacks beyond 5 attempts return 429).
- [x] **Secure Webhooks:** PayU and Supabase webhooks require mandatory cryptographic signature/secret verification. Missing secrets fail closed.

---

## 2. Financial & Data Integrity Gates

- [x] **Authoritative Pricing:** All totals calculated server-side. Zero client-provided amounts trusted.
- [x] **Idempotent Payment Processing:** Row-level locking (`SELECT ... FOR UPDATE`) prevents duplicate finalization.
- [x] **Unique Invariants:** Unique constraints on invoices, payments, receipts, and customer stubs.
- [x] **Atomic Transactions:** Multi-step business operations wrapped in ACID database transactions.
- [x] **No Fake Success:** Zero mock message IDs (`msg_prov_`), zero fake sent states. Emails and payments only marked successful upon provider confirmation.

---

## 3. Reliability & Operational Gates

- [x] **Durable Outbox Queue:** Notifications persisted in PostgreSQL `portal_email_outbox`, surviving serverless restarts.
- [x] **Real-time Reconnection:** Client portal refreshes authoritative data on realtime signals; handles network disconnects gracefully.
- [x] **Audit Logging:** Immutable append-only audit records for all admin actions, status changes, and impersonation.
- [x] **Structured Errors:** Consistent JSON error contract with correlation/request IDs; zero leaked stack traces.
- [ ] **Backup & Recovery: NOT VERIFIED** — Database backup restore drill has not been executed against a real database instance; RPO/RTO unmeasured.
- [x] **Automated Testing:** 100% of unit, integration, and security test suites passing (77/77 root, 50/50 backend, 5/5 Playwright E2E).
