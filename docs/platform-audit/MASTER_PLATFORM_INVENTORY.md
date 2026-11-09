# vFINFIT — Master External Platform Inventory

> **Document Type:** Production Infrastructure & External Platform Technical Audit  
> **Audited System:** vFINFIT Platform ([https://vfinfit.com](https://vfinfit.com) / [https://dashboard.mrfinfit.in](https://dashboard.mrfinfit.in))  
> **Corporate Identity:** FINT FIT TAXEX TAX SOLUTION OPC PVT LTD  
> **Audit Date:** Current System State (FY 2026–27)  
> **Scope:** Entire Repository Monorepo (Web, API Serverless, AI Agent Backend, Fastify/Prisma Core, Mobile Flutter/Capacitor, WhatsApp CRM, Automations)  
> **Status:** Forensic Evidence-Based Audit (Read-Only)  

---

## 1. Executive Summary & Inventory Counts

This document provides a forensic, evidence-backed inventory of every third-party platform, SaaS provider, cloud infrastructure service, API, and external integration present anywhere across the **vFINFIT** codebase.

### Global Summary Metrics

| Metric | Count | Details |
|---|---|---|
| **Total Discovered Platforms / External Services** | **30** | Fully deduplicated and classified |
| **Production-Active Platforms** | **18** | Actively handling production traffic, data, or operations |
| **Development & Testing Only Platforms** | **2** | Local inference (Ollama) & E2E browser automation (Playwright) |
| **Configured (Dormant / Standby) Platforms** | **4** | Code and credentials configured, standby/alternative status |
| **Partially Implemented Platforms** | **3** | Integration code exists; workflow pending upstream approval/wiring |
| **Deprecated / Decommissioned Platforms** | **2** | Permanently decommissioned legacy integrations (PayU, Razorpay) |
| **Documentation Only Platforms** | **1** | Budgeted in Board roadmap, not deployed at runtime (Render.com) |
| **Total Unique Corporate / Parent Providers** | **24** | Deduplicated parent corporate entities |

---

## 2. Master Platform Inventory Table

*Statuses follow Phase 5 criteria:*  
- **ACTIVE:** Verified functional runtime integration in production/staging.  
- **CONFIGURED:** Configured with credentials/SDK; dormant or standby alternative.  
- **PARTIALLY IMPLEMENTED:** Partial code exists, complete end-to-end flow pending.  
- **DEVELOPMENT-ONLY:** Active only in local dev or automated testing pipelines.  
- **DOCUMENTATION ONLY:** Documented in architecture/budget documents; no runtime deployment.  
- **DEPRECATED:** Permanently decommissioned or abandoned historical service.

| No. | Platform | Category | Purpose in vFINFIT | Where Used | Integration Method | Environment | Status |
|---|---|---|---|---|---|---|---|
| 1 | **Vercel** | Hosting & Deployment / CDN | Edge CDN, Web Hosting, Serverless API functions, Scheduled Cron Jobs | `vercel.json`, `build.js`, `api/`, `website/` | Vercel Edge Network, Serverless functions, Crons | Production & Dev | **ACTIVE** |
| 2 | **GitHub** | Source Code & Version Control / CI/CD | Source code repository, GitHub Actions CI workflows, Dependabot | `.github/workflows/`, repo root | Git CLI, GitHub Actions, Dependabot | Production & Dev | **ACTIVE** |
| 3 | **Supabase** | Database, Auth, Storage & Realtime | PostgreSQL database, GoTrue Auth, encrypted document storage, realtime | `ai-agent/server/server/db.js`, `apps/mobile/`, `finfit whatsapp/` | `@supabase/supabase-js`, `@supabase/ssr`, `supabase_flutter`, REST | Production & Dev | **ACTIVE** |
| 4 | **Cashfree Payments** | Payment Gateways & Financial Services | Primary payment gateway: checkout, dynamic UPI QR, orders, webhooks, payouts | `ai-agent/server/server/cashfree.js`, `backend/src/.../payment.service.ts` | Direct REST API (`api.cashfree.com/pg`), HMAC-SHA256 webhooks | Production & Sandbox | **ACTIVE** |
| 5 | **NPCI / UPI** | Payment Gateways & Financial Services | Dynamic UPI VPA intent generation and standard URI schema formatting | `ai-agent/server/server/billing.js`, `apps/mobile/`, `dashboard.html` | UPI URI scheme (`upi://pay?pa=...`), dynamic QR rendering | Production & Dev | **ACTIVE** |
| 6 | **Resend** | Email Delivery & Communication | Transactional email delivery (invoices, receipts, verification, recovery) | `ai-agent/server/server/email.js`, `api/notification-jobs.js` | REST API (`api.resend.com/emails`), Svix HMAC-SHA256 webhooks | Production & Dev | **ACTIVE** |
| 7 | **Meta WhatsApp Cloud API** | SMS, WhatsApp & Notifications | Official WhatsApp Business Cloud messaging, templates & PDF delivery | `ai-agent/server/server/delivery-worker.js`, `finfit whatsapp/` | Meta Graph API `v23.0`, Webhook challenge/verification | Production & Dev | **ACTIVE** |
| 8 | **MSG91** | SMS, WhatsApp & Notifications | DLT-compliant Indian transactional SMS OTP gateway & WhatsApp failover | `backend/src/.../sms.ts`, `backend/src/.../whatsapp.ts`, `ai-agent/` | HTTPS REST API (`control.msg91.com/api/v5/otp`), authkey header | Production & Dev | **ACTIVE** |
| 9 | **OpenAI** | AI Models & AI Providers / OCR | FinBot CA assistant, Form 16 & PAN Vision OCR, semantic vector embeddings | `ai-agent/server/server/agent.js`, `doc_engine.js`, `finfit whatsapp/` | REST API (`api.openai.com/v1/chat/completions`, `embeddings`) | Production & Dev | **ACTIVE** |
| 10 | **Anthropic** | AI Models & AI Providers | Claude 3.5 / Haiku models for automated CRM message drafting & auto-replies | `finfit whatsapp/src/lib/ai/providers/anthropic.ts`, `api/ai/` | Anthropic Messages API (`api.anthropic.com/v1/messages`) | Production & Dev | **ACTIVE** |
| 11 | **Google Workspace / Google Sheets** | External APIs & Integrations | Automatic real-time synchronization of consultation leads from web forms | `api/callback.js`, `ai-agent/server/server/delivery-worker.js` | Google Apps Script Webhook endpoint, formula sanitization | Production & Dev | **ACTIVE** |
| 12 | **Google News RSS** | External APIs & Integrations | Real-time Indian tax, GST, CBDT, and MCA compliance news headline feed | `api/tax-news.js` | Public RSS 2.0 XML endpoint (`news.google.com/rss`), edge cached | Production & Dev | **ACTIVE** |
| 13 | **Google Fonts** | CDN & Security Services | External web font delivery (Inter, Outfit, Plus Jakarta Sans) | `index.html`, `dashboard.html`, `portal.html`, `website/` | External stylesheet `<link>` and `@import` via `fonts.googleapis.com` | Production & Dev | **ACTIVE** |
| 14 | **Cloudflare** | CDN & Security Services / Networking | Public vendor JavaScript CDN (cdnjs); developer ingress tunnels | `dashboard.html`, `portal.html`, `sidepanel.html`, `next.config.ts` | `cdnjs.cloudflare.com` script tags; Cloudflare Tunnels | Production & Dev | **ACTIVE** |
| 15 | **n8n** | Automation & Background Processing | Automated workflow orchestration (leads, image compression, support desk) | `ai-agent/server/server/delivery-worker.js`, `ai-agent/n8n/`, `docs/` | Inbound & Outbound Webhooks (`N8N_CALLBACK_WEBHOOK_URL`) | Production & Dev | **ACTIVE** |
| 16 | **GoQR.me / QR Server** | External APIs & Integrations | Dynamic cloud QR code image generator for mobile UPI checkout screens | `apps/mobile/lib/os/workspaces/customer/customer_workspace.dart` | Public REST GET API (`api.qrserver.com/v1/create-qr-code`) | Production & Dev | **ACTIVE** |
| 17 | **Unsplash** | File Storage & Media Hosting / CDN | Stock photo CDN hosting UI demo avatars and financial hero imagery | `apps/mobile/lib/...` | Public CDN image URLs (`images.unsplash.com`) | Production & Dev | **ACTIVE** |
| 18 | **Model Context Protocol (MCP)** | Developer Tools & CI/CD | Standardized agent interface allowing LLMs to control WhatsApp CRM | `finfit whatsapp/mcp-server/package.json`, `src/index.ts` | Stdio MCP protocol (`@modelcontextprotocol/sdk`) | Production & Dev | **ACTIVE** |
| 19 | **Google Identity / OAuth 2.0** | Authentication & Authorization | Social OAuth 2.0 sign-in for existing vFINFIT clients via Supabase GoTrue | `website/src/new-site/ClientAccess.jsx`, `ai-agent/server/server/index.js` | OAuth 2.0 Authorization Code Flow via Supabase Auth | Staging / In-Review | **PARTIALLY IMPLEMENTED** |
| 20 | **Groq** | AI Models & AI Providers | High-speed LPU inference failover for FinBot running `llama-3.3-70b` | `ai-agent/server/server/agent.js` | OpenAI-compatible REST API (`api.groq.com/openai/v1`) | Standby / Failover | **PARTIALLY IMPLEMENTED** |
| 21 | **Capacitor** | Developer Tools & Mobile Runtime | Web-to-native Android container for early mobile client portal wrapper | `apps/vfinfit-mobile-client/package.json` | `@capacitor/android`, `@capacitor/core` native bridge | Mobile Dev | **PARTIALLY IMPLEMENTED** |
| 22 | **AWS S3 / S3-Compatible** | File Storage & Media Hosting | Enterprise object storage client for document vaults & pre-signed URLs | `backend/src/src/lib/utils/storage/s3.ts`, `package.json` | `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` | Standby Backend | **CONFIGURED** |
| 23 | **Bunny.net** | File Storage & Media Hosting / CDN | Alternative edge storage & Pull Zone CDN client with URL token signing | `backend/src/src/lib/utils/storage/bunny.ts`, `backend/src/.env.example` | Bunny Edge Storage HTTPS API & Bunny Pull Zone CDN | Standby Backend | **CONFIGURED** |
| 24 | **Sentry** | Error Tracking & Logging | Application error monitoring and exception logging for backend services | `backend/src/src/lib/utils/sentry.ts`, `backend/src/src/app.ts` | `@sentry/node` SDK (`Sentry.init`, `captureException`) | Standby / Config | **CONFIGURED** |
| 25 | **WA-AKG** | SMS, WhatsApp & Notifications | Standalone self-hosted WhatsApp session messaging gateway | `ai-agent/server/server/wa-akg.js`, `api/notification-jobs.js` | Private REST API (`/api/messages/{session}/{jid}/send`) | Standby / Failover | **CONFIGURED** |
| 26 | **Ollama** | AI Models & AI Providers (Self-Hosted) | Local air-gapped LLM inference runner hosting `qwen2.5:7b` | `ai-agent/server/server/agent.js`, `ai-agent/server/README.md` | Local HTTP API (`http://localhost:11434/api/chat`) | Local Dev Only | **DEVELOPMENT-ONLY** |
| 27 | **Playwright** | Developer Tools & CI/CD / Testing | End-to-end browser automation suite verifying portal security & auth | `playwright.config.cjs`, `package.json`, `tests/` | Playwright Test Runner (`@playwright/test`) | Dev & Test Automation | **DEVELOPMENT-ONLY** |
| 28 | **PayU** | Payment Gateways & Financial Services | Former primary payment & agent withdrawal gateway | `backend/src/src/modules/payments/payment.service.ts` | Decommissioned routes (`/payments/payu/*` return HTTP 410 Gone) | Production (Decommissioned) | **DEPRECATED** |
| 29 | **Razorpay** | Payment Gateways & Financial Services | Initial payout architecture candidate in early migration drafts | `backend/src/prisma/migrations/20260409085825_add_agent_wallet_withdrawal` | Dropped in migration `20260424215054_payu_rename_gateway_fields` | Abandoned Draft | **DEPRECATED** |
| 30 | **Render.com** | Hosting & Deployment | Budgeted Option B dedicated 24/7 background worker server ($7/mo) | `docs/vfinfit_board_monthly_subscriptions_budget.html`, BOD PDF | Documented proposal for 24/7 WhatsApp worker; runs on Vercel | Proposal / Roadmap | **DOCUMENTATION ONLY** |

---

## 3. Detailed Forensic Platform Analysis

---

### Platform 1: Vercel
- **Official Platform Name:** Vercel
- **Parent Entity:** Vercel Inc.
- **Category:** 1. Hosting & Deployment / 14. CDN & Security Services / 15. Automation & Background Processing
- **Purpose in vFINFIT:** Hosts the primary web application, customer portal, admin dashboard, serverless REST API functions, edge rewrites, and daily cron schedules.
- **Where Used:**
  - `vercel.json` (Root routing, cron expressions, header security)
  - `build.js` (Unified Vite and asset build pipeline)
  - `api/index.js`, `api/callback.js`, `api/notification-jobs.js`, `api/tax-news.js`
  - `website/vercel.json`, `backend/src/vercel.json`, `ai-agent/server/vercel.json`
- **Integration Method:** Serverless Functions runtime, Vercel Edge Network CDN, Vercel Cron (`30 2 * * *` for tax news, `0 0 * * *` for notification worker).
- **Environment:** Production (`https://www.vfinfit.com`, `https://dashboard.mrfinfit.in`) and Preview deployments.
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```json
  // vercel.json
  {
    "version": 2,
    "buildCommand": "node build.js",
    "outputDirectory": "website/dist",
    "crons": [
      { "path": "/api/tax-news?refresh=true", "schedule": "30 2 * * *" },
      { "path": "/api/notification-jobs", "schedule": "0 0 * * *" }
    ]
  }
  ```

---

### Platform 2: GitHub
- **Official Platform Name:** GitHub
- **Parent Entity:** GitHub, Inc. (Microsoft Corporation)
- **Category:** 2. Source Code & Version Control / 17. Developer Tools & CI/CD
- **Purpose in vFINFIT:** Source code repository, branch protection, automated dependency updates, and continuous integration workflows for the WhatsApp CRM service.
- **Where Used:**
  - Entire repository `.git/` tree
  - `finfit whatsapp/.github/workflows/ci.yml` (Continuous integration test runner)
  - `finfit whatsapp/.github/workflows/migrations.yml` (Supabase database migration checks)
  - `finfit whatsapp/.github/dependabot.yml` (Security vulnerability updates)
- **Integration Method:** Git VCS, GitHub Actions runners (`actions/checkout@v4`, `actions/setup-node@v4`), Dependabot automation.
- **Environment:** Production repository and CI pipeline.
- **Status:** **ACTIVE (Production-active & CI/CD)**
- **Code Evidence:**
  ```yaml
  # finfit whatsapp/.github/workflows/ci.yml
  name: CI
  on: [push, pull_request]
  jobs:
    test:
      runs-on: ubuntu-latest
      steps:
        - uses: actions/checkout@v4
        - uses: actions/setup-node@v4
        - run: npm test
  ```

---

### Platform 3: Supabase
- **Official Platform Name:** Supabase
- **Parent Entity:** Supabase, Inc.
- **Category:** 3. Database & Backend Infrastructure / 4. Authentication & Authorization / 10. File Storage & Media Hosting
- **Purpose in vFINFIT:** Primary relational PostgreSQL datastore, client/agent/admin authentication (GoTrue), private encrypted storage buckets for taxpayer PAN/Aadhaar/Form 16 files, and realtime broadcast. Operates two independent production instances:
  1. Primary Cloud Project: `soxsxeubcnmkmilgkhus.supabase.co` (Web portal, API, mobile app)
  2. WACRM Cloud Project: `ulrnrrkeplxfrnmiicck.supabase.co` / `aws-0-ap-southeast-1.pooler.supabase.com` (WhatsApp CRM)
- **Where Used:**
  - `ai-agent/server/server/db.js`, `store.js`
  - `backend/src/prisma/schema.prisma` (PostgreSQL 15 connection target)
  - `website/src/` (Client authentication & profile state)
  - `apps/mobile/lib/` (Flutter Supabase client SDK: `supabase_flutter`)
  - `finfit whatsapp/src/lib/supabase/`
- **Integration Method:** `@supabase/supabase-js`, `@supabase/ssr`, `supabase_flutter`, PostgREST API (`/rest/v1/*`), Postgres connection pooler port 5432.
- **Environment:** Production & Local development.
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/store.js
  const createStore = () => {
    const url = process.env.SUPABASE_URL || 'https://soxsxeubcnmkmilgkhus.supabase.co';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
    // ...
  };
  ```

---

### Platform 4: Cashfree Payments
- **Official Platform Name:** Cashfree Payments
- **Parent Entity:** Cashfree Payments India Private Limited
- **Category:** 5. Payment Gateways & Financial Services
- **Purpose in vFINFIT:** Primary payment gateway for client tax service invoices, dynamic UPI QR code payments, automated payment status verification, payment webhooks, and agent commission wallet payouts.
- **Where Used:**
  - `ai-agent/server/server/cashfree.js`
  - `backend/src/src/modules/payments/payment.service.ts`
  - `backend/src/src/modules/commissions/agent-wallet.service.ts`
  - `app-payment-gateway/CASHFREE_ANDROID_INTEGRATION.md`
- **Integration Method:** Direct HTTPS REST API (`api.cashfree.com/pg/orders`, `/pg/orders/{order_id}`), HMAC-SHA256 signature verification (`x-webhook-signature`), Webhook endpoints (`/api/cashfree/webhook`, `/payments/cashfree/payout-webhook`).
- **Environment:** Production (`https://api.cashfree.com/pg`) and Sandbox (`https://sandbox.cashfree.com/pg`).
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/cashfree.js
  const endpoints = { sandbox: 'https://sandbox.cashfree.com/pg', production: 'https://api.cashfree.com/pg' };
  function signature(body, timestamp, secret) {
    return createHmac('sha256', secret).update(String(timestamp) + body).digest('base64');
  }
  ```

---

### Platform 5: NPCI / UPI
- **Official Platform Name:** Unified Payments Interface (UPI)
- **Parent Entity:** National Payments Corporation of India (NPCI)
- **Category:** 5. Payment Gateways & Financial Services
- **Purpose in vFINFIT:** Dynamic UPI payment URI scheme construction (`upi://pay`) allowing clients and kiosk operators to pay directly via Google Pay, PhonePe, Paytm, or BHIM.
- **Where Used:**
  - `ai-agent/server/server/billing.js`
  - `ai-agent/server/server/canonical-invoice.js`
  - `apps/mobile/lib/os/workspaces/customer/customer_workspace.dart`
  - `portal.html`, `dashboard.html`
- **Integration Method:** Standard NPCI UPI URI string formatting with payee VPA (`BUSINESS_UPI_ID`, `UPI_PAYEE_VPA`), payee name, invoice reference, and minor paise amount conversion.
- **Environment:** Production & Development.
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/billing.js
  const upiUrl = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(upiName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
  ```

---

### Platform 6: Resend
- **Official Platform Name:** Resend
- **Parent Entity:** Resend, Inc.
- **Category:** 6. Email Delivery & Communication
- **Purpose in vFINFIT:** Transactional email delivery service powering password reset links, email verification codes, service approval/rejection notices, PDF invoice delivery, and official payment receipts from `support@vfinfit.com`.
- **Where Used:**
  - `ai-agent/server/server/email.js`
  - `ai-agent/server/server/email-webhook.js`
  - `api/notification-jobs.js`
  - `backend/src/src/lib/utils/notify/email.ts`
- **Integration Method:** REST API (`https://api.resend.com/emails`) using Bearer token, multi-part attachment encoding (PDF buffers), and Svix HMAC-SHA256 signature verification (`svix-id`, `svix-timestamp`, `svix-signature`) on `/api/email/webhook`.
- **Environment:** Production & Development.
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/email.js
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, html, attachments })
  });
  ```

---

### Platform 7: Meta WhatsApp Cloud API
- **Official Platform Name:** Meta WhatsApp Business Cloud API
- **Parent Entity:** Meta Platforms, Inc.
- **Category:** 7. SMS, WhatsApp & Notifications
- **Purpose in vFINFIT:** Enterprise messaging gateway for delivering instant tax filing receipts, invoice notifications with PDF document attachments, advisor callback alerts, and interactive messages. Powers the standalone WhatsApp CRM (`finfit whatsapp`).
- **Where Used:**
  - `ai-agent/server/server/delivery-worker.js`
  - `ai-agent/server/server/index.js`
  - `finfit whatsapp/src/lib/whatsapp/meta-api.ts`
  - `finfit whatsapp/src/app/api/whatsapp/`
- **Integration Method:** Meta Graph API `v23.0` (`https://graph.facebook.com/.../messages` and `/media`), Webhook challenge verification (`hub.mode`, `hub.verify_token`, `hub.challenge`).
- **Environment:** Production & Development (`META_WHATSAPP_PHONE_NUMBER_ID`, `META_WHATSAPP_CLOUD_API_TOKEN`).
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/delivery-worker.js
  url = `https://graph.facebook.com/${env.META_GRAPH_API_VERSION || 'v23.0'}/${env.META_WHATSAPP_PHONE_NUMBER_ID}/messages`;
  headers.Authorization = 'Bearer ' + env.META_WHATSAPP_CLOUD_API_TOKEN;
  ```

---

### Platform 8: MSG91
- **Official Platform Name:** MSG91
- **Parent Entity:** Walkover Technologies Private Limited
- **Category:** 7. SMS, WhatsApp & Notifications
- **Purpose in vFINFIT:** DLT-compliant Indian telecom SMS gateway for mission-critical client login OTPs, statutory verification, and secondary fallback channel when internet connectivity is degraded.
- **Where Used:**
  - `backend/src/src/lib/utils/notify/sms.ts`
  - `backend/src/src/lib/utils/notify/whatsapp.ts`
  - `ai-agent/server/server/index.js`
  - `.env`, `extra.env`
- **Integration Method:** Direct HTTPS REST API (`https://control.msg91.com/api/v5/otp` and `/api/v5/whatsapp/whatsapp-outbound-message/bulk/`) using `authkey` header.
- **Environment:** Production & Development (`MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_OTP_TEMPLATE_ID`).
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```typescript
  // backend/src/src/lib/utils/notify/sms.ts
  const res = await fetch("https://control.msg91.com/api/v5/otp", {
    method: "POST",
    headers: { "Content-Type": "application/json", authkey: process.env.MSG91_AUTH_KEY },
    body: JSON.stringify({ template_id: process.env.MSG91_OTP_TEMPLATE_ID, mobile: to, otp })
  });
  ```

