# VFinFit single implementation plan

Prepared 10 September 2026; release status updated 14 September 2026. This document combines the authentication/email implementation plan with the feature notes from the four uploaded images.

## Release status

The **non-payment-gateway platform is implemented and production-verified**. The website, `/new` client entry, `/dashboard.html`, client, kiosk, employee and administrator workspaces, backend sessions, signup, email verification, password login, email OTP, recovery, logout, role routing, assignments, service applications, documents, vault, billing records, callbacks, notification queues, public/admin AI boundaries and browser extension access are connected to Supabase and the protected backend. The production role journeys, real auth email delivery, callback database/Google Sheet delivery, unit/integration tests, build, browser tests and health checks passed at `https://www.vfinfit.com`.

The whole platform uses the same backend contract and role boundaries. The payment gateway is intentionally excluded. Meta WhatsApp delivery is correctly queued and observable but cannot be called provider-complete until a Meta business administrator grants the token's system user the WABA `DEVELOP` task and Meta approves the new callback and receipt templates. Supabase leaked-password protection and provider credential rotation also require the corresponding provider consoles. The verification matrix below separates working application behavior from those external account controls.

Use [`docs/CANONICAL_FILE_MAP.md`](CANONICAL_FILE_MAP.md) to edit the files that actually feed production. Generated copies are synchronized by the build and should not be edited directly.

## Final product

VFinFit will become one connected operations platform with one real account system, one backend authority and four controlled workspaces:

| Workspace | User type | Purpose |
| --- | --- | --- |
| Client panel | `CUSTOMER` | Clients create accounts, view services, apply, track applications, manage their vault, invoices, receipts and delivered documents. |
| Kiosk workspace | `AGENT` | Kiosk operators register leads, create applications on behalf of clients, upload documents, collect payments through approved methods and track assigned work. |
| Employee workspace | `EMPLOYEE` | Internal employees process applications, review documents, update statuses, prepare deliverables and work from assigned queues. |
| Admin panel | `ADMIN` | Admins manage users, kiosks, employees, clients, offers, document schemas, invoices, receipts, payments, application approvals, AI configuration and audit activity. |

The website will remain the public front door. It will include services, working navigation, callback requests, client panel entry, WhatsApp contact, Instagram reel placement and the public Trust Agent AI. The employee workspace should not be promoted as a public website link unless VFinFit wants staff login exposed there; it can remain accessible through a direct staff login route.

The most important product rule is this: a login tab, route name or browser value never decides authority. The backend decides every request from the verified Supabase identity, database role, account status, assignment and resource ownership.

## Current facts after the release audit

The repository now has one production build path and one protected contract for all four roles. The following findings describe the released state and the provider controls that still require account-owner access.

| Area | Current finding | Required direction |
| --- | --- | --- |
| Production API | Vercel routes requests through the Express API and protected portal handlers. | Keep new portal features on the same backend contract. |
| Auth checks | Backend identity resolves verified email, role, status, MFA, client ownership, kiosk assignment and employee profile. | Preserve the same guard for every future action. |
| Client portal | Client routes load only backend-scoped services, requests, invoices, notifications and deliverables. | Preserve empty/loading/error states and add coverage when features expand. |
| Staff workspaces | Kiosk, employee and administrator password sessions and role routes passed the production smoke suite. | Keep staff creation invitation-only and review assignments regularly. |
| Signup and recovery | Signup waits for verification; password, OTP and recovery use backend-managed cookies and real provider delivery. | Monitor delivery and abuse rate limits. |
| Email | Auth mail and durable transactional outbox delivery use Supabase/Resend with signed webhook reconciliation. | Monitor bounce/failure activity and rotate provider secrets. |
| Database policies | Operational browser access is default-deny; backend ownership and assignment checks and migrations are applied to production. | Review new tables/functions before each release. |
| Secrets | Privileged values are environment-only and ignored by Git; active clients use a modern publishable Supabase key. | Rotate provider keys present in private Git history and enable leaked-password protection through an authorized provider console. |
| Generated files | `dashboard/` and `website/public/` are synchronized copies. | Edit root canonical files and run the build; do not hand-edit mirrors. |

