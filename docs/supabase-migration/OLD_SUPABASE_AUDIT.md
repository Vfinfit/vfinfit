# Old Supabase Infrastructure Audit: `finfit-prod`

## 1. Executive Summary & Project Metadata

This document provides a complete technical audit of the live, production Supabase project powering the **vFINFIT** platform prior to migration. All data and configuration metrics in this report were audited directly from the live instance (`soxsxeubcnmkmilgkhus`).

| Metadata Attribute | Production Value | Verification Source |
|---|---|---|
| **Project Name** | `finfit-prod` | `supabase/.temp/linked-project.json` |
| **Project Reference ID** | `soxsxeubcnmkmilgkhus` | Live API / `.env` / `project-ref` |
| **Organization ID** | `aparydcnkxtechmpyixi` | `linked-project.json` |
| **Organization Slug** | `aparydcnkxtechmpyixi` | `linked-project.json` |
| **Project Endpoint URL** | `https://soxsxeubcnmkmilgkhus.supabase.co` | `.env` / Runtime Config |
| **PostgreSQL Pooler Host** | `aws-1-ap-south-1.pooler.supabase.com` | `supabase/.temp/pooler-url` |
| **AWS Region** | `ap-south-1` (Mumbai, India) | Pooler endpoint domain |
| **Transaction Pooler Port** | `6543` (PgBouncer mode) | `DATABASE_URL` |
| **Session Pooler Port** | `5432` (Direct connection mode) | `DIRECT_URL` |
| **PostgREST Version** | 12.2.0 | OpenAPI Spec Response |
| **Total Public Tables** | 61 tables | PostgREST OpenAPI definitions |
| **Tables With Live Data** | 25 tables | Live count query (`exact`) |
| **Total Auth Users** | 18 users | `auth.admin.listUsers()` |
| **Total Storage Buckets** | 3 buckets (`client-docs`, `documents`, `progress-reports`) | Storage API |
| **Total Stored Files** | 23 files (11.78 MB total size) | Storage recursive list |
| **Total RPC Functions** | 26 stored procedures | PostgREST RPC catalog |

---

## 2. Public Database Tables & Live Row Counts

The database contains **61 tables** in the `public` schema. An audit of row counts reveals that **25 tables** contain live production records, while **36 tables** are currently standby / empty:

### 2.1 Populated Tables (25 Tables with Live Data)

| No. | Table Name | Live Row Count | Business Function & Data Contained |
|---|---|---|---|
| 1 | `callback_requests` | **425 rows** | Inbound client contact requests, phone numbers, preferred callback slots |
| 2 | `portal_email_events` | **123 rows** | Resend email delivery webhooks, delivery statuses, bounce/click events |
| 3 | `portal_email_outbox` | **61 rows** | Queued outbound email notifications, recipient emails, templates |
| 4 | `service` | **43 rows** | Master catalog of tax, compliance, legal, and financial services |
| 5 | `service_pricing` | **43 rows** | Active pricing tiers, market rates, and discount baselines per service |
| 6 | `portal_notifications` | **40 rows** | In-app user notifications for clients, employees, and admins |
| 7 | `application_history` | **37 rows** | State transition history and audit trail for service requests |
| 8 | `employee` | **35 rows** | Internal staff profiles, assigned departments, roles, employee IDs |
| 9 | `service_request` | **19 rows** | Active client service applications, status workflows, timestamps |
| 10 | `billing_invoices` | **18 rows** | Official GST invoices generated for services, invoice numbers, amounts |
| 11 | `billing_payment_attempts` | **18 rows** | Cashfree gateway session logs, order IDs, payment attempts |
| 12 | `user` | **15 rows** | Application user entities, role designations, phone numbers |
| 13 | `customer` | **12 rows** | Client business profiles, KYC status, onboarding referral attribution |
| 14 | `document_type` | **12 rows** | Master list of acceptable document types (PAN, Aadhaar, ITR, Form 16) |
| 15 | `document_field` | **12 rows** | Field definitions and validation schemas for document upload forms |
| 16 | `collab_requests` | **11 rows** | Business collaboration and agent partnership applications |
| 17 | `offer` | **10 rows** | Marketing discount codes and promotional campaigns |
| 18 | `tax` | **10 rows** | GST, TDS, and cess rate definitions applicable to financial services |
| 19 | `billing_receipts` | **6 rows** | Payment receipts issued upon confirmed Cashfree settlement |
| 20 | `portal_pending_registrations` | **6 rows** | Temporary staging table for client self-onboarding verification |
| 21 | `portal_delivery_outbox` | **6 rows** | Queued client deliverables, final reports, and tax filings |
| 22 | `commission_rule` | **1 row** | Agent commission percentage and flat-rate disbursement rules |
| 23 | `kiosk` | **1 row** | Physical kiosk terminal identification and branch binding |
| 24 | `service_deliverable` | **1 row** | Completed deliverable metadata linked to completed service requests |
| 25 | `portal_rate_buckets` | **1 row** | Rate limiting bucket state for portal API authentication endpoints |