---

### Platform 9: OpenAI
- **Official Platform Name:** OpenAI
- **Parent Entity:** OpenAI, L.L.C.
- **Category:** 8. AI Models & AI Providers / 9. OCR & Document Processing
- **Purpose in vFINFIT:**
  1. Language Model (`gpt-4o-mini`): FinBot AI copilot providing live production database context injection to answer operational queries for staff.
  2. Vision Model (`gpt-4o-mini` Vision): Universal Document Intelligence Engine (`doc_engine.js`) extracting structured PAN, Aadhaar, Form 16, and salary data from uploaded files.
  3. Text Embeddings (`text-embedding-3-small`): Vector embeddings for WACRM knowledge base chunk retrieval.
- **Where Used:**
  - `ai-agent/server/server/agent.js`
  - `ai-agent/server/server/doc_engine.js`
  - `finfit whatsapp/src/lib/ai/providers/openai.ts`
  - `finfit whatsapp/src/lib/ai/embeddings.ts`
- **Integration Method:** REST API (`https://api.openai.com/v1/chat/completions`, `/v1/embeddings`) via `fetch` with Bearer auth.
- **Environment:** Production & Development (`OPENAI_API_KEY`).
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/doc_engine.js
  const model = process.env.FINFIT_DOCUMENT_VISION_MODEL || process.env.OPENAI_VISION_MODEL || "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages: [...] })
  });
  ```

---

### Platform 10: Anthropic
- **Official Platform Name:** Anthropic (Claude)
- **Parent Entity:** Anthropic, PBC
- **Category:** 8. AI Models & AI Providers
- **Purpose in vFINFIT:** Conversational intelligence provider in the WhatsApp CRM module (`finfit whatsapp`), powering AI draft suggestions for agents and autonomous auto-replies using `claude-haiku-4-5-20251001` or `claude-3-5-sonnet`.
- **Where Used:**
  - `finfit whatsapp/src/lib/ai/providers/anthropic.ts`
  - `finfit whatsapp/src/app/api/ai/`
  - `finfit whatsapp/src/components/settings/ai-config.tsx`
- **Integration Method:** Anthropic Messages API (`https://api.anthropic.com/v1/messages`) with `x-api-key` and `anthropic-version: 2023-06-01`.
- **Environment:** Production & Development (tenant credentials decrypted at runtime from `ai_configs` table).
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```typescript
  // finfit whatsapp/src/lib/ai/providers/anthropic.ts
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, system, messages, max_tokens })
  });
  ```

