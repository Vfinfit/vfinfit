---
title: "Research & Development Report"
company: "Finfit (FINT FIT TAXEX TAX SOLUTION OPC PVT LTD)"
version: "1.0 (Draft)"
status: "Draft — pending leadership review"
date: "August 3, 2026"
prepared_by: "Finfit Engineering / R&D Documentation"
approved_by: "Farid Akhtar, Founder & CEO (pending sign-off)"
classification: "Internal — Confidential"
---

# FINFIT
## Research & Development Report

| | |
|---|---|
| **Document Title** | Research & Development Report |
| **Company** | Finfit (registered as FINT FIT TAXEX TAX SOLUTION OPC PVT LTD) |
| **Version** | 1.0 (Draft) |
| **Date** | August 3, 2026 |
| **Prepared By** | Finfit Engineering / R&D Documentation |
| **Approved By** | Farid Akhtar, Founder & CEO *(pending sign-off)* |
| **Classification** | Internal — Confidential |
| **Distribution** | Leadership team only, until approved |

> **Note on sourcing.** Every technical, architectural, and product claim in this report is drawn directly from the live Finfit codebase, production database, deployed infrastructure, and the company's own printed service brochure — not estimated or generalized from industry norms. Business, financial, staffing, and strategic figures that are not yet documented anywhere in the company's systems are marked **TBD — requires input from [role]** rather than invented. A consolidated list of every such gap appears in the covering message that accompanies this report, so it can be worked through with the CEO, CTO, and CFO in one pass.

---

## Table of Contents

1. Executive Summary
2. Company Overview
3. Organizational Structure & Leadership Roles
4. Services Offered
5. Technical Methodology
6. Employee Management
7. Work Time Management
8. Client Communication Guidelines
9. Operational Workflow: Normal Days vs. ITR Filing Season
10. R&D Activities & Innovation Pipeline
11. Growth Strategy & Metrics
12. Risk Assessment
13. Financial Overview (R&D-Relevant)
14. Strategic Plans
15. Client FAQ
16. Appendices
17. Summary for Leadership

---

## 1. Executive Summary

Finfit is a fintech company operating under the brand **Mr. Finfit** ("Finance Fit. Business Hit."), registered as **FINT FIT TAXEX TAX SOLUTION OPC PVT LTD** — a One Person Company Private Limited under the Indian Companies Act. The company delivers tax, GST, and business-compliance services to individual taxpayers and MSME/business owners through a combination of in-person consultancy, a network of local kiosk agents, and a digital dashboard platform.

The centerpiece of Finfit's technology investment is **FinBot**, an AI assistant embedded directly in the company's operational dashboard. FinBot answers staff questions about clients, filings, dues, and revenue by querying live production data rather than static or pre-canned responses, and is backed by OpenAI's `gpt-4o-mini` model in production today. Alongside FinBot, Finfit operates a role-based dashboard (Admin, Kiosk/Agent, Customer) covering client onboarding, service-request approval, document handling, invoicing, and a commission-based payout system for its kiosk network.

**Current stage.** The platform is live and operational: staff and kiosk agents use the dashboard daily, service requests flow through an approval pipeline, and transactional email (invoices, approval/rejection notices, payment receipts, OTP) is dispatched through a dedicated backend service. A formal disclosure of company stage (bootstrapped / pre-seed / seed / revenue-generating), founding date, and headcount is **TBD — requires input from CEO**, as these have not been documented in any system this report draws from.

**Headline achievements to date** include: a working, live AI assistant answering real operational queries; a functioning kiosk/agent commission network with automated payout tracking; a 31-service catalogue spanning individual and business compliance needs, digitized from the company's official brochure; and a security and data-integrity hardening pass (detailed in Sections 5 and 10) that closed several data-exposure and fabricated-data defects across the platform.

**Purpose of this report.** This document consolidates Finfit's product, technical, operational, and strategic position into a single internal reference for the CEO and leadership team. It is intended to (a) give an accurate, evidence-based picture of what has actually been built and how it works, (b) surface known gaps and risks before they become incidents, and (c) serve as the factual foundation for upcoming strategic decisions — hiring, fundraising, pricing, and kiosk expansion — each of which currently depends on information only the CEO, CTO, and CFO can supply.

---

## 2. Company Overview

### 2.1 Vision & Mission

Finfit's stated mission, per its own branding, is **"Finance Fit. Business Hit."** — positioning the company as a one-stop shop that makes individuals and small businesses financially compliant and operationally healthy simultaneously. The public-facing tagline "Complete Financial & Tax Solutions Under One Roof" reflects a horizontal-breadth strategy: rather than specializing in one compliance area, Finfit bundles income tax, GST, company registration, bookkeeping, and advisory services under a single provider relationship.

A formally board-approved vision/mission statement beyond this branding is **TBD — requires input from CEO**.

### 2.2 Founding Story / Problem Origin

Finfit addresses a well-documented gap in how small taxpayers and MSMEs in tier-2/tier-3 India access compliance services: individual CAs and accounting firms are often booked solid during filing season, difficult to reach outside major cities, and expensive relative to the transaction size of a salaried individual's ITR or a small shop's GST return. Finfit's model — a central compliance team supported by a network of local, commission-incentivized kiosk agents plus a dashboard that gives clients real-time visibility into their filing status and dues — is structured specifically to solve for *reach* (agents can serve walk-in clients without smartphone or digital literacy) and *transparency* (clients otherwise get no visibility into where their filing stands until it's done).

The specific founding narrative, date, and originating incident are **TBD — requires input from CEO**.

### 2.3 Market Positioning

Finfit competes indirectly with two categories of player:

| Competitor Type | Examples | How Finfit Differs |
|---|---|---|
| DIY tax/GST software | ClearTax, Zoho Books, TallyPrime | Finfit is service-led, not self-serve software — a human (staff or kiosk agent) handles the filing, not the client themselves |
| Traditional CA firms | Local/independent CAs | Finfit adds a digital dashboard, live status tracking, and a distributed kiosk network for physical reach that a single-practitioner CA firm cannot match |

Finfit's structural differentiator is **breadth of physical reach combined with digital operations**: a client without a smartphone or reliable internet can still be served, in person, by a local kiosk agent, while the underlying case is tracked in the same system a fully digital customer sees on the dashboard. This is a genuine product capability today (Section 4), not aspirational.

A rigorous head-to-head feature/pricing comparison against named competitors is **TBD — requires input from CEO/Product**, as no such competitive teardown exists in company systems today.

### 2.4 Target Market & Customer Segments

Per Finfit's own published service brochure, the company organizes its offering around two primary segments:

- **Individuals (Personal Taxpayers)** — salaried employees, freelancers, and individuals needing ITR filing, tax planning, PAN services, TDS refunds, and related personal compliance.
- **MSME & Business Owners** — proprietorships, partnerships, and companies needing GST registration/returns, incorporation, bookkeeping, ROC compliance, payroll, and related business compliance.

A third, smaller category — **Value-Added / Special Services** (trademark registration, DPR/project reports, loan assistance, document drafting) — serves both segments as an upsell layer rather than a standalone target market.

Whether Finfit additionally targets CA/accounting *firms* as B2B customers (as opposed to individuals/MSMEs as end clients) is **TBD — requires input from CEO/Sales**.

### 2.5 Business Model

The platform's data model supports **per-service transactional billing** — each service request carries its own fee, invoice, and payment record, and kiosk agents earn a commission per completed transaction rather than a flat salary or subscription share. This is consistent with a **per-filing / per-service fee model**, not a recurring subscription model, based on how the system is built today.