Production verification used disposable test identities and removed them after testing. No customer records were used as test fixtures.

## Roles and permissions

VFinFit should use four account roles in the application database: `CUSTOMER`, `AGENT`, `EMPLOYEE` and `ADMIN`.

`CUSTOMER` accounts can be created publicly. They can only see their own profile, own applications, own documents, own invoices, own receipts and company-delivered documents issued to them.

`AGENT` accounts are invite-only. They belong to a kiosk or office assignment. They can register leads, create customer/application records on behalf of clients, upload requested documents, start invoices or payment requests when allowed, and see only records assigned to their kiosk or explicitly assigned to them.

`EMPLOYEE` accounts are invite-only. They work internal queues. They can review submitted documents, request missing documents, update processing statuses, prepare deliverables, upload final documents and communicate through approved templates. Employees should not have blanket admin access.

`ADMIN` accounts are invite-only and high trust. They manage users, roles, account status, assignments, document schemas, offers, service catalogs, invoices, receipts, payment reconciliation, AI configuration and audit logs. Admin login should require MFA.

Role switching must be an explicit admin action with an audit trail. Changing a role must not delete client history, kiosk history, payment history or uploaded documents. If a user should lose access, suspend or archive the account instead of destroying operational records.

## Account and login system

Supabase Auth should remain the identity provider for password login, email verification, OTP and password recovery. VFinFit should not implement its own password hashing or custom email codes.

The browser should authenticate through a same-origin backend API. The backend should store Supabase session tokens in Secure, HttpOnly, SameSite cookies and expose one frontend auth service. React screens should not copy tokens or permissions into multiple localStorage keys. The backend should add CSRF protection, origin checks, strict CORS and safe local development behavior.

Every protected request must check:

1. The Supabase user exists and the token is valid.
2. The email is verified when the flow requires verified email.
3. The application user row exists.
4. The account is active and not suspended.
5. The database role matches the destination.
6. The user owns or is assigned to the requested resource.
7. Admin-sensitive actions have MFA assurance.

Login destinations:

| Login result | Route |
| --- | --- |
| Client | `/client` |
| Kiosk operator | `/kiosk` |
| Employee | `/employee` |
| Admin | `/admin` |

If the wrong role tries to open a workspace, show a clear access message and offer the correct destination. Do not let the frontend "hide" unauthorized features while still allowing API access.

## Account journeys

### Client signup

The client selects create account, enters name, email, password and optional phone. The backend normalizes the email, validates inputs, rate-limits attempts and creates a `CUSTOMER` registration. The UI then shows "check your email" with resend and change-email options. It should not redirect into the client panel until verification and provisioning are complete.

After email verification, the backend completes the profile and links any existing customer/service records only when ownership is verified. If there are multiple or conflicting matches, the record goes to admin reconciliation. A welcome email is sent only after verification and provisioning succeed.

### Staff creation

Kiosk, employee and admin accounts are created by admin invitation. Admin selects role, assignment, permissions and destination. The invite email lets the user set a password or use OTP. The first admin setup must be a controlled bootstrap process, not public signup.

### Password login

All roles can use email and password. After Supabase validates credentials, VFinFit resolves the database role and redirects to the correct workspace. A staff member cannot become admin by opening `/admin`, and a client cannot become kiosk by using a kiosk tab.

### Email OTP login

All roles can use email OTP. OTP should not create staff accounts. For public client signup, OTP account creation can be allowed only through the explicit client registration flow. For kiosk, employee and admin, OTP must require an existing invited account.

### Forgot password

Forgot password must work for clients, kiosks, employees and admins. The recovery callback must validate the recovery session, show loading/expired/used/success states, let the user set a new password, then require fresh login. Admin recovery should preserve MFA requirements.

### Logout and session revocation