---

### Platform 11: Google Workspace / Google Sheets
- **Official Platform Name:** Google Sheets / Google Workspace
- **Parent Entity:** Google LLC (Alphabet Inc.)
- **Category:** 16. External APIs & Integrations
- **Purpose in vFINFIT:** Instant append and synchronization of prospective client consultations from the public landing page into the operations team's master Google Spreadsheet.
- **Where Used:**
  - `api/callback.js`
  - `ai-agent/server/server/delivery-worker.js`
  - `docs/GOOGLE_SHEETS_SETUP.md`
- **Integration Method:** Google Apps Script Webhook execution URL (`https://script.google.com/macros/s/.../exec`), formula injection sanitization (`'`, `=`), HTTP 302/307 redirect resolution, and retry backoff.
- **Environment:** Production & Development (`GOOGLE_SHEET_WEBHOOK_URL`).
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```javascript
  // api/callback.js
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL ||
    'https://script.google.com/macros/s/AKfycbwc_zI_xzNA8u9RusgsIpKWtmfJQpmid42AO7ubRJte15Pphmj19OhBjXM8SDmlYj_FwQ/exec';
  const appendResult = await appendToGoogleSheet(webhookUrl, sheetPayload, requestId);
  ```

---

### Platform 12: Google News RSS
- **Official Platform Name:** Google News RSS API
- **Parent Entity:** Google LLC (Alphabet Inc.)
- **Category:** 16. External APIs & Integrations
- **Purpose in vFINFIT:** Fetches fresh, official Indian income tax, GST, CBDT, and MCA compliance announcements and regulatory circulars for display on the client dashboard.
- **Where Used:**
  - `api/tax-news.js`
  - `vercel.json` (Nightly refresh cron at `30 2 * * *`)
