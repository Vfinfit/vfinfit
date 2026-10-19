# Baseline System Specification & Environment Status

**Document Version:** 1.0.0  
**Baseline Commit:** `75f99923ba17711b110a3b893b1109692295d7e2`  
**Repository:** `VARIZ19/vfinfit`  
**Date:** October 18, 2026  
**Engineering Directive:** Master Production Engineering Command — Production Hardening & Zero-Trust Rebuild  

---

## 1. Runtime & Environment Baseline

| Component | Target / Installed Version | Status / Notes |
|---|---|---|
| **Node.js** | `v24.19.0` | Active runtime |
| **npm** | `11.17.0` | Active package manager |
| **Operating System** | Windows (NT 10.0; Win64; x64) | Development & staging host |
| **Database** | PostgreSQL 15+ (Supabase hosted) | Connection via pooler (`DATABASE_URL`) & direct (`DIRECT_URL`) |
| **Prisma ORM** | `7.4.2` | Engine: `@prisma/adapter-pg` / Client in `backend/src` |
| **Fastify** | `5.8.5` | Backend Framework in `backend/src` |
| **Express** | `5.2.1` | Ai-agent serverless framework in `ai-agent/server` & `/api` |
| **Vercel** | Serverless Node.js platform | Two deployment projects currently detected |
| **Vitest** | `4.1.9` | Test runner in `backend/src` |
| **Playwright** | `1.42.0` | E2E browser testing suite |

---

## 2. Package Managers & Build/Test Commands

### Root Workspace (`/`)
- **Package Manager:** npm
- **Build Command:** `node build.js` (generates `website/dist`)
- **Test Command (Unit):** `npm test` -> `node scripts/run-unit-tests.cjs` (76 passing tests)
- **Test Command (E2E):** `npm run test:e2e` -> `npx playwright test`
- **Dev Server:** `npm run dev` -> `node scripts/dev-api.cjs`

### Backend Workspace (`backend/src`)
- **Package Manager:** npm
- **Build Command:** `npm run build` -> `tsup`
- **Typecheck:** `npm run typecheck` -> `tsc --noEmit`
- **Prisma Client Generation:** `npm run prisma:generate` -> `rimraf prisma/zod && prisma generate`
- **Test Command:** `npm run test` -> `vitest run` (50 passing tests)
- **Dev Server:** `npm run dev` -> `tsx watch src/index.ts`

---

## 3. Deployment Targets & Architectural Inconsistencies

1. **Root Vercel Project (`prj_m1jZiBAgeMsVt1cfL3z5kCvIunzp`):**
   - Serves frontend static assets (`dashboard.html`, `index.html`, `portal.html`, `invoice-generator.html`).
   - Serves `/api/(.*)` routed to `ai-agent/server/server/index.js`.
   - Uses Supabase Auth with HttpOnly cookies for browser authentication.
   - Dispatches cron jobs: `/api/notification-jobs` and `/api/tax-news`.

2. **Backend Fastify Service (`backend/src`):**
   - Fastify app configured with Prisma ORM.
   - Routes under `/api/v1/*`.
   - Uses Bearer JWT authentication expecting `Authorization: Bearer <token>`.
   - Has its own `.vercel` configuration and serverless handler in `backend/src/api/index.ts`.

---

## 4. Known Baseline Failures & Vulnerabilities (Pre-Hardening)

1. **Secrets Exposure (Critical C1):**
   - `extra.env` contains Supabase service-role keys, Resend API key, Cashfree secrets, CRON_SECRET, WhatsApp tokens, MSG91 auth keys.
   - Service-role key used in `auth.js` as fallback bearer token (`Authorization: Bearer ${token || key}`).
2. **Phantom Email Outbox (Critical C3, C4):**
   - `backend/src/src/modules/email/email-outbox.service.ts` uses an in-memory `Map` (lost on serverless restarts).
   - Generates mock message IDs (`msg_prov_...`) and sets status to `sent` without contacting Resend or any provider.
3. **Dual-Backend Authentication Desynchronization (Critical C5, C6):**
   - Frontend sets HttpOnly cookies on the root domain; Fastify backend expects `Authorization: Bearer` headers.
   - Cookies do not cross distinct Vercel deployments.
4. **Missing Rate Limiting on Login (High H1):**
   - `/api/auth/login` lacks brute-force and credential stuffing rate limiting.
5. **Unauthenticated Endpoints (High H2, H3):**
   - `/api/v1/email/trigger` has no authentication or authorization checks.
   - `/api/v1/auth/webhook` allows unauthenticated requests when `SUPABASE_WEBHOOK_SECRET` is unset.
6. **PayU JSON Webhook Unverified (High H4):**
   - PayU refund and dispute JSON webhook events lack cryptographic signature verification.
7. **Disconnected Notification Pipeline (High H7):**
   - Status changes in `service-request.service.ts` do not trigger customer notifications.
8. **Service Request Status Enum Mismatch (High H11):**
   - `ALLOWED_TRANSITIONS` in `service-request.service.ts` omits `DRAFT`, `SUBMITTED`, `PAYMENT_PENDING`, `DELIVERED`.
9. **Admin MFA Disabled in Config (High S7):**
   - `ENFORCE_ADMIN_MFA=false` in environment configuration.