Logout clears local app state and revokes the managed session where possible. Sensitive actions should validate the current server-side session state, because deleting or signing out a Supabase user does not instantly invalidate every previously issued access token.

## Email and notification system

There are two email categories:

| Category | Provider path | Examples |
| --- | --- | --- |
| Auth email | Supabase Auth SMTP configured with Resend SMTP | Verification, OTP, recovery, invite links |
| Transactional email | VFinFit backend outbox using Resend API | Welcome, invoice, receipt, document request, application updates, callback notices |

The backend should own a durable `portal_email_outbox` table. Every business action writes an idempotent email job with template key, recipient, payload, related entity and idempotency key. A worker claims due messages, marks them sending, calls Resend, stores provider IDs and records final delivery through webhook events. Failed jobs retry with backoff and a maximum-attempt policy.

Admin should have an email activity screen showing queued, accepted, delivered, bounced and failed messages. User-facing screens should not claim an email was sent if the provider call failed.

WhatsApp notifications should follow the same principle: business event first, durable notification record second, provider delivery third. Callback requests and invoice/receipt sending can go to WhatsApp, email and portal inbox, but the system must log what was attempted and what succeeded.

## Core data model

The implementation needs a clean operational model around these records:

| Entity | Purpose |
| --- | --- |
| `users` | Auth-linked user profile, role, status and MFA/admin flags. |
| `customers` | Client identity and contact profile. A customer may exist before login if created by kiosk/admin. |
| `kiosks` | Kiosk/branch profile, assignment and operational status. |
| `employee_profiles` | Internal employee profile, teams, skills and assignment rules. |
| `services` | VFinFit service catalog visible on website and panels. |
| `service_requests` / `applications` | Client application lifecycle, status, owner, source and assigned staff. |
| `document_schemas` | Versioned requirements for each service or application type. |
| `documents` | Uploaded files, metadata, owner, uploader, review status and version. |
| `client_vault_items` | Final company-delivered documents visible to the client. |
| `invoices` | Issued billing documents with snapshot values. |
| `invoice_items` | Line items, discounts, coupons and taxes if used. |
| `payments` | Payment attempts, collected amounts, method, collector and reconciliation state. |
| `receipts` | Proof issued after authorized payment confirmation or admin reconciliation. |
| `callback_requests` | Website callback leads and source tracking. |
| `notification_outbox` | Email, WhatsApp and portal notification jobs. |
| `audit_events` | Actor, action, target, before/after summary, IP/device when available. |

Draft records may change in real time. Issued invoices, receipts and delivered documents should be immutable snapshots, with correction records if something changes later.

## Application lifecycle

Applications should move through a controlled lifecycle:

| State | Meaning |
| --- | --- |
| Draft | Started by client, kiosk or admin; not yet submitted. |
| Submitted | Client or kiosk has submitted the request. |
| Under review | Employee/admin is checking the request and documents. |
| Documents required | Missing or rejected documents have been requested. |
| Processing | VFinFit is working on the service. |
| Payment pending | Invoice/payment action is required. |
| Completed | Work is finished and deliverables are ready. |
| Delivered | Final documents are in the client vault. |
| Rejected | VFinFit rejected the application with reason. |
| Cancelled | Client or authorized staff cancelled with reason. |

Every status change stores actor, timestamp, reason, previous status and new status. Employees should work from assigned queues; admins can reassign and override with audit logs.

## Document and vault system

Documents have two different meanings and should not be mixed.

Submitted documents are materials the client or kiosk uploads for processing. These need schema validation, file type/size rules, virus scanning where available, review status, rejection reason and version history.

Delivered documents are final company outputs placed in the client vault. These should be read-only for the client, visible in the client panel and downloadable through secure backend routes. Kiosks and employees can upload delivered documents only if their role and assignment allow it.

Document schemas must be versioned. If admin changes required documents for a service, existing applications should keep the schema version they were created with unless explicitly migrated.

## Invoice, payment and receipt system

The invoice generator should be a real billing module, not just a visual page.