- **Integration Method:** Serverless GET fetch from `https://news.google.com/rss/search?...`, XML element extraction, regex entity decoding, deduplication, and edge cache header `s-maxage=1800`.
- **Environment:** Production (`/api/tax-news`).
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```javascript
  // api/tax-news.js
  const FEED_URL = 'https://news.google.com/rss/search?q=%28income+tax+OR+GST+OR+CBDT+OR+MCA%29+India+when%3A7d&hl=en-IN&gl=IN&ceid=IN%3Aen';
  const response = await fetch(FEED_URL, { headers: { 'User-Agent': 'vFINFIT Tax News/1.0' } });
  ```

---

### Platform 13: Google Fonts
- **Official Platform Name:** Google Fonts
- **Parent Entity:** Google LLC (Alphabet Inc.)
- **Category:** 14. CDN & Security Services
- **Purpose in vFINFIT:** High-speed distribution of typography assets (`Inter`, `Outfit`, `Plus Jakarta Sans`) across the public website and client portals.
- **Where Used:**
  - `website/index.html`
  - `dashboard.html`, `portal.html`, `mobile.html`
  - `css/style.css`
- **Integration Method:** Preconnected `<link rel="stylesheet">` to `https://fonts.googleapis.com` and font binaries from `https://fonts.gstatic.com`.
- **Environment:** Production & Development.
- **Status:** **ACTIVE (Production-active)**
- **Code Evidence:**
  ```html
  <!-- dashboard.html -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  ```

