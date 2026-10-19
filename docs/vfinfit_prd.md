# vFINFIT — Product Requirements Document (PRD)

**Version:** 2.4.0 (Production Release)  
**Status:** Approved for Production  
**Date:** September 2026  
**Author / Lead:** Variz Singh (Founding Team & Product Lead)  
**Entity:** vFINFIT Financial Technologies Pvt. Ltd. (CIN: U72900BR2025PTC070100)  

---

## PAGE 1: Document Metadata, Executive Summary & Problem-Solution

### 1. Document Metadata & Governance
| Metadata Field | Specification |
| :--- | :--- |
| **Project Title** | **vFINFIT Core OS** (Virtual Financial Fitness & Compliance Ecosystem) |
| **Document Version** | `2.4.0` (Production Master) |
| **Product Lead** | Variz Singh (Founding Team & Product Lead) |
| **Release Date** | September 2026 |
| **Target Platforms** | Modern Web App (React + Vite), PWA, Android Native APK, Assisted Kiosks |
| **Target Geographies** | India (Tier 1 Metros & Tier 2/3 Rural Hubs, starting with Bihar) |
| **Production URL** | `https://www.vfinfit.com` |
| **Corporate Entity** | vFINFIT Financial Technologies Private Limited |

#### Key Stakeholders & Steering Committee
- **Board & Leadership (CFO, Executive Directors):** Overall company roadmap, unit economics, statutory compliance, and investor reporting.
- **Product & Engineering (Variz Singh & Core Devs):** System architecture, Cashfree PG integration, 4-tier RBAC, mobile app, UI performance.
- **Compliance Operations (Lead CAs & CS Partners):** Tax filing accuracy, notice mitigation, SLA standards for ITR, GST, and corporate audits.
- **Franchise & Kiosk Field (Regional Partners, Bihar):** Assisted merchant intake, customer KYC verification, and local cash-to-digital facilitation.

---

### 2. Executive Summary
**vFINFIT** is a full-stack financial technology ecosystem engineered to make tax filing, GST compliance, accounting, and business advisory fast, transparent, and accessible across Bharat. By combining a direct-to-consumer client portal with localized rural assisted kiosks, automated billing via Cashfree, and conversational AI assistance ("Mr. Finfit"), vFINFIT eliminates bureaucratic opacity for 63M+ Indian micro-enterprises and individual taxpayers.

---

### 3. Problem-Solution Framework
#### The Core Problem in Bharat
1. **Fragmented & Opaque CAs:** Independent tax consultants charge unpredictable fees with zero SLA tracking and manual paper chasing.
2. **Bharat Digital Divide:** Tier 2/3 shopkeepers and farmers cannot navigate complex English-only web software without local human assistance.
3. **Notice Anxiety & Penalties:** Late GST-1/3B filings and miscalculated advance taxes lead to heavy statutory interest and bank account freezes.

#### The vFINFIT Strategic Solution
1. **Hybrid Phygital Model:** Self-serve web/mobile apps for digital natives plus assisted kiosk terminals for rural walk-in merchants.
2. **Integrated Payment Gateway:** Cashfree API for instant UPI (QR, PhonePe, GPay), Cards, and Net Banking with zero manual receipt chasing.
3. **Guaranteed SLAs & CA Verification:** All applications vetted by certified tax professionals within strict 48–72 hour operational windows.

---

## PAGE 2: Target Market & User Personas

### 1. User Segmentation Strategy
vFINFIT divides its audience into four distinct cohorts to address the full spectrum of Indian tax compliance—from urban salaried gig workers seeking zero-effort ITR refunds, to regional retail traders who require structured bookkeeping, rural merchants needing physical assisted guidance, and internal operations staff managing regulatory compliance.

---

### 2. Detailed User Personas

#### Persona 1: Sunil Sharma · 29, Patna (Salaried IT Professional & Gig Worker)
- **Core Needs & Objectives:** Fast Form-16 upload, automated regime comparison (Old vs. New), maximization of HRA/80C tax deductions, and rapid refund tracking.
- **Critical Pain Points:** Fear of automated IT Department notices; taking time off work to visit a physical CA office; complex filing jargon.
- **Behavior & Tech Preferences:** Mobile-first smartphone user; pays exclusively via UPI (GPay/PhonePe); expects immediate WhatsApp confirmation receipts.

#### Persona 2: Priya Gupta · 41, Muzaffarpur (Proprietor, Regional Garments Distribution)
- **Core Needs & Objectives:** Timely monthly GSTR-1 and GSTR-3B filings, annual GST audit reconciliation, supplier invoice generation, bookkeeping.
- **Critical Pain Points:** Heavy daily late fines (₹50/day) on GST delays; supplier input tax credit (ITC) mismatches; lost physical bills.
- **Behavior & Tech Preferences:** Uses desktop web and WhatsApp; seeks predictable monthly billing with downloadable GST tax invoices for business expense.