Admin and allowed kiosk/employee users can create an invoice from a customer/application. The form pre-fills client details and service details from the backend. Users can add items, discounts, coupons and paid amount when permitted. The total generates a payment QR or payment link tied to the exact invoice/payment intent.

Scanning a QR code is not the same as paid. Payment becomes confirmed only through a payment-provider event, verified bank/UPI reconciliation or authorized admin reconciliation. Receipts are issued after confirmation and remain linked to the invoice and payment record.

Invoices and receipts should be sent to the client portal, email and WhatsApp when configured. Each send attempt is logged in notification history.

## Website, callbacks and public AI

The public website should include:

1. Attractive responsive design with working tabs and service pages.
2. Floating latest Instagram reel area.
3. Floating WhatsApp chat link.
4. Client panel link.
5. Callback request form.
6. Public Trust Agent AI.

Callback requests should write to the backend first. From there the system can sync to the VFinFit lead sheet, notify the team on WhatsApp and show the lead in admin. If Google Sheets is used, it should be treated as a downstream integration, not the primary database.

The public Trust Agent AI should answer using approved website/service knowledge and approved pseudo R&D material. It should not access private client documents, staff notes, invoices or internal admin data.

## Admin AI and browser extension

The admin AI can become an operations assistant, but it must call the same backend actions as humans and obey the same permissions. Example commands:

| Command | Required backend behavior |
| --- | --- |
| "Create a client" | Create a customer draft or invited account through validated API. |
| "Send invoice" | Create or select an issued invoice, enqueue notification, audit action. |
| "Send receipt" | Confirm receipt eligibility, enqueue notification, audit action. |
| "Show pending documents" | Query only authorized application/document queues. |

The browser extension is the hardest feature and should come after the backend is stable. It should authenticate with VFinFit, show company/client/application context inside approved browsers, upload documents to the correct vault, and prevent WhatsApp-style document confusion. It must not use broad admin tokens in the browser. Every upload and lookup needs assignment checks and audit logs.

## Security and compliance work

Before production launch:

1. Remove all service-role, Resend and webhook secrets from source files and fallback config.
2. Rotate exposed credentials.
3. Require environment variables for privileged keys.
4. Enable leaked-password protection in Supabase Auth.
5. Review privileged database functions, set fixed search paths and revoke public execution unless intentionally exposed.
6. Replace broad RLS policies with ownership and assignment checks.
7. Move direct browser Data API/Storage access behind same-origin authorized routes where needed.
8. Add audit logs for admin, employee and kiosk actions.
9. Add rate limits for signup, OTP, recovery, callback and login attempts.

Supabase authorization must not depend on user-editable `user_metadata`. Role and account status should live in the application database or trusted app metadata managed only by the backend.

## Implementation phases

### Phase 0: Baseline and cleanup

Freeze the current auth contract, inventory every login and protected data path, remove fake/legacy auth entry points from reachable builds, remove secret fallbacks and prepare credential rotation. Confirm which backend is canonical for production and document compatibility needs for any mobile or legacy consumers.

Deliverable: clean implementation branch, auth route inventory, secret-removal patch, migration reconciliation list.

### Phase 1: Database foundation

Add or reconcile role/status fields, employee profiles, kiosk assignments, account invites, application status history, document schema versions, invoice/payment/receipt tables, callback requests, notification outbox and audit events. Apply RLS with strict customer ownership and staff assignment policies.

Deliverable: reviewed migrations, local/preview database validation, RLS tests for client/kiosk/employee/admin access.

### Phase 2: Unified auth and email

Implement backend-managed sessions, shared login/signup/OTP/recovery APIs, staff invitations, admin MFA enforcement, verification callback lifecycle and durable auth-related transaction emails. Configure Supabase Auth SMTP through Resend.

Deliverable: working client signup, staff invite, password login, OTP login, forgot password and logout flows.

### Phase 3: Workspace shells