---

### Platform 14: Cloudflare
- **Official Platform Name:** Cloudflare
- **Parent Entity:** Cloudflare, Inc.
- **Category:** 14. CDN & Security Services / 13. DNS & Networking
- **Purpose in vFINFIT:**
  1. Public CDN (cdnjs): Delivers client-side library dependencies (FontAwesome icons, GSAP animation suite, html2canvas, jsPDF) directly to browsers.
  2. Cloudflare Tunnel (`trycloudflare.com`): Used by developers and kiosk engineers for local tunnel ingress during integration testing.
  3. DNS/DDoS Shield: Documented in Disaster Recovery runbooks as edge proxy.
- **Where Used:**
  - `dashboard.html`, `portal.html`, `mobile.html`, `website/`
  - `ai-agent/server/extension/sidepanel.html`
  - `finfit whatsapp/next.config.ts`
  - `docs/PRODUCTION-FAILOVER-RUNBOOK.md`
- **Integration Method:** `<script>` tags pointing to `https://cdnjs.cloudflare.com/ajax/libs/...`, local `cloudflared` tunnels.
- **Environment:** Production (cdnjs) & Development (tunnels).
- **Status:** **ACTIVE (Production-active for CDN; Development for Tunnels; DNS is Documentation Only)**
- **Code Evidence:**
  ```html
  <!-- portal.html -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
  ```

---

### Platform 15: n8n
- **Official Platform Name:** n8n Workflow Automation
- **Parent Entity:** n8n GmbH
- **Category:** 15. Automation & Background Processing
- **Purpose in vFINFIT:** Workflow automation engine executing asynchronous multi-step jobs: lead dispatch to WhatsApp, image optimization pipelines, and customer support ticket routing.
- **Where Used:**
  - `ai-agent/server/server/delivery-worker.js`
  - `ai-agent/n8n/vfinfit-callback-to-sheets-and-whatsapp.json`
  - `ai-agent/n8n/vfinfit-image-optimization-pipeline.json`
  - `docs/N8N_CALLBACK_WORKFLOW_GUIDE.md`
  - `docs/n8n_invoice_whatsapp_sms_workflow.json`
- **Integration Method:** Inbound & outbound webhook triggers (`N8N_CALLBACK_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`).
- **Environment:** Production (`app.n8n.cloud` or `n8n.vfinfit.internal`).
- **Status:** **ACTIVE (Production-active & Workflow integration)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/delivery-worker.js
  if (job.channel === 'workflow') {
    url = env.N8N_CALLBACK_WEBHOOK_URL;
    if (env.N8N_WEBHOOK_SECRET) headers['X-Webhook-Secret'] = env.N8N_WEBHOOK_SECRET;
  }
  ```

---

### Platform 16: GoQR.me / QR Server API
- **Official Platform Name:** QR Server API (GoQR.me)
- **Parent Entity:** Alwahsh IT Solutions
- **Category:** 16. External APIs & Integrations
- **Purpose in vFINFIT:** Dynamic server-side QR code image rendering for Flutter mobile customer checkout screens.
- **Where Used:**
  - `apps/mobile/lib/os/workspaces/customer/customer_workspace.dart`
  - `apps/mobile/lib/os/workspaces/cto/cto_health_screen.dart`
- **Integration Method:** Direct URL formatting in Flutter `Image.network()` targeting `https://api.qrserver.com/v1/create-qr-code/?size=...&data=...`.
- **Environment:** Production & Mobile App.
- **Status:** **ACTIVE (Production-active in mobile app)**
- **Code Evidence:**
  ```dart
  // apps/mobile/lib/os/workspaces/customer/customer_workspace.dart
  Image.network(
    'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${Uri.encodeComponent(upiUrl)}',
    height: 180, width: 180,
  )
  ```

---