### 2.2 Empty / Standby Tables (36 Tables with 0 Rows)
`invoices`, `service_pricing_offer`, `employee_profiles`, `payment`, `payment_dispute`, `support_tickets`, `session`, `audit_log`, `portal_account_reconciliation`, `documents`, `verification`, `requests`, `public_knowledge`, `audit_log_demo`, `service_pricing_tax`, `wallet_transaction`, `service_request_document`, `withdrawal_request`, `profiles`, `clients`, `billing_offers`, `service_document`, `agent_wallet`, `account`, `tasks`, `daily_progress_report`, `task`, `extension_sessions`, `document_field_value`, `document_submission_history`, `employees`, `lead`, `notification`, `portal_audit_events`, `commission`, `portal_session_revocations`.

---

## 3. Database Custom Types (ENUMs)

The database schema utilizes 8 custom PostgreSQL ENUM types that must be preserved:

| Enum Name | Allowed Values |
|---|---|
| `Role` | `EMPLOYEE`, `CUSTOMER`, `AGENT`, `ADMIN` |
| `ReferralSource` | `SELF`, `AGENT` |
| `LeadStatus` | `PENDING`, `CLAIMED`, `EXPIRED` |
| `FieldType` | `TEXT`, `TEXTAREA`, `NUMBER`, `DATE`, `PHONE`, `EMAIL`, `SELECT`, `RADIO`, `CHECKBOX`, `PHOTO`, `FILE` |
| `DocumentStatus` | `PENDING`, `SUBMITTED`, `APPROVED`, `REJECTED` |
| `ServiceRequestStatus` | `DRAFT`, `SUBMITTED`, `PENDING`, `IN_REVIEW`, `DOCUMENTS_REQUIRED`, `PROCESSING`, `PAYMENT_PENDING`, `COMPLETED`, `DELIVERED`, `REJECTED`, `CANCELLED` |
| `CommissionType` | `PERCENTAGE`, `FLAT` |
| `CommissionStatus` | `PENDING`, `APPROVED`, `PAID`, `REJECTED` |

---

## 4. Stored Procedures & RPC Functions (26 Functions)

The `public` schema contains 26 PostgreSQL functions invoked via Supabase RPC (`/rest/v1/rpc/<name>`):

| Function Name | Return Type | Security Context | Purpose in vFINFIT |
|---|---|---|---|
| `portal_active_session` | `jsonb` | `SECURITY DEFINER` | Validates session cookies, returns user identity, enforces MFA |
| `portal_complete_client_registration` | `jsonb` | `SECURITY DEFINER` | Finalizes client onboarding and creates `customer` record |
| `portal_complete_invitation` | `jsonb` | `SECURITY DEFINER` | Handles team / employee invitation token redemption |
| `portal_update_client_profile` | `jsonb` | `SECURITY INVOKER` | Updates client phone and display name in `user` and `customer` |
| `portal_update_employee_profile` | `jsonb` | `SECURITY INVOKER` | Updates employee details with role verification |
| `portal_create_request` | `jsonb` | `SECURITY DEFINER` | Creates a new `service_request` and logs to `application_history` |
| `portal_update_request` | `jsonb` | `SECURITY DEFINER` | State machine transition for service requests |
| `portal_issue_invoice` | `jsonb` | `SECURITY DEFINER` | Generates official invoice, calculates GST, sets invoice number |
| `portal_reconcile_invoice` | `jsonb` | `SECURITY DEFINER` | Reconciles invoice payments against bank / cash records |
| `portal_reconcile_cashfree_payment` | `jsonb` | `SECURITY DEFINER` | Atomic verification of Cashfree webhook settlements |
| `portal_resolve_reconciliation` | `jsonb` | `SECURITY DEFINER` | Closes manual payment discrepancies |
| `portal_submit_document` | `jsonb` | `SECURITY DEFINER` | Links uploaded storage files to a `service_request` |
| `portal_manage_service` | `jsonb` | `SECURITY DEFINER` | Admin CRUD operations on service catalog |
| `portal_manage_resource` | `jsonb` | `SECURITY DEFINER` | Manages document types, pricing tiers, and tax rules |
| `portal_capture_callback` | `jsonb` | `SECURITY DEFINER` | Records client callback requests from website forms |
| `portal_rate_limit` | `boolean` | `SECURITY DEFINER` | Sliding-window IP rate limiter for public endpoints |
| `portal_claim_emails` | `jsonb` | `SECURITY DEFINER` | Worker function to lock and process batches of queued emails |
| `portal_claim_deliveries` | `jsonb` | `SECURITY DEFINER` | Worker function to lock and process client deliverables |
| `portal_email_event` | `void` | `SECURITY DEFINER` | Ingests Resend webhook event payloads |
| `portal_change_account` | `jsonb` | `SECURITY DEFINER` | Switches client organization context |
| `assign_next_employee` | `text` | `SECURITY DEFINER` | Round-robin load balancer assigning incoming requests to staff |
| `search_customers_fuzzy` | `setof customer` | `SECURITY DEFINER` | Trigram fuzzy search on client names, emails, and phones |
| `show_trgm` | `text[]` | `SECURITY INVOKER` | Debug utility for `pg_trgm` similarity |
| `show_limit` | `real` | `SECURITY INVOKER` | Returns trigram similarity threshold |
| `app_user_role` | `text` | `SECURITY DEFINER` | Extracts role claim from JWT session |
| `current_user_role` | `text` | `SECURITY DEFINER` | Resolves caller role from auth context |