#### Persona 3: Ramesh Kumar · 34, Gaya (Village Franchise Partner & Kiosk Operator)
- **Core Needs & Objectives:** Assisted onboarding interface for walk-in shopkeepers, cash-to-digital facilitation, transparent commission tracking.
- **Critical Pain Points:** Walk-in clients lack digital literacy and email accounts; high customer skepticism without branded physical trust tokens.
- **Behavior & Tech Preferences:** Operates Windows PC + document flatbed scanner; requires high-contrast assisted kiosk workspace with bulk lead logs.

#### Persona 4: Ananya Verma · 38, Corporate Office (Super Admin & Chief Compliance Officer)
- **Core Needs & Objectives:** 360° visibility over daily filings, staff workload allocation, user impersonation for live support, revenue analytics.
- **Critical Pain Points:** Operational bottlenecks when assigning unvetted tax documents; compliance exposure from untracked staff interactions.
- **Behavior & Tech Preferences:** Power desktop dual-monitor user; relies on role-based access control (RBAC), multi-factor auth (MFA), and audit trails.

---

## PAGE 3: User Stories & Lifecycle Workflows

### 1. The End-to-End Customer Lifecycle Journey
1. **Intake & Authentication:** User authenticates via OTP / Google; selects service package (e.g. Salaried ITR or GST Registration).
2. **Compliance Vault Upload:** Secure drag-and-drop upload of PAN, Aadhaar, Form 16, Bank Statements with automated OCR parsing.
3. **Cashfree Checkout:** One-click Cashfree checkout via dynamic UPI QR, PhonePe, Cards; instant receipt delivery via WhatsApp and Email.
4. **CA Verification & Filing:** Verified CA processes computation; uploads signed ITR-V ack; client receives final deliverable in vault.

---

### 2. Core User Stories & Acceptance Criteria
| Actor Role | User Story Description | Acceptance Criteria | Priority |
| :--- | :--- | :--- | :--- |
| **Client** | As a client, I want to sign in with passwordless OTP or Google OAuth so that I access my compliance vault instantly. | Zero friction sign-in; automatic session token issuance; instant redirect to `/client` with active request timeline. | **P0 · Critical** |
| **Client** | As a client, I want to view my invoice balance and click 'Pay via Cashfree' so that I can pay via UPI without delays. | Cashfree PG initializes with order amount; dynamic QR code and UPI intent work; instant receipt emailed upon webhook confirmation. | **P0 · Critical** |
| **Taxpayer** | As a taxpayer, I want to chat with "Mr. Finfit" AI assistant so that I understand tax regime deductions in plain language. | AI provides grounded answers on 80C/80D deductions, compares Old vs. New tax slabs, and pre-fills service request intake. | **P1 · High** |
| **Kiosk Agent** | As a rural kiosk agent, I want to register walk-in clients and attach scanned documents so that they can file taxes offline. | Agent submits applications from `/kiosk`, records offline cash fees, and monitors commission earnings in the ledger. | **P0 · Critical** |
| **Compliance Staff** | As a compliance officer, I want a queue of assigned applications with status controls so that I can deliver filings on time. | Transition state from `PROCESSING` to `COMPLETED`; attach official filing acknowledgement; automated client notification. | **P0 · Critical** |
| **Administrator** | As an administrator, I want to impersonate client or kiosk accounts so that I can provide guided support during phone calls. | One-click secure workspace switch without user password; persistent top banner indicating impersonation; fully audited in DB. | **P1 · High** |

---

### 3. Edge Cases & Exception Handling
- **Payment Gateway Drop-offs:** If a user drops out of Cashfree checkout, the order remains in `PAYMENT_PENDING`. The client can re-trigger checkout anytime without re-entering application details, and webhooks reconcile delayed bank approvals.
- **Document Deficiencies & Notices:** If uploaded documents are blurry or incomplete, staff can change status to `DOCUMENTS_REQUIRED` with an itemized checklist, triggering an automated WhatsApp and Email alert with a direct upload link.

---

## PAGE 4: Functional Modules & Technical Architecture

### 1. Functional Module Specifications
1. **Authentication & RBAC Gatekeeper:** Segregated login for 4 roles: Client (`/client`), Kiosk (`/kiosk`), Employee (`/employee`), Admin (`/admin`). Supabase Auth JWT + custom session middleware in `auth.js`. Secure HTTP-only cookies with Bearer token fallback.
2. **Client Compliance Vault:** End-to-end document repository with categorization (PAN, Aadhaar, Balance Sheets, Invoices). Drag-and-drop file uploader with automated virus scanning. Supabase Storage buckets with Row-Level Security (RLS).
3. **Cashfree Billing Engine:** Creation of server-verified Cashfree payment sessions via `POST /api/cashfree/simple-order`. Seamless client checkout (UPI QR, GPay, PhonePe, Cards, NetBanking). Webhook listener at `/api/cashfree/webhook` verifying HMAC SHA-256 signatures.
4. **Assisted Kiosk Engine:** Sub-agent workstation for rural kiosks. Walk-in client profiling, lead intake, offline cash recording, automated commission ledger calculation in PostgreSQL.
5. **Omnichannel Comms Hub:** Automated transactional delivery for Account Welcome, OTPs, Invoices, Payment Receipts, and Application Status Updates via Resend REST API + Meta WhatsApp Cloud API (`15559710155`) + MSG91 SMS fallback.
6. **Mr. Finfit AI Assistant:** 24/7 conversational tax bot for instant regime calculation, deduction discovery (80C, 80D), and intake pre-qualification powered by OpenAI GPT-4o-mini with domain-specific tax prompt grounding.