### Platform 17: Unsplash
- **Official Platform Name:** Unsplash
- **Parent Entity:** Unsplash Inc. (Getty Images)
- **Category:** 10. File Storage & Media Hosting / CDN
- **Purpose in vFINFIT:** High-resolution photography asset CDN supplying UI mockups, client testimonials, and staff avatars in the mobile app preview experience.
- **Where Used:**
  - `apps/mobile/lib/os/workspaces/customer/customer_workspace.dart`
  - `apps/mobile/lib/os/workspaces/marketing/marketing_workspace.dart`
- **Integration Method:** Direct image URL loading via `https://images.unsplash.com/...`.
- **Environment:** Production UI previews.
- **Status:** **ACTIVE (Production-active in mobile UI)**
- **Code Evidence:**
  ```dart
  // apps/mobile/lib/os/workspaces/customer/customer_workspace.dart
  NetworkImage('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150')
  ```

---

### Platform 18: Model Context Protocol (MCP)
- **Official Platform Name:** Model Context Protocol (MCP) Server
- **Parent Entity:** Anthropic / Open Source Standard
- **Category:** 17. Developer Tools & CI/CD
- **Purpose in vFINFIT:** Stdio MCP server exposing the WhatsApp CRM public API (`/api/v1`) as callable tools for AI coding assistants (Claude Desktop, Cursor) to manage contacts, broadcasts, and automations.
- **Where Used:**
  - `finfit whatsapp/mcp-server/package.json`
  - `finfit whatsapp/mcp-server/src/index.ts`
  - `finfit whatsapp/mcp-server/src/tools/`
- **Integration Method:** `@modelcontextprotocol/sdk` stdio transport wrapper over REST client.
- **Environment:** Production developer tooling.
- **Status:** **ACTIVE (Production-active tool)**
- **Code Evidence:**
  ```typescript
  // finfit whatsapp/mcp-server/src/index.ts
  import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
  import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
  const server = new McpServer({ name: "wacrm-mcp", version: "0.1.0" });
  ```

---

### Platform 19: Google Identity / OAuth 2.0
- **Official Platform Name:** Google Identity / Google OAuth 2.0
- **Parent Entity:** Google LLC (Alphabet Inc.)
- **Category:** 4. Authentication & Authorization
- **Purpose in vFINFIT:** Social OAuth sign-in enabling existing verified client accounts to access the compliance portal without passwords.
- **Where Used:**
  - `website/src/new-site/ClientAccess.jsx`
  - `ai-agent/server/server/index.js` (`POST /api/auth/resolve-google`)
  - `tests/e2e/google-auth.spec.cjs`
  - `docs/GOOGLE_AUTH_PRODUCTION_CERTIFICATION.md`
- **Integration Method:** Supabase GoTrue OAuth provider delegation (`sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: ... } })`).
- **Environment:** Staging / Pending production brand verification consent screen.
- **Status:** **PARTIALLY IMPLEMENTED (Fully coded and certified, awaiting Google Cloud production brand approval)**
- **Code Evidence:**
  ```jsx
  // website/src/new-site/ClientAccess.jsx
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + '/?auth=google' }
  });
  ```

---

### Platform 20: Groq
- **Official Platform Name:** Groq Cloud LPU
- **Parent Entity:** Groq, Inc.
- **Category:** 8. AI Models & AI Providers
- **Purpose in vFINFIT:** Ultra-low-latency LPU inference failover for FinBot running `llama-3.3-70b-versatile` if OpenAI API keys are invalid, expired, or throttled.
- **Where Used:**
  - `ai-agent/server/server/agent.js`
  - `dashboard/js/finbot.js`
  - `.env`, `scratch/production.env`