Build true `/client`, `/kiosk`, `/employee` and `/admin` shells. Each workspace loads from backend-authorized APIs and shows the correct empty/loading/error/access-denied states. Remove seeded data from production-facing panels.

Deliverable: role-correct navigation and dashboards with protected API data.

### Phase 4: Leads, applications and documents

Connect callback requests, kiosk lead registration, client applications, employee review queues, document upload/review and client vault delivery. Add status history, document versioning and notifications for missing documents and completion.

Deliverable: end-to-end application flow from lead to delivered vault document.

### Phase 5: Billing and receipts

Implement invoice generator with prefilled client/application data, line items, discounts, coupons, payment QR/link, paid amount controls, payment reconciliation and receipt generation. Send invoices/receipts to portal, email and WhatsApp.

Deliverable: traceable invoice-to-payment-to-receipt flow.

### Phase 6: Admin operations

Implement user management, add/delete/suspend user, role switching, kiosk/employee assignments, application approve/reject/delete rules, offers, service catalog, document schema editor, payment history, email activity and audit log viewer.

Deliverable: admin panel that can operate the business without database/manual edits.

### Phase 7: AI and extension

Implement public Trust Agent with approved knowledge only. Implement admin AI actions through audited backend tools. Build browser extension after backend document and permission APIs are stable.

Deliverable: safe public AI, safe admin AI tools, extension proof of concept for document lookup/upload.

### Phase 8: Production hardening

Run browser tests for all account journeys, API authorization tests, RLS tests, email delivery tests, callback tests, invoice/receipt tests and role-mismatch tests. Verify production environment variables, Supabase settings, Resend webhooks, cron/worker frequency and deployment rollback plan.

Deliverable: launch checklist signed off with test evidence.

## Verification matrix

| Flow | Must prove | Release status |
| --- | --- | --- |
| Client signup | Email verification required and profile provisioned only after verified registration. | **Verified live** |
| Client login | Client reaches `/client` and cannot access staff APIs. | **Verified live** |
| Client OTP login | Existing client receives and verifies an email code. | **Verified live** |
| Client forgot password | Recovery link opens the reset flow and requires fresh login. | **Verified live** |
| Client portal data | Services, applications, invoices and vault data are scoped to the authenticated client. | **Verified live** |
| Kiosk, employee and admin login | Role-specific workspace and assignment rules work for each staff role. | **Verified live for all three staff roles; admin MFA gate verified** |
| Callback and Google Sheet | Database-first capture and downstream delivery are connected. | **Verified live** |
| Documents and client vault | Ownership, assignment, file checks, cleanup and final delivery rules are enforced. | **Implemented and covered by authorization/integration tests** |
| Email notifications | Durable queue, retries, Resend IDs and signed webhook events work. | **Verified live, including real auth-email delivery** |
| WhatsApp notifications | Durable jobs reach the configured Meta account and use approved templates. | **Application path verified; blocked by Meta WABA `DEVELOP` grant and two pending templates** |
| Payment | QR/link payment is confirmed through a provider or authorized reconciliation. | **Payment gateway intentionally excluded** |
| Admin changes | Role, schema, offer and application decisions are audited. | **Implemented; privileged APIs correctly require administrator MFA** |

## What the finished experience looks like

A client visits the VFinFit website, requests a callback or creates an account, verifies email and enters a clean client panel. They can apply for services, upload documents, track progress, see invoices and reconciled payments, download receipts and receive final documents in their vault.

A kiosk operator logs into the kiosk workspace, registers walk-in clients, creates applications, uploads documents on the client's behalf, records approved offline billing steps and tracks assigned applications.

An employee logs into the employee workspace, sees assigned applications, reviews documents, asks for missing files, updates processing states and uploads final deliverables.

An admin logs into the admin panel with stronger security, sees the full business overview, manages users and roles, controls schemas/offers/services, approves or rejects applications, monitors payments, sends invoices/receipts, checks email/WhatsApp delivery and audits all important actions.

The system behaves like one product, not separate mock pages: one identity, one backend, one source of truth and role-specific panels connected to real data.
