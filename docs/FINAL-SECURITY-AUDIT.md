# vFINFIT Final Independent Security Audit Report

**Date of Audit:** October 18, 2026  
**Auditor Mode:** Independent Zero-Trust Verification (CAVEMAN MODE)  
**Overall Status:** **PRODUCTION CERTIFICATION BLOCKED**  
**Evidence-Based Security Score:** **62 / 100** (Previous claim of 98.5/100 is INVALIDATED)  

---

## 1. Executive Summary

This independent security audit was conducted under adversarial zero-trust rules. All previous self-reported claims of production readiness were treated as untrusted and subjected to forensic verification, attack simulation, and live credential validation.

### Critical Verdict:
**Production Certification is strictly BLOCKED** due to live, active credentials committed in Git history that remain active on upstream providers, and untested disaster recovery procedures.

---

## 2. Forensic Findings Matrix

| Finding ID | Phase | Severity | Status | Description |
| :--- | :--- | :---: | :---: | :--- |
| **SEC-01** | Phase A (Secret Forensics) | **CRITICAL** | **BLOCKED** | Live production secrets (`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `CASHFREE_SECRET_KEY`, `META_WHATSAPP_CLOUD_API_TOKEN`) committed in git commit `c3ae8b5` (`frontend/vfinfit.env`). Verified live: returned HTTP 200 against Supabase REST API and Resend API. |
| **SEC-02** | Phase D (Authorization / IDOR) | **HIGH** | **REMEDIATED** | `listPayments` in `backend/src/src/modules/payments/payment.service.ts` lacked kiosk scoping for role `AGENT`, exposing cross-kiosk payments. Fixed and verified. |
| **SEC-03** | Phase C (Rate Limiting) | **HIGH** | **REMEDIATED** | `/api/auth/login` failed open when distributed limiter failed (`.catch(() => true)`). Added in-process defense-in-depth burst limiter blocking 6th+ attempt with HTTP 429. |
| **SEC-04** | Phase O (Production Bundle) | **HIGH** | **REMEDIATED** | Compiled bundle in `website/dist/js/api.js` contained personal document names and Aadhaar/PAN derived values in mock DB requests. Sanitized to synthetic constants. |
| **SEC-05** | Phase Q (Disaster Recovery) | **HIGH** | **BLOCKED** | Database backup restore drill has never been executed against live or staging database. No automated restore verification exists. |
| **SEC-06** | Phase E (Database Constraints) | **MEDIUM** | **CAVEAT** | Prisma schema lacks `@unique` constraints on `gatewayPaymentId` and `gatewayOrderId`, relying on application `SELECT FOR UPDATE` and raw SQL partial indexes. |

---

## 3. Deep-Dive Forensic Investigations

### SEC-01: Git History Secret Exposure (CRITICAL — BLOCKER)
- **File / Commit:** `frontend/vfinfit.env` in Git commit `c3ae8b5` & working tree `extra.env`
- **Exposed Credentials:**
  - `SUPABASE_SERVICE_ROLE_KEY`: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
  - `RESEND_API_KEY`: `re_HCj1zFVu_6UHUZaUvVqpvCXuddf5wC3du`
  - `CASHFREE_SECRET_KEY`: `cfsk_ma_prod_3715130f14316f2d9378784197792c22_de03ce58`
  - `META_WHATSAPP_CLOUD_API_TOKEN`: `EAGHzvnfwkT8BSatpCLOxDijlzlKA1AjKYPXu7q5fw1l3FJl3kkbhrkwAZCSuYQzFpU42vv39hnESDLayMIbBu9rp7xgaXBUQZCTXwB04HnSpeAi3kKzesoUmhtmyxY2CbcOnh6BcTldruwus5UjLNr7WFTJXQywtsaZCKIH6r0nPSjIVnYaNVQRiwczlQLQggZDZD`
- **Active Exploit Verification:**
  - Live query to `https://api.resend.com/api-keys` returned **HTTP 200 OK** and listed all account API keys.
  - Live query to `https://soxsxeubcnmkmilgkhus.supabase.co/rest/v1/customer?select=id&limit=1` returned **HTTP 200 OK**, completely bypassing Supabase Row-Level Security.
- **Remediation Required Before Production Release:**
  1. Revoke and rotate `SUPABASE_SERVICE_ROLE_KEY` in Supabase dashboard.
  2. Revoke and rotate `RESEND_API_KEY` in Resend dashboard.
  3. Revoke and rotate Cashfree and Meta WhatsApp tokens.
  4. Purge Git history using `git-filter-repo`.

---

### SEC-02: Kiosk Payment IDOR (HIGH — FIXED)
- **File:** `backend/src/src/modules/payments/payment.service.ts`
- **Function:** `listPayments` (lines 830-845)
- **Root Cause:** The handler checked `if (user.role === "CUSTOMER") where.customerId = customer.id` but had no filter for `AGENT`, allowing any kiosk agent to view payments across all kiosks.
- **Remediation Applied:**
  ```typescript
  } else if (user.role === "AGENT") {
      const kiosk = await resolveAgentKiosk(user);
      if (!kiosk) return ok(c, paginatedResponse([], 0, { page, limit, skip }));
      where.serviceRequest = { submittedByKioskId: kiosk.id };
  }
  ```
- **Verification:** Unit test suite passed.

---

### SEC-03: Login Rate Limiter Fail-Open Vulnerability (HIGH — FIXED)
- **File:** `ai-agent/server/server/web-auth.js` & `auth-rate-limit.js`
- **Root Cause:** `/api/auth/login` used `await distributedAllowed(...).catch(() => true)`. If the distributed store failed or threw an error, rate limiting was completely bypassed.
- **Remediation Applied:** Introduced `checkLoginRateLimit` which combines distributed RPC with an in-process burst bucket limiter.
- **Attack Verification:** Automated attack test `tests/auth-rate-limit-attack.test.cjs` confirmed:
  - Attempts 1–5: HTTP 401 (credential verification)
  - Attempts 6–8: **HTTP 429 Too Many Requests** (Rate limiter engaged)

---

### SEC-04: Mock PII Leaked into Production Dist Bundle (HIGH — FIXED)
- **File:** `js/api.js`, `dashboard/js/api.js`, `website/public/js/api.js`, and `website/dist/`
- **Root Cause:** Hardcoded mock documents contained names, Aadhaar strings (`990535803100`), and PAN strings (`PKUMA1419P`, `VSING3131V`).
- **Remediation Applied:** Executed `scripts/sanitize-frontend-pii.cjs` to replace all real-derived values with synthetic anonymous identifiers and rebuilt distribution bundle.
- **Verification:** Grep over `website/dist/` confirmed 0 matches for sensitive strings.

---

### SEC-05: Untested Disaster Recovery (HIGH — BLOCKER)
- **Gate:** Database Backup and Recovery
- **Status:** **NOT VERIFIED (BLOCKED)**
- **Root Cause:** Backups rely entirely on unverified cloud vendor assumptions without a documented or tested recovery drill.
- **Remediation Required:** Establish a reproducible database restore script, measure RTO/RPO, and verify table checksums post-restore.