---

### 2. Technology Stack & Infrastructure
- **Frontend Architecture:** React 18 + Vite, Vanilla CSS Design System + Tailwind CSS, Plus Jakarta Sans, Inter, IBM Plex Mono, GSAP 3.12, Cashfree JS SDK v3.
- **API & Compute Tier:** Node.js 20 LTS (Express 4/5), Vercel Edge Serverless Functions, Central Role RBAC Middleware, Sentry Monitoring.
- **Database & Storage:** PostgreSQL 15 on Supabase, Row-Level Security (RLS), Encrypted Object Storage.
- **Third-Party Integrations:** Cashfree PG (Production), Resend Email, Meta WhatsApp Cloud API.

---

### 3. Non-Functional Specifications (NFRs)
- **Performance & Latency:** Sub-500ms p95 latency for authentication, requests, and dashboard rendering; sub-1.2s serverless cold starts; core bundle gzipped <150kB.
- **Peak Throughput:** Tested to sustain 5,000 concurrent active users during peak July ITR filing deadlines.
- **Security & Privacy:** End-to-end TLS 1.3 in transit; AES-256 for stored financial documents and PANs; full PCI-DSS Level 1 compliance via Cashfree hosted checkout; strict compliance with India's DPDP Act.
- **Audit Logging:** Immutable tamper-evident audit records in `portal_audit_events` for all administrative actions and impersonation sessions.

---

## PAGE 5: Project Management, Metrics & Roadmap

### 1. Target Key Performance Indicators (KPIs)
| Metric Category | Target Objective | Measurement Instrument & Tracking Cadence |
| :--- | :--- | :--- |
| **User Acquisition & Reach** | 50,000 active clients; 250 rural franchise kiosks in Bihar. | Supabase `user` and `kiosk` registrations; tracked weekly in Executive Dashboard. |
| **Operational Turnaround (TAT)** | 85% of standard ITR & GST filings completed in <48 hrs. | Automated delta calculation between `SUBMITTED` and `COMPLETED` timestamps. |
| **Payment Conversion** | Zero drop-off on invoice settlement; <1% disputed charges. | Cashfree PG webhook telemetry (success vs. dropped orders); daily automated finance reports. |
| **Customer Retention** | >70% year-on-year renewal on annual accounting retainers. | Cohort retention tracking in client billing ledger; automated renewal reminders via WhatsApp. |

---

### 2. High-Level Engineering & Business Roadmap
- **Phase 1: Platform Foundation & MVP (Completed · Q3 2026)**
  - Unified React web application, Supabase PostgreSQL with 4-tier RBAC, Cashfree Payment Gateway V3 integration, Resend transactional email pipeline.
- **Phase 2: Assisted Kiosks & Automation (Current Execution · Q4 2026)**
  - Full rollout of rural Kiosk agent portal, Meta WhatsApp Cloud API automated receipts, staff deliverable workflow, live administrative impersonation.
- **Phase 3: Native Mobile & AI Document OCR (Upcoming Milestone · Q1 2027)**
  - Production release of native Android Flutter app (`vfinfit-release.apk`) on Google Play, automated Form-16 OCR data extraction, dynamic tax regime planner.
- **Phase 4: B2B Payroll & Embedded Credit (Future Vision · Q2 2027)**
  - Micro-business payroll & automated TDS computation, TRACES government integration, banking partner APIs for working capital MSME credit lines.

---

### 3. Risk Management & Mitigation Strategy
| Identified Risk Factor | Impact Level | Proactive Engineering & Operational Mitigation |
| :--- | :--- | :--- |
| **Government Portal Downtime** | **High** | Asynchronous filing queue with automatic retry workers and offline state preservation so clients are never blocked. |
| **Payment Gateway Failure** | **Medium** | Dual payment fallback (Cashfree PG primary + dynamic UPI QR code generator for direct bank VPA collections). |
| **Rural Connectivity Issues** | **Medium** | PWA offline caching on Kiosk terminals; local SQLite temporary storage with automatic sync on network reconnection. |

---

### 4. Document Approval & Formal Sign-Off
- **Product Lead:** Variz Singh — **Approved** (19 September 2026)
- **Engineering Lead:** Technical Operations Board — **Approved** (19 September 2026)
- **Chief Compliance Officer:** Lead Chartered Accountant — **Approved** (19 September 2026)