- **Integration Method:** OpenAI-compatible REST completions endpoint (`https://api.groq.com/openai/v1/chat/completions`) using `GROQ_API_KEY`.
- **Environment:** Configured standby failover.
- **Status:** **PARTIALLY IMPLEMENTED / CONFIGURED (Failover code implemented; activated when OpenAI key is absent)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/agent.js
  const PROVIDER = OPENAI_API_KEY ? "openai" : GROQ_API_KEY ? "groq" : "ollama";
  if (PROVIDER === "groq") return chatOpenAICompatible(history, "https://api.groq.com/openai/v1/chat/completions", GROQ_API_KEY, "Groq", MODEL);
  ```

---

### Platform 21: Capacitor
- **Official Platform Name:** Capacitor
- **Parent Entity:** Ionic (OutSystems)
- **Category:** 17. Developer Tools & Mobile Runtime
- **Purpose in vFINFIT:** Web-to-native Android runtime bridge initially created to package the client portal web app into an installable Android APK.
- **Where Used:**
  - `apps/vfinfit-mobile-client/package.json`
  - `apps/vfinfit-mobile-client/capacitor.config.ts`
- **Integration Method:** `@capacitor/android`, `@capacitor/core`, `@capacitor/cli`.
- **Environment:** Mobile packaging.
- **Status:** **PARTIALLY IMPLEMENTED (Legacy Android wrapper; primary mobile development moved to native Flutter in `apps/mobile`)**
- **Code Evidence:**
  ```json
  // apps/vfinfit-mobile-client/package.json
  "dependencies": {
    "@capacitor/android": "^6.2.0",
    "@capacitor/core": "^6.2.0"
  }
  ```

---

### Platform 22: AWS S3 / S3-Compatible Object Storage
- **Official Platform Name:** Amazon Simple Storage Service (AWS S3)
- **Parent Entity:** Amazon Web Services, Inc.
- **Category:** 10. File Storage & Media Hosting
- **Purpose in vFINFIT:** Object storage client implemented in the Fastify/Prisma backend for document uploading, archiving, and generating presigned download URLs.
- **Where Used:**
  - `backend/src/src/lib/utils/storage/s3.ts`
  - `backend/src/package.json`
  - `backend/src/.env.example`
- **Integration Method:** `@aws-sdk/client-s3` (`S3Client`, `PutObjectCommand`, `DeleteObjectCommand`, `GetObjectCommand`), `@aws-sdk/s3-request-presigner` (`getSignedUrl`).
- **Environment:** Configured in backend environment (`S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`).
- **Status:** **CONFIGURED (Dormant / Standby; primary production document vault uses Supabase Storage)**
- **Code Evidence:**
  ```typescript
  // backend/src/src/lib/utils/storage/s3.ts
  import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
  function getClient(): S3Client {
    return new S3Client({ region: process.env.S3_REGION || "ap-south-1", ... });
  }
  ```

---

### Platform 23: Bunny.net
- **Official Platform Name:** Bunny.net (Bunny Storage & Bunny CDN)
- **Parent Entity:** BunnyWay d.o.o.
- **Category:** 10. File Storage & Media Hosting / 14. CDN & Security Services
- **Purpose in vFINFIT:** Alternative cost-effective edge storage and Pull Zone CDN designed to replace AWS S3 for taxpayer uploaded documents.
- **Where Used:**
  - `backend/src/src/lib/utils/storage/bunny.ts`
  - `backend/src/.env.example`
- **Integration Method:** Plain HTTPS Edge Storage REST API (`PUT / DELETE` with `AccessKey` header) and SHA256 URL token signing for private CDN access.
- **Environment:** Configured in `backend/src/.env.example` (`BUNNY_STORAGE_HOST`, `BUNNY_STORAGE_ZONE`, `BUNNY_STORAGE_PASSWORD`, `BUNNY_PULLZONE`, `BUNNY_CDN_TOKEN_KEY`).
- **Status:** **CONFIGURED (Client module implemented; unpopulated in live production `.env`)**
- **Code Evidence:**
  ```typescript
  // backend/src/src/lib/utils/storage/bunny.ts
  function storageBase(): string {
    const host = process.env.BUNNY_STORAGE_HOST;
    const zone = process.env.BUNNY_STORAGE_ZONE;
    return `https://${host}/${zone}`;
  }
  ```

---

### Platform 24: Sentry
- **Official Platform Name:** Sentry
- **Parent Entity:** Functional Software, Inc. (Sentry)
- **Category:** 12. Error Tracking & Logging
- **Purpose in vFINFIT:** Application performance monitoring and uncaught exception tracking for the Fastify/Prisma backend.
- **Where Used:**
  - `backend/src/src/lib/utils/sentry.ts`
  - `backend/src/package.json`
  - `backend/src/src/app.ts`
- **Integration Method:** `@sentry/node` initialization (`Sentry.init({ dsn, tracesSampleRate: 0.1 })`), `captureException()`.
- **Environment:** Standby backend configuration (`SENTRY_DSN`).
- **Status:** **CONFIGURED (SDK integrated and initialized with guardrails; dormant when `SENTRY_DSN` is empty)**
- **Code Evidence:**
  ```typescript
  // backend/src/src/lib/utils/sentry.ts
  export function initSentry() {
    const dsn = process.env.SENTRY_DSN;
    if (!dsn) { console.warn("[sentry] SENTRY_DSN not set — error tracking disabled"); return; }
    Sentry.init({ dsn, tracesSampleRate: 0.1 });
  }
  ```

---

### Platform 25: WA-AKG
- **Official Platform Name:** WA-AKG (Self-Hosted WhatsApp Gateway)
- **Parent Entity:** Independent / Self-Hosted
- **Category:** 7. SMS, WhatsApp & Notifications
- **Purpose in vFINFIT:** Standalone WhatsApp session API gateway configured as a secondary outbound messaging provider alongside Meta Cloud API.
- **Where Used:**
  - `ai-agent/server/server/wa-akg.js`
  - `api/notification-jobs.js`
  - `docs/WA_AKG_INTEGRATION.md`
- **Integration Method:** Private REST API (`POST /api/messages/{sessionId}/{jid}/send`) with `X-API-Key` authentication.
- **Environment:** Standby configuration (`WA_AKG_BASE_URL`, `WA_AKG_SESSION_ID`, `WA_AKG_API_KEY`).
- **Status:** **CONFIGURED (Implementation complete; gracefully skips when environment variables are omitted)**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/wa-akg.js
  async function sendWaAkg({ phone, text, env = process.env }) {
    const base = String(env.WA_AKG_BASE_URL || '').replace(/\/$/, '');
    if (!base || !session || !key) return { ok: false, skipped: true, error: 'WA-AKG is not configured.' };
    // ...
  }
  ```

---

### Platform 26: Ollama
- **Official Platform Name:** Ollama
- **Parent Entity:** Ollama Community (Open Source)
- **Category:** 8. AI Models & AI Providers (Self-Hosted)
- **Purpose in vFINFIT:** Local, air-gapped LLM inference runtime hosting `qwen2.5:7b` to power FinBot during offline local development without incurring API costs.
- **Where Used:**
  - `ai-agent/server/server/agent.js`
  - `ai-agent/server/README.md`
  - `dashboard/js/finbot.js`
- **Integration Method:** Local HTTP API (`http://localhost:11434/api/chat`).
- **Environment:** Local development machines only.
- **Status:** **DEVELOPMENT-ONLY**
- **Code Evidence:**
  ```javascript
  // ai-agent/server/server/agent.js
  const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
  const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";
  ```

---

### Platform 27: Playwright
- **Official Platform Name:** Playwright
- **Parent Entity:** Microsoft Corporation
- **Category:** 17. Developer Tools & CI/CD / Automated Testing
- **Purpose in vFINFIT:** Automated end-to-end browser testing suite validating authentication flows, role isolation, invoice generation, and security regressions.
- **Where Used:**
  - `package.json` (`devDependencies`: `@playwright/test`)
  - `playwright.config.cjs`
  - `tests/`, `tests/e2e/`
- **Integration Method:** Playwright Test Runner CLI (`npx playwright test`).
- **Environment:** Local development & automated CI test environments.
- **Status:** **DEVELOPMENT-ONLY**
- **Code Evidence:**
  ```javascript
  // playwright.config.cjs
  const { defineConfig, devices } = require('@playwright/test');
  module.exports = defineConfig({ testDir: './tests', ... });
  ```

---

### Platform 28: PayU
- **Official Platform Name:** PayU
- **Parent Entity:** PayU Payments Private Limited (Prosus)
- **Category:** 5. Payment Gateways & Financial Services
- **Purpose in vFINFIT:** Former payment gateway and agent withdrawal mechanism. Replaced in production by Cashfree Payments.
- **Where Used:**
  - `backend/src/src/modules/payments/payment.service.ts`
  - `backend/src/src/modules/commissions/agent-wallet.service.ts`
  - `backend/src/prisma/migrations/20260424215054_payu_rename_gateway_fields`
- **Integration Method:** Deprecated endpoints explicitly fail closed with HTTP 410 Gone.
- **Environment:** Decommissioned in all environments.
- **Status:** **DEPRECATED (Permanently Decommissioned)**
- **Code Evidence:**
  ```typescript
  // backend/src/src/modules/payments/payment.service.ts
  @Route("post", "/payments/payu/initiate")
  @Route("post", "/payments/payu/verify")
  @Route("post", "/payments/payu/callback")
  async payuDecommissioned(c: Ctx) {
    return fail(c, "PayU gateway is permanently decommissioned. Cashfree Payments is the sole active payment provider.", 410);
  }
  ```

