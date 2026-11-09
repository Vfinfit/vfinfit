# vFINFIT — Platform Cost, Operational Dependencies & Failure Impact Report

> **Document Type:** Financial Cost Modeling, Operational Dependencies & Failure Impact Analysis  
> **System:** vFINFIT Production Platform ([https://vfinfit.com](https://vfinfit.com))  
> **Corporate Entity:** FINT FIT TAXEX TAX SOLUTION OPC PVT LTD  
> **Budget Reference:** Board of Directors Briefing FINFIT-BOD-2026-09 (FY 2026–27)  
> **Currency Baseline:** INR (₹) / USD ($) (Exchange baseline: 1 USD = ₹84.00, GST: 18%)  

---

## 1. Executive Cost & Subscription Overview

The vFINFIT architecture was engineered to replace traditional, expensive physical server operations (historically ₹85,000 to ₹1,20,000/month) with a highly lean, auto-scaling managed cloud stack.

Based on the company's verified Board of Directors budget documentation (**Resolution No: BOD-2026-RES-04**), the total monthly cloud platform expenditure is approved up to **₹6,000/month**, delivering over **92% operating cost savings**.

### Approved Board Budget Options Summary

```
+-----------------------------------------------------------------------------------------+
| Tier                  | Base (₹) | GST 18% (₹) | Total (₹/Mo) | Status                  |
+-----------------------+----------+-------------+--------------+-------------------------+
| Option A (Lean Launch)|  ₹ 2,780 |       ₹ 500 |      ₹ 3,280 | Active Rollout          |
| Option B (Enterprise) |  ₹ 4,868 |       ₹ 876 |      ₹ 5,744 | Recommended / Target    |
| Board Approved Cap    |        - |           - |      ₹ 6,000 | Authorized Ceiling (Max)|
+-----------------------------------------------------------------------------------------+
```

---

## 2. Platform-by-Platform Cost & Financial Inventory

| Platform | Pricing Model | Verified Rate / Board Budget | Recurring Cost? | Business Functionality Dependent |
|---|---|---|---|---|
| **Vercel** | Subscription + Bandwidth | **$20.00 / ₹ 1,982/mo** (Pro Tier) | Yes (Monthly) | Web hosting, Edge CDN (Mumbai/Delhi), Serverless APIs, Cron jobs |
| **OpenAI API** | Usage-Based (Prepaid) | **~$6.00 / ₹ 590/mo** (~10,000 queries) | Yes (Top-up) | FinBot CA assistant, Form 16/PAN Vision OCR extraction, Embeddings |
| **Supabase** | Freemium to Subscription | **$25.00 / ₹ 2,478/mo** (Pro Tier) *(Free Tier currently)* | Yes (Pro Upgrade) | Relational database (PostgreSQL 15), GoTrue Auth, encrypted document vault |
| **Cashfree Payments** | Per-Transaction | **₹ 0 / mo fixed** (~1.75%–2% per successful txn) | No fixed fee | Client service invoice payment checkout, dynamic UPI QR, commission payouts |
| **NPCI / UPI** | Free Infrastructure | **₹ 0.00 / month** | No | Instant zero-fee UPI QR payments via standard bank handles |
| **Resend** | Freemium | **₹ 0.00 / month** (Free tier: up to 3,000 emails/mo) | No (within limits) | Official transactional email (invoices, receipts, verification links) |
| **Meta WhatsApp Cloud API** | Usage-Based | **₹ 0.12 – ₹ 0.35** per marketing/service conversation | Yes (Pay-as-you-go) | WhatsApp OTP login, PDF tax invoices, client receipt delivery |
| **MSG91** | Usage-Based | **~₹ 0.15 – ₹ 0.25** per SMS OTP | Yes (Prepaid) | Indian DLT-compliant SMS OTP verification & WhatsApp failover |
| **Google Workspace (Sheets)** | Free API / Workspace | **₹ 0.00 / month** (Apps Script webhook execution) | No additional fee | Instant web lead synchronization to corporate sales spreadsheets |
| **Google News RSS** | Free Public Feed | **₹ 0.00 / month** | No | Real-time CBDT, GST, and MCA tax compliance headline updates |
| **Google Fonts** | Free CDN | **₹ 0.00 / month** | No | Typography font delivery across all web interfaces |
| **Cloudflare** | Free (cdnjs / Tunnels) | **₹ 0.00 / month** (Public cdnjs / Free Tunnels) | No | Delivery of FontAwesome, GSAP, jsPDF; developer tunnel ingress |
| **n8n** | Free Self-Hosted / SaaS | **₹ 0.00** (Self-hosted) or ~$20/mo (Cloud) | Variable | Workflow orchestration (leads, image compression, support ticketing) |
| **GoQR.me API** | Free Public API | **₹ 0.00 / month** | No | Dynamic UPI QR code image rendering in mobile app screens |
| **Unsplash** | Free Public CDN | **₹ 0.00 / month** | No | Stock photo assets in mobile UI preview screens |
| **Anthropic API** | Usage-Based | **Pay-as-you-go** (decrypted per tenant in WACRM) | Yes (Usage) | AI-drafted responses in WhatsApp CRM |
| **Groq Cloud** | Freemium / Usage | **Free Tier / Low-cost usage** | Minimal | High-speed LLM failover if OpenAI is unavailable |
| **AWS S3 / Bunny.net** | Usage-Based (Standby) | **₹ 0.00 / month** (Currently dormant/unconfigured) | No (Dormant) | Standby object storage alternatives |
| **Sentry** | Freemium (Standby) | **₹ 0.00 / month** (Developer Free Tier) | No (Dormant) | Backend exception monitoring |
| **Render.com** | Subscription (Roadmap) | **$7.00 / ₹ 694/mo** (Budget Option B proposal) | Optional | Proposed 24/7 background WhatsApp gateway server |

---

## 3. Operational Dependencies & System Criticality Matrix

Every platform is classified into three operational criticality tiers:
- **TIER 1: SYSTEM CRITICAL (P0)** — Outage halts core business, user logins, filings, or payments immediately.
- **TIER 2: OPERATIONAL WORKFLOW (P1)** — Outage impairs auxiliary workflows (AI answers, leads, notifications) without halting core transactions.
- **TIER 3: ANCILLARY / NON-CRITICAL (P2)** — Outage causes cosmetic degradation or affects development/failover paths only.

```mermaid
graph TD
    subgraph P0_Critical ["TIER 1: SYSTEM CRITICAL (P0)"]
        T1_Vercel["Vercel (Hosting & Compute)"]
        T1_Supabase["Supabase (Database, Auth, Storage)"]
        T1_Cashfree["Cashfree (Payment Gateway)"]
    end

    subgraph P1_Operational ["TIER 2: OPERATIONAL WORKFLOW (P1)"]
        T2_OpenAI["OpenAI (FinBot & Document OCR)"]
        T2_Resend["Resend (Invoices & Password Resets)"]
        T2_Meta["Meta WhatsApp (Invoices & OTPs)"]
        T2_MSG91["MSG91 (SMS OTP Failover)"]
        T2_Sheets["Google Sheets (Lead Capture)"]
    end

    subgraph P2_Ancillary ["TIER 3: ANCILLARY & FAILOVER (P2)"]
        T3_Groq["Groq / Ollama (AI Failover)"]
        T3_News["Google News RSS (News Feed)"]
        T3_n8n["n8n (Background Automation)"]
        T3_Cloudflare["Cloudflare (cdnjs & Tunnels)"]
        T3_QR["GoQR.me / Unsplash (Mobile Assets)"]
    end
```

---

## 4. Failure Impact Analysis & Fallback Alternatives

### 4.1 Tier 1: System-Critical Platforms (P0)

#### 1. Vercel (Edge Hosting & Serverless Compute)
- **Criticality:** **TIER 1 — P0 (CRITICAL)**
- **Dependent Workflows:** Entire public website, client portal, admin dashboard, serverless API routes, and scheduled cron jobs.
- **Failure Impact:** Total platform outage. Clients and kiosk operators cannot access dashboards, submit filings, or trigger payments.
- **Current Fallback in Codebase:** None active. In an extended outage, frontend can be statically deployed to Cloudflare Pages, Netlify, or AWS S3/CloudFront; APIs require Node.js container hosting.
- **Mitigation:** Vercel Pro provides 99.99% availability SLA with dual Indian edge server locations in Mumbai and Delhi.

#### 2. Supabase (Managed PostgreSQL Database, Auth, Storage)
- **Criticality:** **TIER 1 — P0 (CRITICAL)**
- **Dependent Workflows:** User authentication, role verification, client records, service request status, invoice storage, and document vault.
- **Failure Impact:** Catastrophic platform paralysis. Users cannot log in; existing sessions fail RLS authorization; document downloads break.
- **Free-Tier Auto-Sleep Risk:** On the free tier, Supabase pauses projects after 7 days of inactivity. Upgrading to **Supabase Pro ($25/mo)** is essential for 24/7 continuous operations, daily automated snapshots, and 7-day point-in-time recovery (PITR).
- **Current Fallback in Codebase:** The codebase contains dormant S3 (`s3.ts`) and Bunny.net (`bunny.ts`) storage clients, but database queries require the PostgreSQL engine.
- **Mitigation:** Upgrade to Supabase Pro per Board Resolution Option B.

#### 3. Cashfree Payments (Payment Gateway & Payouts)
- **Criticality:** **TIER 1 — P0 (CRITICAL)**
- **Dependent Workflows:** Online tax service invoice settlement, dynamic UPI QR checkout, agent wallet withdrawal disbursement.
- **Failure Impact:** Clients cannot complete online payments to advance their service requests from `PAYMENT_PENDING` to `PROCESSING`.
- **Current Fallback in Codebase:**  
  1. **Direct UPI QR Fallback:** If Cashfree API fails, the portal formats an offline NPCI UPI Intent URL (`upi://pay?pa=...`) allowing clients to transfer directly to the corporate bank VPA (`BUSINESS_UPI_ID`).  
  2. **Manual Staff Reconciliation:** Administrators can verify bank credits and record payments manually in the dashboard ledger.  
  3. *Note on PayU:* PayU routes return HTTP 410 Gone and **cannot** be used as an automatic failover without reimplementing PayU credentials.

---

### 4.2 Tier 2: Operational Workflow Platforms (P1)

#### 4. OpenAI (FinBot Copilot & Universal Document OCR)
- **Criticality:** **TIER 2 — P1 (OPERATIONAL)**
- **Dependent Workflows:** Staff AI assistant, Form 16 / PAN / Aadhaar automated document extraction.
- **Failure Impact:** FinBot stops answering open-ended queries. Document uploads require manual data entry by human staff.
- **Current Fallback in Codebase:**  
  1. **Non-LLM Interceptor:** FinBot routes common deterministic queries (dues, wallet balance, pending requests) directly to SQL templates without calling OpenAI.  
  2. **Groq LPU Failover:** `agent.js` automatically falls back to Groq (`llama-3.3-70b-versatile`) if `GROQ_API_KEY` is configured.  
  3. **Secondary Regex OCR:** `doc_engine.js` runs a local secondary regex extractor if the Vision API errors.

#### 5. Resend (Transactional Email)
- **Criticality:** **TIER 2 — P1 (OPERATIONAL)**
- **Dependent Workflows:** Dispatch of invoice PDFs, payment receipts, email verification links, and password recovery tokens.
- **Failure Impact:** Email notifications are not received. Customers do not receive PDF receipts via email.
- **Current Fallback in Codebase:**  
  - **Durable Outbox Queue:** The system writes all email requests to `portal_email_outbox`. If Resend fails, jobs remain in `pending` state and retry exponentially (`60000 * 2^attempts`) without losing data.  
  - **Omnichannel Delivery:** Invoices and receipts are simultaneously dispatched over WhatsApp via Meta Cloud API.

#### 6. Meta WhatsApp Cloud API & MSG91
- **Criticality:** **TIER 2 — P1 (OPERATIONAL)**
- **Dependent Workflows:** Mobile login OTPs, instant WhatsApp invoice delivery, callback alerts to advisors.
- **Failure Impact:** WhatsApp notifications fail.
- **Current Fallback in Codebase:**  
  - If WhatsApp OTP fails, `backend/src/.../auth.ts` automatically fails over to **MSG91 SMS OTP** across Indian telecom networks.  
  - `notification-jobs.js` handles email and WhatsApp independently: failure in one channel never blocks the other.

#### 7. Google Workspace / Google Sheets
- **Criticality:** **TIER 2 — P1 (OPERATIONAL)**
- **Dependent Workflows:** Instant synchronization of public web consultation requests to corporate spreadsheets.
- **Failure Impact:** Consultation requests fail to append to Google Sheets.
- **Current Fallback in Codebase:**  
  - **Durable PostgreSQL Claim:** `api/callback.js` logs every lead into `callback_requests` in Supabase. If the Google Apps Script webhook fails or times out (12s limit), the durable database record ensures zero data loss, allowing manual export or background retry.

---

### 4.3 Tier 3: Ancillary Platforms (P2)

#### 8. Google News RSS Feed
- **Criticality:** **TIER 3 — P2 (ANCILLARY)**
- **Dependent Workflows:** Latest tax & CBDT headlines on the client dashboard.
- **Failure Impact:** News section displays cached articles or official static fallback links (`incometax.gov.in`, `gstcouncil.gov.in`).
- **Current Fallback in Codebase:** Hardcoded fallback array in `api/tax-news.js`. Zero business impact.

#### 9. GoQR.me & Unsplash CDN
- **Criticality:** **TIER 3 — P2 (ANCILLARY)**
- **Dependent Workflows:** Dynamic QR image rendering and preview avatars in mobile application screens.
- **Failure Impact:** Mobile preview displays placeholder icons; QR codes fall back to offline SVG generation. Zero financial impact.

---

## 5. Strategic Cost & Infrastructure Recommendations

1. **Execute Board Resolution Option B (Upgrade to Supabase Pro):**  
   At **$25.00/month (₹ 2,478/mo)**, upgrading Supabase is the single most critical investment. It permanently prevents 7-day auto-sleep, enables daily automated database backups with 7-day point-in-time recovery (PITR), and guarantees compliance with DPDPA 2023 financial storage standards.
2. **Maintain Strict OpenAI Prepaid Quota Capping:**  
   Retain the current manual credit recharge model (~₹500/month for ~10,000 queries) to prevent runaway billing while delivering junior-CA support capabilities.
3. **Formalize GST Input Tax Credit (ITC) Reclaim:**  
   All USD cloud subscriptions (Vercel, OpenAI, Supabase) billed via corporate credit cards are eligible for **18% GST refund via Reverse Charge Mechanism (RCM)** under the registered corporate GSTIN, reducing net effective cloud costs by ~₹876/month.
4. **Purge Dormant S3 SDK Dependencies:**  
   Retain Bunny.net as a documented alternative while removing unused AWS S3 dependencies from the Fastify backend to optimize memory and cold-start latency.