Whether a subscription or retainer tier exists or is planned for repeat/business clients is **TBD — requires input from CEO/CFO**. Notably, the platform's live pricing table (`service_pricing`) currently holds no active price records for any of the 31 catalogued services — meaning **no service currently has a published, systemized price**, and every client-facing quote today is generated manually by staff. This is flagged again in Sections 5.5, 13, and 14.2 as it affects both the invoicing workflow and any public pricing communication.

---

## 3. Organizational Structure & Leadership Roles

### 3.1 Org Chart

The system's access-control model recognizes three roles — **ADMIN**, **AGENT** (kiosk operator), and **CUSTOMER** — enforced server-side via database row-level security, not merely by which login screen was used. This gives a reliable, if partial, picture of the organization's actual shape:

| Level | Role in System | Function |
|---|---|---|
| Leadership | ADMIN (Founder & CEO — Farid Akhtar) | Full platform access: approves/rejects every service request, manages the customer directory, kiosk network, service catalogue, and staff/role assignments |
| Leadership / Staff | ADMIN (additional accounts) | The system currently has more than one ADMIN-level account beyond the CEO's, indicating a small core team beyond a single founder. Specific titles, reporting lines, and functions for these accounts are **TBD — requires input from CEO** |
| Field / Franchise | AGENT (Kiosk Workstation operators) | Operate a "Kiosk" — a dedicated login that lets a local agent onboard walk-in clients, submit service requests on their behalf, and earn commission on approved work |
| End users | CUSTOMER | Individuals/businesses whose filings and dues are tracked; can view their own status but cannot act on other clients' data |

A named, board-approved org chart (specific individuals, titles, and reporting lines beyond the CEO) is **TBD — requires input from CEO**. This report deliberately does not assign invented titles to any individual beyond the CEO, whose role is confirmed by the company's own public brochure.

### 3.2 Role of CEO

Farid Akhtar is confirmed, via Finfit's own published brochure, as **Founder & CEO of Mr. Finfit**. Within the live system, the CEO's account holds full ADMIN privileges — the highest access tier in the platform, with unrestricted ability to approve/reject client work, manage staff and kiosk accounts, and control the service catalogue.

Beyond system access, the CEO's responsibilities — strategic direction, fundraising, external partnerships, and final decision authority — are standard for a founder-led company at this stage, but a formal, written delegation of authority (what specifically requires CEO sign-off vs. what staff can decide independently) is **TBD — requires input from CEO**.

### 3.3 Role of CTO

**No CTO has been confirmed to exist as a distinct role at Finfit today.** The system shows a single ADMIN account tier with no technical-vs-business split in permissions, which is typical of an early-stage company where the founder or a small technical team handles architecture decisions directly.

If a CTO exists or is planned, their scope would reasonably include: ownership of the two active backend services (Section 5.1), the choice of LLM provider for FinBot (currently OpenAI, with Groq and a local Ollama model as configured fallbacks), data security and RLS policy governance (Section 5.3), and technical hiring. **Confirm with CEO whether this role exists today, is held informally by someone, or is planned — and at what stage.**

### 3.4 Role of CFO

**No CFO has been confirmed to exist as a distinct role at Finfit today.** There is no finance-specific access tier in the platform separate from ADMIN, and — notably — the service catalogue currently has **no active prices configured anywhere in the system** (Section 2.5, Section 13), which is consistent with pricing strategy not yet being owned by a dedicated finance function.

If/when a CFO role exists or is created, immediate first-quarter priorities driven directly by what this audit found would include: (1) setting and loading real prices into `service_pricing` for all 31 services, (2) defining the kiosk commission structure formally (the system currently defaults to a 10% primary / 5% secondary referral split — Section 14.4 — which should be confirmed as intentional company policy), and (3) establishing R&D/infrastructure budget tracking (Section 13). **Confirm with CEO/CFO.**

### 3.5 Other Key Roles

- **Product** — No dedicated product-management tooling or backlog was found in company systems; product decisions appear to flow through the same ADMIN/engineering channel. **Not yet confirmed as a distinct role — TBD.**
- **Client Success / Support** — The AGENT (kiosk) role functions as a distributed, commission-incentivized client-success layer for walk-in/local clients. Whether a separate, salaried client-support function exists for digital-only customers is **TBD — requires input from CEO/Ops**.
- **Compliance Officer** — Given the regulated nature of tax/GST advisory, a dedicated compliance function would be expected as the company scales, but none is evidenced in current systems. **Not yet hired — confirm planned stage with CEO.**
- **Sales** — No CRM or sales-pipeline tooling was found. Client acquisition today appears to run through kiosk agents (a de facto field-sales channel) and the public website's application form. A dedicated sales role is **TBD — requires input from CEO**.

---

## 4. Services Offered

Finfit's service catalogue was digitized this cycle from the company's official printed brochure into the platform's live `service` database table, replacing a smaller, partially-hardcoded list that existed across three different surfaces (public website, client portal, admin panel) with three different sets of prices. All three surfaces now read from one shared catalogue of **31 active services** across three categories. Prices are not yet loaded for any service (Section 2.5) — every card in the catalogue currently displays "On request" / "No price set" rather than a number, and this is accurate to the system's actual state rather than a display bug.

| Category | Services (count) | Examples |
|---|---|---|
| For Individuals (Personal Taxpayers) | 10 | Income Tax Return (ITR) Filing, Tax Planning & Savings, PAN Card Services, TDS Refund Assistance, Capital Gain Calculation, Income Tax Notice Handling |
| For MSME & Business Owners | 13 | GST Registration & Returns, Company/LLP/OPC Registration, MSME/Udyam Registration, Book-Keeping & Accounting, ROC Compliance & Annual Filing, Payroll Management, Import Export Code (IEC) |
| Value Added / Special Services | 8 | Digital Signature (DSC), Trademark Registration, Startup Consultation, Project Report (DPR), Loan Assistance, Document Drafting |

**Core platform capabilities**, all live in production today:

- **Client & filing management dashboard** — Overview, Service Requests (pending/approved/rejected), Customer Directory, Kiosk Network, Revenue reporting, and a Notifications feed, role-gated by ADMIN/AGENT/CUSTOMER. *Status: Live.*
- **FinBot AI assistant** — chat-based query resolution against live operational data (clients, filings, dues, revenue, kiosks, wallet balances). *Status: Live, staff-only (ADMIN/AGENT).*
- **Kiosk / Agent network** — a distributed, commission-earning field-service model letting local agents onboard clients and submit applications on their behalf (full detail in Section 14.4). *Status: Live.*
- **Document handling** — customers and staff can upload identity/financial documents (Aadhaar, PAN, income proof) against a service request; staff can view, rename, and re-upload documents through the admin panel, with files served via time-limited signed URLs from private cloud storage. *Status: Live.*
- **Transactional email** — invoice delivery, service-request approval/rejection notices, payment receipts, and login OTPs, all dispatched server-side from `support@mrfinfit.in`. *Status: Live.*
- **Invoice generation & delivery** — a dedicated invoice document generator that can be emailed to clients as a PDF attachment. *Status: Live*, though the *pricing* feeding into it is currently manual/prompted per Section 2.5.

No service in the current catalogue is marked "planned" or "beta" — all 31 are flagged active in the system, though this reflects catalogue *existence*, not confirmation that staff are actively fulfilling every listed service today. **Confirm actual operational readiness per service with CEO/Ops** before treating the full list as marketing-ready.