---

## 5. Extensions & Realtime Configuration

### 5.1 PostgreSQL Extensions
- `uuid-ossp` (v1.1): UUID generation functions (`uuid_generate_v4()`).
- `pgcrypto` (v1.3): Cryptographic hashing, random bytes, HMAC functions.
- `pg_trgm` (v1.6): Trigram matching for fast fuzzy customer search.
- `pg_stat_statements` (v1.10): Query execution and performance statistics.
- `pg_graphql` (v1.5): GraphQL endpoint generation.
- `pg_net` (v0.8): Asynchronous HTTP requests from PostgreSQL triggers.

### 5.2 Realtime Publication
- **Publication Name**: `supabase_realtime`
- **Published Tables**: `public.service_request`
- **Replica Identity**: `FULL` (allows listeners on client and admin dashboards to receive complete before/after row diffs on request status changes).

---

## 6. Authentication & User Base Audit

The project contains **18 active user accounts** in `auth.users`:

### 6.1 Role Breakdown
- **ADMIN** (4 accounts): `admin@vfinfit.in`, `admin@finfit.in`, `singh.variz19@gmail.com`, `singh.variz31@gmail.com`
- **AGENT / KIOSK** (1 account): `kiosk@vfinfit.in`
- **CUSTOMER / CLIENT** (13 accounts): `client@vfinfit.in`, `rohit.verma@vfinfit.in`, `priya.nair@vfinfit.in`, `aravind.sharma@vfinfit.in`, `tanishkasingh3122@gmail.com`, `viraj.jamnal@gmail.com`, `arnav231213@gmail.com`, `ease.automation.ai@gmail.com`, `24bcs10978@gmail.com`, `browser-client-mvgcbkra@vfinfit.invalid`, `singh.vari31@gmail.com`, `petalslittle00@gmail.com`, `vfinfit_workflow_test_...`

### 6.2 Authentication Providers
- **Email / Password**: 16 accounts
- **Google OAuth**: 2 accounts (`singh.variz19@gmail.com`, `arnav231213@gmail.com`)
- **Email Confirmation**: 16 confirmed, 2 unconfirmed (`petalslittle00@gmail.com`, `vfinfit_workflow_test_...`)

---

## 7. Supabase Storage Audit

The project has **3 storage buckets** containing **23 files** across two private buckets:

### 7.1 Buckets
1. `client-docs` (Private, `public=false`): Stores client invoices, signatures, KYC documents.
2. `documents` (Private, `public=false`): Stores PAN cards, Aadhaar images, client HEIC uploads.
3. `progress-reports` (Private, `public=false`): 0 files.

### 7.2 Complete File Inventory