---

### Platform 29: Razorpay
- **Official Platform Name:** Razorpay
- **Parent Entity:** Razorpay Software Private Limited
- **Category:** 5. Payment Gateways & Financial Services
- **Purpose in vFINFIT:** Early candidate considered in initial schema drafts for kiosk agent wallet payouts (`razorpayContactId`, `razorpayPayoutId`). Replaced by PayU, and later Cashfree.
- **Where Used:**
  - Historical database migration: `backend/src/prisma/migrations/20260409085825_add_agent_wallet_withdrawal`
  - Dropped in migration: `backend/src/prisma/migrations/20260424215054_payu_rename_gateway_fields`
- **Integration Method:** Dropped from Prisma schema and database tables.
- **Environment:** Abandoned draft prototype.
- **Status:** **DEPRECATED (Abandoned Prototype / Replaced)**
- **Code Evidence:**
  ```sql
  -- backend/src/prisma/migrations/20260424215054_payu_rename_gateway_fields/migration.sql
  ALTER TABLE "agent_wallet" DROP COLUMN "razorpayContactId", DROP COLUMN "razorpayFundAccountId";
  ALTER TABLE "withdrawal_request" DROP COLUMN "razorpayFundAccountId", DROP COLUMN "razorpayPayoutId";
  ```

---

### Platform 30: Render.com
- **Official Platform Name:** Render
- **Parent Entity:** Render Services, Inc.
- **Category:** 1. Hosting & Deployment
- **Purpose in vFINFIT:** Formally presented to the Board of Directors in the FY 2026–27 Infrastructure Budget proposal as an Option B $7/month dedicated 24/7 background worker server to handle WhatsApp webhooks. In actual production runtime, background jobs and webhooks were consolidated onto Vercel Serverless and Vercel Cron.
- **Where Used:**
  - `docs/vfinfit_board_monthly_subscriptions_budget.html`
  - `vfinfit_board_monthly_subscriptions_budget.pdf`
- **Integration Method:** Documented budget proposal; no active deployment in repository.
- **Environment:** Proposal / Roadmap.
- **Status:** **DOCUMENTATION ONLY**
- **Code Evidence:**
  ```html
  <!-- docs/vfinfit_board_monthly_subscriptions_budget.html -->
  <td><span class="sn">Render.com Server</span><span class="sr">24/7 background WhatsApp gateway</span></td>
  <span class="tier tier-b">STARTER</span> $7.00 ₹ 588 ₹ 106 ₹ 694
  ```

---

## 4. Platform Classification by Category

### 1. Hosting & Deployment
1. **Vercel** (Active — Primary Edge CDN, Web, and Serverless Host)
2. **Render.com** (Documentation Only — Board Budget Option B Proposal)

### 2. Source Code & Version Control
3. **GitHub** (Active — Version control, issue tracking, Git hosting)

### 3. Database & Backend Infrastructure
4. **Supabase** (Active — Managed PostgreSQL 15/17, pg_net, connection pooler)

### 4. Authentication & Authorization
- **Supabase Auth** (Active — Email+Password, Magic Link, OTP)
- **Google Identity / OAuth 2.0** (Partially Implemented — Social login in review)

### 5. Payment Gateways & Financial Services
5. **Cashfree Payments** (Active — Primary PG, UPI QR, Invoicing, Payouts)
6. **NPCI / UPI** (Active — Dynamic UPI VPA intent and QR protocol)
7. **PayU** (Deprecated — Permanently decommissioned, HTTP 410)
8. **Razorpay** (Deprecated — Early schema prototype dropped in April 2026)

### 6. Email Delivery & Communication
9. **Resend** (Active — Transactional email API, Svix webhook signature verification)

### 7. SMS, WhatsApp & Notifications
10. **Meta WhatsApp Cloud API** (Active — WhatsApp Business Graph API v23.0)
11. **MSG91** (Active — DLT Indian SMS OTP gateway & WhatsApp failover)
12. **WA-AKG** (Configured — Standalone self-hosted WhatsApp session gateway)

### 8. AI Models & AI Providers
13. **OpenAI** (Active — `gpt-4o-mini`, Vision, Embeddings)
14. **Anthropic** (Active — Claude Haiku / 3.5 in WhatsApp CRM)
15. **Groq** (Partially Implemented / Configured — LPU Llama-3.3-70b failover)
16. **Ollama** (Development-Only — Local Qwen-2.5-7b offline inference)

### 9. OCR & Document Processing
- **OpenAI Vision** (Active — Form 16, PAN, Aadhaar extractor in `doc_engine.js`)

### 10. File Storage & Media Hosting
- **Supabase Storage** (Active — Private buckets with signed URLs)
17. **AWS S3** (Configured — Object storage client in Fastify backend)
18. **Bunny.net** (Configured — Edge storage & Pull Zone CDN client)
19. **Unsplash** (Active — Public photo CDN for mobile UI assets)

### 11. Analytics & Monitoring
- *No dedicated third-party product (e.g. PostHog/Mixpanel); application relies on database audit logs and Vercel Analytics.*

### 12. Error Tracking & Logging
20. **Sentry** (Configured — Error monitoring in Fastify backend via `@sentry/node`)

### 13. DNS, Domains & Networking
- **Cloudflare DNS** (Documentation Only — Planned in DR Runbook, not API configured)

### 14. CDN & Security Services
- **Vercel Edge Network** (Active — Edge asset caching across Mumbai/Delhi)
- **Cloudflare cdnjs** (Active — Public script CDN for FontAwesome, GSAP, jsPDF)
21. **Google Fonts** (Active — Web font CDN for typography)

### 15. Automation & Background Processing
22. **n8n** (Active — Workflow automation engine for leads & support)
- **Vercel Cron** (Active — Serverless cron jobs for news and notifications)

### 16. External APIs & Integrations
23. **Google Workspace / Google Sheets** (Active — Lead ingestion webhook)
24. **Google News RSS** (Active — Official compliance news feed)
25. **GoQR.me / QR Server API** (Active — Dynamic UPI QR image generator)

### 17. Developer Tools & CI/CD
- **GitHub Actions** (Active — Automated CI testing for WACRM)
26. **Playwright** (Development-Only — E2E test suite)
27. **Capacitor** (Partially Implemented — Android native container)
28. **Model Context Protocol (MCP)** (Active — Stdio AI developer tooling)