---

## 5. Technical Methodology

### 5.1 System Architecture

Finfit's technology stack consists of four cooperating parts:

| Layer | Technology | Notes |
|---|---|---|
| Public marketing site & staff dashboard | Static HTML/CSS/JavaScript (Tailwind CSS, GSAP animations), deployed on Vercel | No frontend framework (React/Vue) is in use — the dashboard is hand-built vanilla JS |
| FinBot / transactional API backend | Node.js + Express, deployed as a Vercel serverless service | Hosts FinBot chat, invoice/receipt/status/OTP email dispatch, and a document-upload proxy to cloud storage |
| Core business backend | TypeScript + Prisma ORM, a custom decorator-based service framework | Proxied to the dashboard under `/api/v1/*`; handles the primary client/service-request REST API |
| Database & Auth | Supabase (managed PostgreSQL 17), Supabase Auth | Every table enforces Row-Level Security (RLS); role resolution (ADMIN/AGENT/CUSTOMER) is looked up server-side per request, never trusted from client-supplied state |

**Third-party integrations in production:** OpenAI (FinBot's language model), Resend (transactional email), PayU (kiosk agent payout/withdrawal processing), Supabase Storage (private document storage with signed-URL access).

The public marketing domain (`www.mrfinfit.in`) is a **separate codebase** (a Next.js application) from the operational dashboard (`dashboard.mrfinfit.in`) covered by the rest of this report. Any service-catalogue or pricing update made to the dashboard does not automatically propagate to the public marketing site today — this is a real integration gap, not a design choice, and is carried into Section 5.5 and Section 12 as a risk.

### 5.2 FinBot Technical Approach

FinBot's grounding strategy is **direct live-data injection, not document-based RAG (retrieval-augmented generation)**. On every query, the backend authenticates the requesting staff member, pulls their current customers, service requests, kiosk network, wallet, and commission data directly from the production database, and passes it as structured context alongside the conversation history to the language model. In production today this model is **OpenAI's `gpt-4o-mini`**, with a configured fallback chain to Groq's `llama-3.3-70b` and a locally-hosted Ollama model (`qwen2.5:7b`) if the primary provider is unavailable.

A second, **non-LLM layer** intercepts common, well-defined questions (e.g., "show pending requests," "who are the clients," "what's my wallet balance") and answers them by querying the database directly and formatting a templated response — without ever invoking the language model. This meaningfully reduces both hallucination risk and per-query LLM cost for the majority of routine staff questions, reserving the LLM for genuinely open-ended queries.

**Hallucination-prevention measures already in place:** the system was explicitly re-engineered this cycle to refuse rather than fabricate when live data is unavailable — for example, a backend-unreachable state now returns an honest "couldn't reach the server" message instead of a plausible-sounding but fictional answer, and financial figures (revenue, wallet balances, invoice amounts) that previously fell back to hardcoded placeholder numbers now either compute from real payment records or explicitly ask a human for input rather than guessing.

**Data-privacy handling:** FinBot access is restricted to ADMIN and AGENT roles only (customers cannot query it), and the query endpoint is authenticated via the caller's session token on every request. A formal, written data-retention/data-use policy for what is sent to the third-party LLM provider is **TBD — requires input from CEO/CTO**, particularly regarding whether client PII should be redacted or minimized before inclusion in prompts sent to OpenAI.

### 5.3 Data Security & Compliance

Client financial data is stored in a managed PostgreSQL database with **Row-Level Security enforced on every table** — access is not just checked in application code but enforced by the database itself, so even a bug in the frontend or API cannot bypass it. Uploaded documents (identity proofs, financial statements) are stored in **private** cloud storage buckets, never publicly readable, and are only ever surfaced to an authorized viewer through a time-limited signed URL generated on demand.

This cycle's hardening work specifically found and closed several real gaps: multiple database tables had row-level security *enabled* but **no policies at all** — which, counter-intuitively, meant those tables denied all access rather than being open, silently breaking features like the Kiosk Network and Notifications tabs rather than exposing data. Separately, provider API keys (email and SMS) that were previously embedded in client-side JavaScript — and therefore world-readable to anyone visiting the site — have been removed and replaced with server-side-only credentials, and an automated test now scans every client-facing file for credential-shaped strings before it can ship again.

**Regulatory considerations relevant to Finfit's operations:**
- **RBI guidelines** on payment aggregation/kiosk payout flows (PayU is used for agent withdrawals) — formal compliance review is **TBD — requires input from CEO/Compliance**.
- **Data localization** — Supabase's specific data-residency region for this project should be confirmed against any applicable Indian data-localization requirements for financial data. **TBD — requires input from CTO.**
- **PCI-DSS** — the platform does not appear to directly handle or store card numbers (payments/payouts route through PayU), which would typically reduce direct PCI-DSS scope, but this should be formally confirmed rather than assumed. **TBD — requires input from CTO/Compliance.**

### 5.4 Development Workflow

- **Languages/frameworks:** JavaScript (vanilla, frontend), TypeScript + Prisma (core backend), Node.js/Express (FinBot/email backend).
- **Version control:** Git, hosted on GitHub, single-branch (`master`) workflow observed with direct commits and occasional feature branches for larger changes.
- **Testing/QA:** An automated end-to-end test suite (Playwright) exists, exercising authentication/role-isolation, API security, and dashboard functionality by stubbing external services at the network boundary rather than mocking the application itself — meaning tests exercise real application code paths.
- **CI/CD:** Deployments observed this cycle were **manual** (direct `vercel --prod` deploys to three separate Vercel projects — the dashboard/landing site, the FinBot/email backend, and a third backend project). **No automated CI pipeline (e.g., GitHub Actions running tests pre-deploy) was found.** This is flagged as a process gap in Section 5.5.
- **Release cadence:** No fixed release cadence is evidenced — changes ship as completed. **Confirm intended cadence with CTO/Engineering lead.**

### 5.5 Known Technical Limitations & Planned Fixes

| Limitation | Impact | Planned/Recommended Fix |
|---|---|---|
| No automated CI — tests are not required to pass before a production deploy | A regression can reach production undetected | Wire the existing Playwright suite into a required pre-deploy check |
| `service_pricing` table has zero active prices for all 31 services | Every invoice/quote is generated manually; no self-serve or public pricing is possible | CFO/Ops to supply a price list; a one-time seeding task is ready to run once prices are provided |
| Public marketing site (`www.mrfinfit.in`) is a separate codebase from the operational dashboard | Service/catalogue updates must be made twice, in two different systems, to stay consistent | Confirm with CEO/CTO whether the two sites should be unified or kept intentionally separate |
| Root domain email authentication (SPF/DKIM/DMARC) has gaps — a duplicate DKIM key and no SPF record on the root domain | Increased risk of legitimate company email being marked as spam or spoofed | DNS record correction is scoped and ready to apply pending CEO/CTO approval (affects mail for the whole domain) |
| A small number of historical duplicate/malformed customer records exist from a data-merge bug that has since been fixed | Minor data-quality noise in the Customer Directory | One-time manual data cleanup; not a recurring issue |

---

## 6. Employee Management

*No hiring, onboarding, performance-review, or internal-tooling system was found in the company's technical infrastructure — these are people-operations processes that live outside the codebase, database, and deployed systems this report draws from. Every item below is accordingly TBD and should be sourced directly from whoever currently owns people operations (CEO, in the likely absence of a dedicated HR function today).*

### 6.1 Hiring Process
**TBD — requires input from CEO.** Specifically: how roles are sourced, number/structure of interview stages, and which of CEO/CTO/CFO approves hires for which role types.

### 6.2 Onboarding Process
**TBD — requires input from CEO/Ops.** Specifically: first-week and first-month structure for a new hire, and whether this differs for office staff vs. kiosk agents (who operate more independently/franchise-like per Section 14.4).

### 6.3 Performance Management
**TBD — requires input from CEO.** Specifically: review cadence, per-role metrics, and promotion/appraisal process. Note: the system does already track objective, per-agent performance data for kiosk agents specifically — completed vs. pending requests, and commission earned — which could form the factual basis of a kiosk-agent performance framework if one does not already exist formally.

### 6.4 Tools Used for Team Management
**TBD — requires input from CEO/Ops.** No project-management, chat, or HR tool (e.g., Notion, Slack, Asana) is referenced anywhere in the company's technical systems, so none can be confirmed from this audit.

### 6.5 Team Culture & Communication Norms
**TBD — requires input from CEO.** Specifically: meeting cadence, decision-making process, and escalation paths for internal (staff-to-staff) communication, as distinct from the client-facing communication norms covered in Section 8.

---

## 7. Work Time Management

*As with Section 6, no system evidences working-hours policy, shift structure, time-tracking tooling, or leave policy — these are operational/HR decisions that must be sourced directly rather than inferred from the codebase.*

### 7.1 Standard Working Hours & Structure
**TBD — requires input from CEO/Ops.**

### 7.2 Peak Season Adjustments (ITR Filing Season)
**TBD — requires input from CEO/Ops.** This is a genuinely important gap to close given the operational reality visible in the system: the platform is architecturally built to handle a kiosk-driven surge in service requests (each request flows through the same PENDING → APPROVED/REJECTED pipeline regardless of volume), but **no evidence exists of a staffing or infrastructure scale-up plan** for ITR season specifically. This should be a near-term priority to document, independent of this report.

### 7.3 Time Tracking / Productivity Tools Used
**TBD — requires input from CEO/Ops.**

### 7.4 Leave Policy Interaction With Peak Season
**TBD — requires input from CEO/Ops.**

---

## 8. Client Communication Guidelines

### 8.1 Communication Channels Used

The platform's confirmed, live communication channels are:

| Channel | Use | Status |
|---|---|---|
| Transactional email (via Resend, from `support@mrfinfit.in`) | Invoices, service-request approval/rejection notices, payment receipts, login OTPs | Live |
| In-app dashboard | Status tracking (client sees their own filing/dues status update live) | Live |
| FinBot (staff-facing) | Internal query tool for staff answering client questions faster — not a client-facing chatbot today | Live, staff-only |
| Phone (per brochure) | Four phone numbers are published on the company's official brochure as direct contact lines | Confirmed via brochure, not a system-tracked channel |
| WhatsApp | Referenced conceptually as a future integration (Section 10.3) but not live today | Not yet live |

Which channel is designated *primary* for which query type (e.g., dues questions via phone vs. filing-status questions via dashboard) is **TBD — requires input from CEO/Ops**.

### 8.2 Tone & Style Guide

No formal, written client-communication style guide exists in company systems today. The transactional email templates currently in use adopt a plain, professional tone (e.g., approval/rejection notices state the outcome and next step directly, without dense jargon), which can serve as the de facto baseline until a formal guide is written. **TBD — requires input from CEO/Ops** for a complete, approved style guide.

### 8.3 Response Time SLAs
**TBD — requires input from CEO/Ops**, for both normal-day and ITR-season targets.

### 8.4 Escalation Process

The system supports a natural escalation path structurally — FinBot is staff-facing only (so a client's question is always first mediated by a human, whether kiosk agent or admin staff), and any service request an agent submits requires human ADMIN review and approval before it proceeds. Beyond this, a formal escalation ladder (agent → senior staff → CTO/CEO, and at what trigger) is **TBD — requires input from CEO**.

### 8.5 Handling Sensitive Financial Data in Communication

Client documents (Aadhaar, PAN, income proof) are handled through the platform's private, access-controlled document storage — never as email attachments or WhatsApp images — which is the correct pattern from a security standpoint and should be stated as explicit policy rather than left implicit. A formal written policy on what financial detail can/cannot be shared over phone vs. email vs. in-app is **TBD — requires input from CEO/Compliance**.

---

## 9. Operational Workflow: Normal Days vs. ITR Filing Season

### 9.1 Normal Day Workflow

The system's live operational flow is: a client is onboarded either directly (public website application form) or via a kiosk agent on their behalf → a service request is created in `PENDING` status → an ADMIN reviews the request and any attached identity/financial documents → the request is **approved** (which auto-promotes the client into the permanent Customer Directory and credits the kiosk agent's commission, if applicable) or **rejected** (which notifies the client with a specific, stated reason) → an invoice can be generated and emailed to the client → the client can track their own status changes live from their portal login. Staff use FinBot throughout this flow to answer ad hoc questions ("who's still pending," "what's this month's revenue") without needing to run manual reports.

### 9.2 ITR Filing Season Workflow

The system is architecturally capable of absorbing an ITR-season volume spike — the request pipeline, kiosk submission flow, and email dispatch are all the same code path regardless of volume, so there is no *technical* rework required to handle more requests. However:

- **Staffing reallocation, infrastructure scale-up preparation, and season-specific bottleneck history are TBD — requires input from CEO/Ops.** No system records exist of prior-season incident data (e.g., a specific past bottleneck and its resolution), so none can be reported here without fabrication.
- One relevant, confirmed technical fact: the transactional email provider (Resend) and the underlying database are both managed, scalable third-party services rather than self-hosted infrastructure the company would need to manually provision ahead of a season — reducing (but not eliminating) the infrastructure-scaling burden.

### 9.3 Pre-Season Preparation Checklist
**TBD — requires input from CEO/Ops.** No documented checklist exists today; this report recommends one be created ahead of the next ITR season using the operational flow in 9.1 as its skeleton.

### 9.4 Post-Season Review Process
**TBD — requires input from CEO/Ops.** No retrospective process or historical retrospective record exists in company systems.

---

## 10. R&D Activities & Innovation Pipeline

### 10.1 Past R&D Achievements

The following are confirmed, shipped outcomes from the platform's development history, verifiable directly in the codebase and production systems:

- **FinBot** — a working AI assistant grounded in live operational data (Section 5.2), including a non-LLM fast path for common queries to reduce cost and hallucination risk.
- **Kiosk/Agent network with automated commission tracking** — including a resolved real-world field issue where mobile-network ISP routing (observed with Punjab-region carriers) caused kiosk GPS locations to be mis-centered on the admin map view; a manual location-pin override and precise-address geocoding were built to correct this.
- **A full-catalogue service digitization** — the company's 31-service brochure catalogue was moved from a fragmented, partially-hardcoded state (three surfaces, three different price sets, none matching the real brochure) into a single, shared, database-backed catalogue.
- **A security and data-integrity hardening pass**, this cycle, that identified and fixed: silent database-permission gaps that had broken several dashboard tabs without any visible error; a stored cross-site-scripting vulnerability reachable via a customer's own self-entered name; provider API keys previously exposed in public client-side code; and multiple instances of fabricated placeholder data (revenue figures, wallet balances, invoice amounts) being shown to staff as if real, now replaced with either real computed values or an honest error/prompt state.

### 10.2 Ongoing R&D Projects

At the time of this report, the immediately actionable open items are: seeding real prices into the service-pricing system (Section 5.5), and closing the identified email-authentication (SPF/DKIM/DMARC) gaps on the root domain. Beyond these, **no other in-flight R&D project is currently tracked in a system this report has visibility into — TBD — requires input from CTO.**

### 10.3 Future R&D Roadmap (Next 6–24 Months)

The following are **proposed/plausible directions**, not committed roadmap items, offered because they follow naturally from what already exists:

- **WhatsApp integration** for client-facing status notifications and document collection, given WhatsApp's dominance as a communication channel in Finfit's target demographic.
- **Voice input for FinBot**, to lower the barrier for kiosk agents serving less digitally-literate walk-in clients.
- **A public, self-serve pricing/quote experience**, unlocked once Section 5.5's pricing gap is closed.
- **Fraud/anomaly detection** on the commission and payout pipeline, given that kiosk agents are a distributed, commission-incentivized channel.
- **Multi-language support** for the dashboard and FinBot, given the company's Bihar/Punjab-spanning kiosk footprint observed in the system.

**Confirm actual committed roadmap with CEO/CTO** — the above should be treated as a starting proposal for that conversation, not this report's independent claim about company direction.

### 10.4 R&D Methodology

No formally documented concept → prototype → pilot → rollout process exists today. Based on the pattern observed in this cycle's own work (identify a real defect or gap via direct system audit → fix and verify against production data → deploy → confirm via automated tests against the live environment), a lightweight, evidence-first methodology is already the *de facto* practice, even if not yet written down as policy. **Recommend formalizing this as explicit R&D process with CTO.**

### 10.5 R&D Personnel & Resource Allocation
**TBD — requires input from CEO/CTO.** No headcount or budget allocation for R&D specifically is documented in any system.

---

## 11. Growth Strategy & Metrics

### 11.1 Current Traction

**TBD — requires input from CEO/CFO.** The production database does contain client, service-request, and payment records; however, a meaningful portion of the accounts currently in the system are confirmed test/development accounts (created during this cycle's own QA work) rather than verified paying customers, and reporting a raw row count here would misrepresent internal test data as business traction. A clean, verified customer/revenue count should be pulled directly by CEO/CFO from the system with test accounts explicitly excluded.

### 11.2 Growth Channels

The system evidences exactly one structural growth channel today: the **kiosk/agent network**, which is commission-incentivized specifically to bring in new clients (a "Secondary Referral" commission tier exists distinctly from the "Primary Direct Kiosk" tier — Section 14.4 — implying the commission structure itself is already designed to reward referral-driven growth). Direct website applications are a second, passive channel (a public "Apply Now" form exists on the marketing site). Whether formal partnerships (e.g., with CA associations), paid marketing, or direct sales are active channels is **TBD — requires input from CEO/Sales**.

### 11.3 Key Performance Indicators Tracked

The system currently computes, live: total customers, total service requests (broken down by pending/approved/rejected), per-period revenue (computed from completed payments), and per-kiosk-agent commission/earnings. It does **not** currently track: client retention, filing turnaround time, FinBot query resolution rate, or client satisfaction — none of these are instrumented today. **Recommend instrumenting these specifically, as they are the metrics most directly relevant to proving FinBot's and the kiosk model's value going forward.**

### 11.4 Expansion Plans
**TBD — requires input from CEO.** New services, new customer segments, and geographic expansion beyond the company's currently observed Bihar (Patna, Arrah) and Punjab (kiosk-footprint) presence are not documented in any system this report draws from.

### 11.5 Competitive Landscape & Differentiation Summary

Restating Section 2.3's core finding: Finfit's differentiation is the **combination** of a distributed physical kiosk network with a unified digital backend — competitors are typically one or the other (pure-digital DIY tools, or pure-physical single-practitioner CA firms), not both. This is a structural advantage, but it is only as strong as the operational discipline behind it (Sections 6–9), most of which remains undocumented today and should be formalized to protect the advantage as the company scales.

---

## 12. Risk Assessment

| Risk | Category | Description | Mitigation |
|---|---|---|---|
| AI hallucination on financial data | Technical | FinBot could, in principle, present an incorrect figure with false confidence on a sensitive topic (dues, revenue) | Already substantially mitigated this cycle: the non-LLM direct-query fast path (Section 5.2) answers the most common, highest-stakes questions from real data without ever invoking the LLM, and all remaining failure paths now refuse rather than guess |
| Downtime during peak (ITR) season | Technical / Operational | No confirmed infrastructure scale-up plan exists for ITR season (Section 9.2) | Recommend a pre-season load/readiness review with CTO before the next filing season |
| Data breach / unauthorized access | Technical | Client financial documents and PII are high-value targets | Mitigated substantially this cycle: RLS enforced database-wide, previously-exposed provider keys removed from client code, document access now via time-limited signed URLs only; ongoing risk remains around the SPF/DKIM/DMARC email-authentication gaps (Section 5.5), which affect spoofing/phishing risk against the domain |
| Tax law / GST rate changes | Regulatory | Finfit's entire service offering depends on staying current with frequently-changing tax and GST rules | **TBD — requires input from CEO/Compliance** on the company's current process for tracking regulatory changes |
| RBI / fintech compliance changes | Regulatory | Kiosk payout flows use a third-party payment processor (PayU); any change to RBI payment-aggregator rules could affect this | **TBD — requires input from CEO/Compliance** |
| Key-person dependency | Operational | With no confirmed CTO/CFO and a small ADMIN-tier team (Section 3), the CEO appears to be a single point of failure for both technical and financial decisions | Recommend formalizing role delegation (Section 3.2) as a near-term priority independent of this report |
| Peak-season kiosk/staff overload | Operational | No staffing scale-up plan exists for ITR season (Section 7.2, 9.2) | Same as above — pre-season operational planning is the direct fix |
| Public site / dashboard catalogue drift | Operational | The public marketing site and the operational dashboard are separate codebases (Section 5.1) that can silently fall out of sync on services/pricing | Confirm with CEO/CTO whether unification is warranted, or establish a manual sync checklist as an interim measure |

---

## 13. Financial Overview (R&D-Relevant)

### R&D Budget Allocation
**TBD — requires input from CFO.** No R&D-specific budget or cost-center tracking exists in any system this report has visibility into.

### Cost Breakdown

While specific dollar/rupee figures are **TBD — requires input from CFO**, the *categories* of real, active cost are directly confirmable from the live system's vendor integrations:

| Cost Category | Confirmed Vendor | Notes |
|---|---|---|
| Hosting / compute | Vercel | Three separate projects deployed (dashboard/landing, FinBot/email backend, core API backend) |
| Database & Auth | Supabase | Managed PostgreSQL + Auth + Storage, single production project |
| LLM / AI | OpenAI (`gpt-4o-mini`) | Primary model in production; Groq and a local Ollama model are configured as fallbacks, which would carry $0 or near-$0 marginal cost if ever engaged instead |
| Transactional email | Resend | Invoice, receipt, status, and OTP email volume |
| Payment/payout processing | PayU | Kiosk agent commission withdrawals |
| Engineering salaries | — | **TBD — requires input from CFO/CEO** |
| Tools/licenses | — | No confirmed paid internal tooling (e.g., project management, design) found in company systems — **TBD — requires input from CEO/Ops** |

### ROI View on FinBot

A rigorous cost-per-query vs. human-support-cost comparison is **TBD — requires input from CFO**, since neither side of that equation (FinBot's actual query volume/API cost, nor a baseline cost of equivalent human staff time) is currently instrumented. **Recommend instrumenting FinBot query volume and, separately, average time staff spend on the kinds of questions FinBot now answers directly, as the fastest path to a real ROI figure** rather than an estimated one.

---

## 14. Strategic Plans

### 14.1 Marketing Strategy

- **Target segments & positioning:** Per the brochure (Section 2.4), Finfit already positions itself along two clear segments — Individuals (Personal Taxpayers) and MSME & Business Owners — with a "complete solutions under one roof" message. This is a sound, already-articulated starting positioning.
- **Channels used/planned:** The public website and printed brochure are confirmed live channels. Content/SEO, social media, CA-community partnerships, referral programs, and events/webinars are **TBD — requires input from CEO/Marketing** as to which are active vs. planned.
- **Brand voice:** Confirmed from live materials as direct, benefit-led, and jargon-light ("Fast. Reliable. Affordable."), which differentiates cleanly from the more feature/technical-led messaging typical of DIY software competitors (ClearTax, Zoho Books).
- **Marketing budget / CAC:** **TBD — requires input from CFO/Marketing.**

### 14.2 Sales Strategy

- **Sales motion:** The confirmed, live motion is a hybrid of self-serve (public website application form) and field/agent-led (kiosk network) — not a traditional inside- or field-sales team model. This should be explicitly named as the company's actual sales motion rather than assumed to be a gap.
- **Funnel & conversion benchmarks:** **TBD — requires input from Sales/CEO** — not currently instrumented (Section 11.3).
- **Pricing strategy & packaging:** As established in Sections 2.5 and 5.5, **no live pricing exists for any service today.** This is the single most actionable, concrete gap this report surfaces for the sales/pricing conversation — it blocks self-serve conversion, public pricing communication, and consistent invoicing simultaneously.
- **Key partnerships:** **TBD — requires input from CEO.**
- **Sales team structure/quotas:** Not applicable today given the field-agent model above, unless a separate sales function is planned — **confirm with CEO.**

### 14.3 Tech-Oriented Strategy

- **Build vs. buy:** Finfit has made a consistent build-vs-buy pattern: it builds the client-facing dashboard, FinBot's orchestration logic, and business logic itself, while buying/integrating commodity infrastructure (Supabase for database/auth, Vercel for hosting, OpenAI for the LLM, Resend for email, PayU for payouts). This is a sensible allocation — proprietary value (the dashboard workflow, FinBot's data-grounding logic, the kiosk commission engine) is built in-house, while undifferentiated infrastructure is bought.
- **Scalability plan:** The chosen vendors (Vercel, Supabase, OpenAI, Resend, PayU) are all managed, horizontally-scalable services, meaning the platform can absorb user/volume growth without infrastructure re-architecture in the near term. The more pressing scalability question is *operational* (staffing/process for peak season, Section 9.2), not technical.
- **AI/ML roadmap:** Current state is prompt-engineering plus live-data grounding against a general-purpose model (`gpt-4o-mini`), not a fine-tuned or owned model. A move toward fine-tuning or an owned model would only be justified by clear, measured ROI (Section 13) or a specific capability gap general models can't close — **recommend deferring this until FinBot usage is properly instrumented.**
- **Technical moat:** The genuinely hard-to-replicate asset is not any single piece of code but the **combination** of the live kiosk commission/geolocation network *and* the unified backend it feeds into — a competitor would need to build both the field-operations layer and the software simultaneously, which is a slower, more capital-intensive path than copying either alone.
- **Platform strategy:** 100% web-based today (no native mobile app observed in any deployed system). API strategy for third-party integrations (accounting software, banks, GST portal) is **TBD — requires input from CTO** — no such integrations exist today beyond the payment/email/LLM vendors already listed.

### 14.4 Kiosk Model Strategy

This section describes Finfit's **kiosk model as it actually exists in production today**, which differs in one important respect from a common assumption about "kiosks": Finfit's kiosk is **not** an unattended physical hardware terminal. It is a **staffed, agent-operated service point** — any individual granted the AGENT role in the system automatically becomes a "Kiosk," accessed through a standard web browser login (desktop or mobile), with no special hardware requirement beyond internet access and a device with a camera/GPS.

- **Concept definition:** A Kiosk is 1:1 synonymous with an Agent account. On creation, the system automatically provisions a linked Kiosk record and a dedicated Agent Wallet for that person, tracking their balance, payouts, and earnings independently.
- **Target locations & users:** Confirmed real-world footprint includes kiosk activity in Bihar (matching the company's Patna/Arrah office locations) and Punjab (Kharar specifically referenced in system documentation as a known kiosk location). The model targets walk-in clients without smartphone access, digital literacy, or the ability to reach a CA firm directly.
- **Hardware/software requirements:** A standard web browser with camera (for document capture) and location access (the system requests browser geolocation on login to plot the kiosk's position for admin oversight). No offline mode or low-bandwidth-specific handling is currently built — this is a real, current limitation, not a design choice, if any planned physical/offline kiosk expansion is under consideration.
- **Staffing model:** **Attended by design** — every kiosk is operated by a registered human agent; there is no unattended/self-service terminal mode today.
- **Revenue model per kiosk:** **Per-transaction commission**, confirmed live in the system: a **10% commission for a "Primary Direct Kiosk"** transaction (the agent directly serves the client) versus a **5% commission for a "Secondary Referral"** transaction (the agent refers a client someone else fulfills). Commission is calculated and credited automatically to the agent's wallet the moment an ADMIN approves the underlying service request, and agents withdraw their available balance to a linked UPI/bank account via PayU.
- **Rollout plan / cost per deployment:** Because a "kiosk" today is a software account rather than physical hardware, marginal deployment cost is effectively the cost of onboarding one more agent (training, account setup) rather than a hardware capital expense. A genuine physical/unattended terminal expansion — if planned — would be a materially different initiative with real hardware, connectivity, and maintenance costs, and should be scoped as such rather than assumed to inherit today's near-zero marginal cost. **Confirm any physical-hardware kiosk ambitions with CEO** — none exist in the current system.
- **Risk factors:** Device damage/theft is not a company risk today since agents use their own devices; the live, confirmed risk instead is **location-accuracy on shared/hotspot connections** — mobile ISP routing has been observed to mis-center a kiosk's map position (a real, previously-encountered and now-mitigated issue via manual address override), which affects admin oversight quality more than agent operations. Cash-handling risk is largely displaced onto PayU as the payout processor rather than borne directly by Finfit.

### 14.5 Investor Strategy

**TBD — requires input from CEO/CFO** for all of: funding stage/history, use of funds, cap table, target investor profile, and milestones planned before next fundraise. What this report *can* supply, factually, toward an eventual pitch: the metrics an investor will expect (Section 11.3) are only partially instrumented today, and closing that gap (retention, turnaround time, FinBot resolution rate, verified traction excluding test accounts) should be treated as **pre-fundraise homework**, independent of when a raise is planned. Risk disclosures an investor would expect are consolidated in Section 12.

---

## 15. Client FAQ

*Written at publish quality for direct reuse on the company website/help center. Only Finfit-specific policy details (exact fees, exact turnaround times) are marked TBD; general tax/compliance guidance is answered fully, as any tax consultancy would.*

### 15.1 ITR (Income Tax Return) Filing

**What documents do I need to file my ITR?**
Typically your PAN card, Aadhaar card, Form 16 (if salaried), bank statements, and details of any other income (rent, investments, freelance work). If you have investments under Section 80C or health insurance under 80D, bring those receipts too — they reduce your taxable income. Our team will tell you exactly what applies to your specific situation.

**What is the last date to file ITR this year, and what happens if I miss it?**
The government sets a specific due date each year (commonly July 31st for individuals not requiring an audit, though this can be extended). Missing it doesn't mean you can't file — you can still file a **belated return**, but you may face a late fee and lose certain benefits, like carrying forward some losses to future years. It's always better to file on time or reach out to us before the deadline.

**Which ITR form applies to me?**
It depends on your income sources: salaried individuals with simple income typically use ITR-1, while those with business income, capital gains, or multiple income sources need ITR-3 or ITR-4. You don't need to figure this out yourself — tell us your income sources and we'll pick the right form.

**Can I file a revised or belated return, and what's the difference?**
A **belated return** is filed after the original deadline has passed. A **revised return** is filed to correct a mistake in a return you already submitted (on time or belated), as long as it's within the revision window the tax department allows. Both are common and nothing to worry about — mistakes happen, and the process to fix them is routine.

**How long does it take to get a refund after filing?**
It varies, but refunds are typically processed within a few weeks to a couple of months after your return is verified, depending on the tax department's processing load that season. TBD — Finfit's specific tracked average turnaround for its clients.

**What if I get a notice from the Income Tax Department after filing?**
Don't panic — many notices are routine (a mismatch that needs clarification, or a request for a document), not an accusation of wrongdoing. Bring the notice to us as soon as you receive it; there's usually a response deadline, and we can help you understand exactly what's being asked and respond correctly.

**Do I need to file ITR if my income is below the taxable limit?**
Not always mandatory, but often still a good idea — it creates a formal income record that's useful for loan applications, visa applications, and claiming refunds if tax was deducted (TDS) even though you didn't owe any.

### 15.2 GST

**Do I need GST registration for my business, and at what turnover?**
Generally required once your business turnover crosses a government-set threshold (this differs for goods vs. services, and by state). Certain businesses must register regardless of turnover (e.g., those selling across state lines). We can quickly assess whether your specific business needs to register.

**What's the difference between GSTR-1, GSTR-3B, and the annual return (GSTR-9)?**
GSTR-1 reports your sales/outward supplies for a period. GSTR-3B is your summary return where you declare and pay tax owed. GSTR-9 is filed once a year, summarizing everything from GSTR-1 and GSTR-3B filed during the year. Think of it as monthly detail, monthly payment, and an annual summary.

**What happens if I miss a GST filing deadline?**
Late fees and interest apply, and it can also delay your ability to claim input tax credit. If you're going to miss a deadline, tell us as early as possible — the sooner it's handled, the smaller the penalty.

**Can I claim input tax credit, and what documentation is needed?**
Yes, if you're registered under GST and the purchase was for business use — you'll generally need a valid GST invoice from your supplier, and that supplier must have correctly filed their own return for the credit to reflect properly on your side.

**How do I handle GST for interstate vs. intrastate transactions?**
Intrastate sales split tax into CGST + SGST; interstate sales use IGST instead. The rate is generally the same overall — it's the *split* between central and state components that changes based on where your buyer is located. We handle this classification for you when preparing your returns.

### 15.3 Dues, Notices & Compliance

**How do I know if I have any pending dues or outstanding notices?**
Your Finfit client dashboard shows your current filing and dues status in real time. If anything requires your attention, our team will also proactively reach out.

**What's the difference between a demand notice and a scrutiny notice?**
A demand notice says the department believes you owe additional tax and asks you to pay or respond. A scrutiny notice is a request to explain or substantiate specific entries in your return — it doesn't automatically mean you owe money, just that something needs clarification.

**Can Finfit represent me in front of tax authorities?**
TBD — please confirm the specific scope of representation Finfit offers (e.g., response drafting vs. in-person representation) with our team for your specific situation.

**What are the penalties for late payment of advance tax?**
Interest is charged under the relevant sections of the Income Tax Act for shortfall or delay in advance tax payments, calculated for the period of delay. We can help you estimate your advance tax obligations in advance to avoid this altogether.

### 15.4 Tax Planning & Savings

**What deductions/exemptions am I eligible for (80C, 80D, HRA, etc.)?**
This depends heavily on your specific income and expenses — 80C covers investments like PPF/ELSS/life insurance, 80D covers health insurance premiums, and HRA applies if you're salaried and paying rent. We review your full financial picture and identify every deduction you're actually eligible for, rather than a generic checklist.

**Old tax regime vs. new tax regime — which should I choose?**
It depends on how many deductions/exemptions you claim. The old regime tends to favor people with significant 80C/HRA/home-loan deductions; the new regime offers lower slab rates but fewer deductions. We calculate both for you and recommend whichever results in lower tax for your specific numbers — our tax calculator does exactly this comparison.

**How can a small business owner legally reduce tax liability?**
Common legitimate strategies include claiming all eligible business expenses, choosing the right depreciation method for assets, timing income/expenses appropriately, and selecting the right business structure (see next question). We build a tax plan around your specific business, not generic advice.

**Should I incorporate as a company/LLP vs. staying a sole proprietor, from a tax perspective?**
Each has different tax rates, compliance burden, and liability protection. A sole proprietorship is simplest but offers no liability separation; an LLP or Private Limited company adds compliance overhead but can offer tax planning flexibility and liability protection as you grow. We can walk you through the trade-offs for your specific stage.

### 15.5 Working With Finfit Specifically

**How do I share my financial documents securely with Finfit?**
Through your secure client dashboard upload, or in person with a local kiosk agent — never over unsecured channels like plain WhatsApp images or email attachments for sensitive documents. Your documents are stored in access-controlled storage that only authorized Finfit staff can view.

**How does FinBot help me, and when do I need to talk to a human CA instead?**
FinBot is currently a tool our own staff use internally to answer questions about your account faster (status, dues, revenue) — it is not a chatbot you interact with directly today. Every filing decision and every response to a notice is handled by our human team, not an AI.

**What are Finfit's fees, and what's included?**
TBD — Finfit's specific published fee schedule is being finalized; today, fees are quoted per service by our team.

**How quickly will my query get a response — normal days vs. ITR season?**
TBD — Finfit's specific committed response-time targets, for both normal and peak season, are being finalized.

**Is my financial data safe with Finfit?**
Yes — your documents and financial records are stored in encrypted, access-controlled systems, viewable only by authorized staff for the specific purpose of handling your filing, and never made publicly accessible.

**Can Finfit handle both personal and business tax filings for the same client?**
Yes — our service catalogue spans both individual (ITR, PAN, TDS) and business (GST, incorporation, ROC, payroll) compliance, so the same client relationship can cover both.

### 15.6 General/Miscellaneous

**What's the difference between a CA, a tax consultant, and Finfit's role?**
A Chartered Accountant (CA) is a specific licensed professional qualification with legal authority to sign certain certifications and audits. A "tax consultant" is a broader term for anyone advising on tax matters, which may or may not include a CA. Finfit operates as a tax and compliance consultancy, coordinating the right expertise (including licensed CAs where a filing legally requires one) for your specific need.

**Do I need to keep physical copies of documents once I've filed digitally?**
Yes, generally recommended — tax authorities can request original documents during scrutiny even years after filing. Keep physical or securely backed-up digital copies of key documents (Form 16, investment proofs, GST invoices) for the legally required retention period.

**What records should I maintain year-round to make filing season easier?**
Salary slips/Form 16, bank statements, investment proofs, rent receipts (if claiming HRA), and — for businesses — sales/purchase invoices and expense receipts. Keeping these organized as you go, rather than gathering them all in March, is the single biggest thing that speeds up your filing.

### 15.7 Potential/Future FAQs

**Is my data used to train the AI, and can I opt out?**
FinBot uses your account data only to answer staff questions about your specific account in real time — it is not used to train the underlying AI model. TBD — a formal, published opt-out mechanism/policy is being finalized.

**Can I trust FinBot's answers on something as sensitive as my taxes, or should I always double-check with a human?**
FinBot is an internal staff tool, not something you interact with directly — every decision affecting your actual filing is made and verified by a human team member, not the AI alone.

**What happens to my data if I stop using Finfit?**
TBD — Finfit's specific data-retention and deletion policy after a client relationship ends is being finalized; tax law generally requires certain records be retained for a minimum period regardless of active client status.

**Is there a kiosk near me if I don't want to use the app?**
Finfit operates a network of local kiosk agents specifically to serve clients who prefer in-person service over the app — contact us and we'll connect you with your nearest agent.

**Will tax rules changing (new regime updates, GST rate changes) be reflected automatically, or do I need to check manually?**
Our team monitors regulatory changes and updates our filing process accordingly — you don't need to track law changes yourself; that's part of what you're paying for.

**Can Finfit help with tax filing for income earned outside India / NRI status?**
TBD — please confirm current NRI-specific service scope with our team, as this involves additional rules (residential status determination, DTAA treaty benefits) beyond standard resident filing.

**Does Finfit support businesses across multiple states with different GST registrations?**
TBD — please confirm current multi-state GST service scope with our team.

---

## 16. Appendices

### 16.1 Glossary of Terms

| Term | Plain-Language Meaning |
|---|---|
| **GST** | Goods and Services Tax — India's unified indirect tax on the sale of goods and services, replacing multiple older state/central taxes |
| **ITR** | Income Tax Return — the annual filing individuals and businesses submit declaring their income and tax owed/paid |
| **RBI** | Reserve Bank of India — India's central bank, which regulates banks and payment systems (relevant here for kiosk payout compliance) |
| **DPIIT** | Department for Promotion of Industry and Internal Trade — the government body overseeing India's Startup India recognition program |
| **DSIR** | Department of Scientific and Industrial Research — the government body that formally recognizes in-house R&D units, relevant for R&D tax incentives |
| **RAG** | Retrieval-Augmented Generation — an AI technique where a model retrieves relevant documents/data before generating an answer; FinBot uses a related but distinct approach (direct live-data injection, Section 5.2) rather than document retrieval |
| **LLM** | Large Language Model — the type of AI model (e.g., GPT) that powers FinBot's conversational responses |
| **RLS** | Row-Level Security — a database feature that enforces who can see or change which rows of data, checked by the database itself rather than trusted application code |
| **JWT** | JSON Web Token — a signed, tamper-proof token used to prove a user is authenticated on each request |
| **PCI-DSS** | Payment Card Industry Data Security Standard — security requirements for any system handling card payment data |
| **SLA** | Service Level Agreement — a committed target for how quickly or reliably a service will respond |
| **CAC** | Customer Acquisition Cost — how much it costs, on average, to acquire one new paying customer |
| **OPC** | One Person Company — an Indian legal company structure allowing a single individual to own a private limited company |
| **TDS** | Tax Deducted at Source — tax an employer/payer deducts and deposits on your behalf before paying you |
| **HRA** | House Rent Allowance — a salary component that can reduce taxable income if you pay rent |
| **DTAA** | Double Taxation Avoidance Agreement — a treaty preventing the same income from being taxed twice across two countries, relevant to NRI filers |

### 16.2 Org Chart (Text-Based)

```
Founder & CEO — Farid Akhtar (confirmed)
   │
   ├── [Additional ADMIN-level team members — titles/roles TBD, confirm with CEO]
   │
   ├── CTO — role existence/holder TBD, confirm with CEO
   │      └── Engineering (headcount TBD)
   │
   ├── CFO — role existence/holder TBD, confirm with CEO
   │      └── Finance (headcount TBD)
   │
   └── Operations
          └── Kiosk / Agent Network (field, commission-based, headcount TBD)
```

### 16.3 Tools & Tech Stack Summary Table

| Category | Tool/Technology | Confirmed Live? |
|---|---|---|
| Hosting | Vercel | Yes — 3 projects |
| Database & Auth | Supabase (PostgreSQL 17) | Yes |
| Backend framework | Node.js + Express | Yes |
| Backend (core API) | TypeScript + Prisma ORM | Yes |
| Frontend | Vanilla JavaScript, Tailwind CSS, GSAP | Yes |
| AI / LLM | OpenAI `gpt-4o-mini` (Groq, Ollama configured as fallback) | Yes |
| Transactional email | Resend | Yes |
| Kiosk payouts | PayU | Yes |
| Testing | Playwright (E2E) | Yes |
| Version control | Git / GitHub | Yes |
| CI/CD automation | — | Not found — manual deploys observed |
| Project management | — | TBD — not evidenced in any system |
| Team communication | — | TBD — not evidenced in any system |
| CRM / Sales pipeline | — | TBD — not evidenced in any system |

### 16.4 Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0 | August 3, 2026 | Finfit Engineering / R&D Documentation | Initial compilation of the full R&D report, grounded in a direct audit of the live codebase, production database, deployed infrastructure, and the company's official service brochure |

---

## 17. Summary for Leadership

1. **FinBot is real and working** — it answers staff questions from live operational data today, using OpenAI's `gpt-4o-mini`, with a cost- and hallucination-reducing fast path for common questions. It is currently staff-facing, not a client-facing chatbot.

2. **Pricing is the single most urgent gap.** All 31 services in the catalogue — freshly digitized from the company's own brochure this cycle — currently have **no live price**. This blocks consistent invoicing, any self-serve pricing communication, and a clean sales conversion funnel simultaneously. This can be closed as soon as CFO/CEO supply a price list.

3. **The kiosk model is a real, working differentiator today** — not a future concept. It's a commission-based (10% direct / 5% referral), agent-operated, browser-based field network already live in Bihar and Punjab, with automated payout via PayU. It is *not* currently a physical/unattended hardware terminal model; any ambition in that direction would be a distinct, new initiative.

4. **A security and data-integrity hardening pass was completed this cycle**, closing real gaps: silently broken database permissions, a stored XSS vulnerability, publicly-exposed provider API keys, and multiple fabricated-data displays (revenue, wallet balances) now replaced with real computed figures or honest error states. Two items remain open and scoped: DNS email-authentication gaps (SPF/DKIM/DMARC), and a lack of automated CI enforcing tests before deploy.

5. **This report surfaces a large number of TBD items — not as a criticism, but as a punch list.** Nearly all people-operations (hiring, onboarding, performance, working hours), financial (budget, costs, CAC), and strategic (funding, investor targets, formal roadmap) information genuinely does not exist in any system today and must come directly from the CEO, CTO, and CFO. The full list is provided separately alongside this report so it can be worked through in one sitting.

---

*End of Report — FINFIT_RND_REPORT.md — Version 1.0 (Draft)*