| Bucket | Object Path | File Size | MIME Type |
|---|---|---|---|
| `client-docs` | `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1784925240775-signature.png` | 840,803 B | `image/png` |
| `client-docs` | `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787311609965-Invoice_INV-2026-783.pdf` | 264,113 B | `application/pdf` |
| `client-docs` | `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787312014738-Invoice_INV-2026-775.pdf` | 264,150 B | `application/pdf` |
| `client-docs` | `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787316247909-Invoice_INV-2026-154.pdf` | 264,146 B | `application/pdf` |
| `client-docs` | `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787327385183-Invoice_INV-2026-761.pdf` | 289,187 B | `application/pdf` |
| `client-docs` | `434bfc24-c8d7-4c46-8960-f17ca45d8fdb/1787328304840-Invoice_INV-2026-145.pdf` | 282,545 B | `application/pdf` |
| `client-docs` | `622a547a-0bb2-41be-b4b8-5e26be13b1d1/1784584470057-medical.jpg` | 216,500 B | `image/jpeg` |
| `client-docs` | `8d7a6bc7-1d15-4270-8c99-6fdd5bdd9a33/1784584214677-medical.jpg` | 216,500 B | `image/jpeg` |
| `client-docs` | `8d7a6bc7-1d15-4270-8c99-6fdd5bdd9a33/1787291135823-Invoice_INV-2026-471.pdf` | 265,111 B | `application/pdf` |
| `client-docs` | `8d7a6bc7-1d15-4270-8c99-6fdd5bdd9a33/1787316276499-Invoice_INV-2026-320.pdf` | 265,191 B | `application/pdf` |
| `client-docs` | `8d7a6bc7-1d15-4270-8c99-6fdd5bdd9a33/1787560681197-aadhar.jpg` | 1,254,008 B | `image/jpeg` |
| `client-docs` | `c0000000-0000-0000-0000-000000000001/1784583679045-rohit-pan-test.png` | 70 B | `image/png` |
| `client-docs` | `unsorted/1784583654058-jarvis-test.png` | 70 B | `image/png` |
| `documents` | `179c1386-67e2-498a-bb64-5bb8150e94fd/1784975856314_dummy-id.pdf` | 24 B | `application/pdf` |
| `documents` | `4a3f60ee-483f-4830-a074-d3a253f7d5ee/1787560930351-pan.jpg` | 1,402,788 B | `image/jpeg` |
| `documents` | `8fc68e6c-6f67-403a-be7f-c0cc33c83f70/1785011264189_screen39.png` | 403,943 B | `text/plain` |
| `documents` | `9df65b29-9524-4367-9b14-d1658b31675b/1784984483815_signature.png` | 840,803 B | `image/png` |
| `documents` | `b3b101a0-c337-4148-8646-21c6101a921e/1785595371473_IMG_1418.PNG` | 249,638 B | `image/png` |
| `documents` | `cc3fb45e-e6d0-4ee2-87f2-c06a6d8f3b3b/1786336734409_IMG_1543.heic` | 1,722,180 B | `application/octet-stream` |
| `documents` | `cc3fb45e-e6d0-4ee2-87f2-c06a6d8f3b3b/1786336749965_IMG_1542.heic` | 1,877,270 B | `application/octet-stream` |
| `documents` | `cd62971e-2d82-4386-af6f-5c1a5843121b/1785384329292_signature_compressed_page-0001 (1).jpg` | 100,489 B | `image/jpeg` |
| `documents` | `cd62971e-2d82-4386-af6f-5c1a5843121b/1785384359862_signature_compressed_page-0001 (1).jpg` | 100,489 B | `image/jpeg` |
| `documents` | `cd62971e-2d82-4386-af6f-5c1a5843121b/1785384378104_signature_compressed_page-0001 (1).jpg` | 100,489 B | `image/jpeg` |

---

## 8. Codebase Reference Map

The codebase references the Supabase integration across **184 distinct files**:
- **Core Server & API Routes**: `ai-agent/server/server/index.js`, `ai-agent/server/server/db.js`, `ai-agent/server/server/web-auth.js`, `ai-agent/server/server/audit.js`, `ai-agent/server/server/portal.js`
- **Web Frontend**: `website/src/services/supabaseAuth.js`, `website/dist/js/supabase-auth.js`, `website/dashboard.html`, `website/portal.html`, `website/mobile.html`
- **Mobile Client App**: `apps/vfinfit-mobile-client/dist/index.html`, `apps/mobile-web/mobile.html`
- **Backend Services**: `backend/src/src/lib/utils/auth.ts`, `backend/src/src/lib/config/env.ts`, `backend/src/prisma/schema.prisma`
- **Database Migrations**: `backend/src/prisma/migrations/*` (25 migrations), `supabase/migrations/*` (5 migrations)
- **WhatsApp Microservice**: `finfit whatsapp/src/lib/ai/admin-client.ts`, `finfit whatsapp/supabase/migrations/*` (42 migrations)
- **Smoke Tests**: `scripts/verify-all-roles-auth.cjs`, `scripts/live-release-smoke.cjs`, `tests/auth-rebuild.test.cjs`
