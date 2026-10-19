# vFINFIT Production Verification & Test Plan

**Document Version:** 1.0.0  
**Scope:** Automated & Failure-Injection Verification Matrix  

---

## 1. Test Levels & Objectives

| Level | Suite / Tool | Objective |
|---|---|---|
| **Unit Tests** | `node scripts/run-unit-tests.cjs` & Vitest | State machine validation, fee & tax calculations, idempotency helpers, token parsers. |
| **Integration Tests** | Vitest (`backend/src`) | Database transactions, atomicity, outbox claiming, PayU signature verification. |
| **Security & IDOR Tests** | Vitest & HTTP tests | Role isolation (Customer -> Admin, Kiosk A -> Kiosk B, Customer A -> Customer B data). |
| **Concurrency Tests** | Custom Vitest scripts | Duplicate payment callbacks, simultaneous invoice generation, race condition stubs. |
| **Failure-Injection Tests** | Mock / network disruption | Email provider 500, gateway timeout, unverified webhook rejection, server restart during queued job. |
| **Golden E2E Workflow** | Playwright (`playwright.config.cjs`) | Full lifecycle: Register -> Login -> Request -> Admin Review -> Invoice -> Payment -> Receipt -> Portal. |

---

## 2. Core Test Scenarios

### 2.1 Security & Authentication
- [ ] Login brute-force: Verify rate-limit triggers 429 after 5 failed attempts.
- [ ] Privilege Escalation: Verify client cannot set `role: ADMIN` in signup metadata.
- [ ] Admin MFA: Verify admin cannot access `/api/admin/*` without completing TOTP verification.
- [ ] IDOR: Verify customer X cannot read service request, invoice, or receipt belonging to customer Y.
- [ ] Secret Sanitization: Verify client JS bundles do not contain service-role keys or payment secrets.

### 2.2 Payment & Webhook Resilience
- [ ] PayU Callback: Verify valid reverse SHA512 finalizes payment.
- [ ] Replayed Callback: Verify second callback with same `txnid` returns idempotent success without duplicate receipts.
- [ ] Tampered Webhook: Verify modified amount or invalid hash returns 401/400 and is not processed.
- [ ] Missing PayU Salt: Verify system fails closed and does not generate corrupt hash.

### 2.3 Durable Notification & Zero Fake Success
- [ ] Real Email Dispatch: Verify real HTTP call to Resend with API key.
- [ ] Outbox Persistence: Verify pending jobs survive server restart (PostgreSQL `portal_email_outbox`).
- [ ] Elimination of Phantom IDs: Verify `msg_prov_` mock generator is completely removed.
- [ ] Backoff on Failure: Verify failed sends increment attempts and push `available_at` forward.
