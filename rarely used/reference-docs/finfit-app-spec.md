# FinFit App — Product & Technical Specification

## 1. Overview

FinFit is a service-management platform connecting **clients**, **employees**, and **admin** around government-related service requests (e.g., tax filings, registrations, compliance work). Clients apply for services through a Lenskart-style catalog interface, employees process and track those services (including on external government portals), and admin oversees the whole operation.

**Two apps, one backend:**
- **Client App** — service catalog, application tracking, document vault
- **Employee/Admin App** — shared codebase, role-gated UI (admin sees everything employees see, plus admin-only controls)

**Shared authentication:** one login screen for all three roles. On login, the system reads the user's `role` (client / employee / admin) and routes to the correct app/dashboard.

---

## 2. Client App

### 2.1 Service Catalog (Lenskart-style)
- Browse available services (cards/grid with images, description, price, estimated turnaround)
- Filter/search by category (tax, registration, compliance, etc.)
- "Apply Now" → intake form (documents/details required for that service) → submits an Application

### 2.2 Application Tracking
- List of the client's applications with status badges:
  - `Submitted` → `In Review` → `Processing on Govt Portal` → `Document Ready` → `Completed`
- Tap into an application to see timeline/history and any employee notes visible to the client

### 2.3 Document Vault
- All final outcome documents (once pushed by an employee) appear here, organized by service/date
- Download/view only — client cannot edit
- Notification (push/in-app) when a new document lands in the vault

### 2.4 Homepage Feeds
- **Instagram reels** — auto-pulled from company's Instagram Business account
- **Tax news** — auto-aggregated India tax-related news

---

## 3. Employee App

### 3.1 Tab: FinFit Chatbot
- Internal assistant for employees — quick answers on service SOPs, status lookup, drafting client replies

### 3.2 Tab: Service Requests
- Queue of client applications assigned to this employee
- Each request shows client details, service type, uploaded documents, current status
- Status update controls (see Section 5 — Hybrid Status Update Workflow)

### 3.3 Tab: To-Do
- Tasks assigned by CEO/admin, with due dates and priority
- Mark complete, add notes/attachments

### 3.4 Tab: Customer List
- All customers this employee handles
- Per-customer: payment history, past services, contact info
- **Invoice generation**: auto-fills client name, address, service rendered → generates invoice → emails to client

---

## 4. Admin App

Contains **everything in the Employee App**, plus:

### 4.1 Extended To-Do Tab
- **Assign Work** — assign a task to one employee, multiple employees, or broadcast to all employees
- View completion status of assigned tasks across the team

### 4.2 Admin-Only Additions
- **Audit log** — who changed what status/document, when
- **Employee performance dashboard** — services closed, avg turnaround time per employee
- **Revenue & payment analytics** — company-wide, filterable by client/service/date
- **Service catalog management** — add/edit/price/retire services shown in the client app
- **Role & permission management** — promote/demote, deactivate accounts

---

## 5. Hybrid Government-Status-Update Workflow (Automation + Human Fallback)

Full automation of government portals is unreliable (CAPTCHAs, OTP 2FA, session timeouts, ToS restrictions), so status updates use a **hybrid model**: automation does the routine checking; a human handles anything automation can't get through.

**Flow:**
1. **Scheduled automation (n8n)** attempts to log in and check status on the relevant government portal at a set interval (e.g., every few hours) for each in-progress application.
2. **If successful** → status auto-updates in the app, client sees new status immediately, no human involved.
3. **If blocked** (CAPTCHA, OTP, portal error, session expired) → the application is auto-flagged "Needs Manual Check" and the assigned employee gets a notification.
4. **Employee manually logs into the portal**, checks status, updates it in the app (dropdown/status form).
5. **If a document is generated** on the government site (auto-detected or manually confirmed by employee) → employee gets a "Document Ready" notification → reviews the document in-app → clicks **"Send to Vault"** → file appears in the client's vault → client is notified.

**Security note:** government portal credentials, if stored at all, should be encrypted at rest (secrets manager, not plain database fields) and access-logged. Given ToS risk, credentials should ideally be entered per-check rather than persistently stored where the portal disallows automated access.

---

## 6. Automated Content Feeds

| Feed | Source | Method |
|---|---|---|
| Instagram reels | Company's Instagram Business/Creator account | Instagram Graph API, polled or webhook, auto-embedded on client homepage |
| Tax news | Income Tax India press releases / news APIs | n8n scheduled workflow, filtered by "India tax" keywords, deduped, pushed to homepage feed |

---

## 7. Suggested Additional Features

**For Employee App:**
- Notifications center (all alerts — new requests, docs ready, task deadlines — in one place)
- SLA/turnaround tracker (flags services approaching or past expected completion time)
- Document template library (standard letters/forms)
- Internal comment thread per service request (keeps client-employee-admin communication attached to the ticket)

**For Admin App:**
- Assign to specific employee/team, not just broadcast-to-all
- Company-wide SLA breach report
- Client satisfaction / feedback tracking

**For Client App:**
- In-app support/chat with assigned employee
- Referral program
- Payment gateway integration for service fees
- Reminders for documents client still needs to upload

---

## 8. Suggested Tech Stack

- **Frontend:** React / Next.js — two apps (client; employee+admin with role-gated routes)
- **Backend / DB / Auth / Storage:** Supabase (Postgres + Row-Level Security for role separation + Auth + Storage for the vault)
- **Automations:** n8n — Instagram feed, tax news feed, scheduled govt-status checks, notifications
- **RPA fallback layer:** Playwright/Puppeteer script triggered by n8n for the automated portal-check step
- **Push notifications:** Firebase Cloud Messaging or OneSignal

---

## 9. Core Data Model (high-level)

- `users` (role: client / employee / admin)
- `services` (catalog: name, description, price, category)
- `applications` (client_id, service_id, status, assigned_employee_id, created_at)
- `documents` (application_id, file_url, visible_to_client boolean, uploaded_by)
- `tasks` (assigned_by, assigned_to — supports multi/broadcast, due_date, status)
- `payments` (client_id, application_id, amount, invoice_url, paid_at)
- `feed_items` (type: instagram/news, content, published_at)
