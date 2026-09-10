# VFinFit login, account and email implementation plan

Prepared 10 September 2026. Status: plan ready for review; authentication code and production settings have not been changed in this task.

## Intended final product

VFinFit will have one account system with three clearly separated destinations. A verified backend identity decides access. Choosing a login tab, changing a URL, or editing browser storage never changes permissions.

| Person | How the account is created | Sign-in options | Destination and access |
| --- | --- | --- | --- |
| Client (`CUSTOMER`) | Public registration followed by email verification; existing service records linked only after verified ownership | Email/password or email OTP | `/client`: own requests, documents, payments and account settings |
| Kiosk operator (`AGENT`) | Authorized admin sends an invitation and assigns a kiosk | Email/password or email OTP, with the same assignment checks | `/kiosk`: assigned customers and requests, permitted documents, kiosk information and own wallet |
| Administrator (`ADMIN`) | Restricted admin invitation; controlled operator setup for the first administrator | Email/password or email OTP, followed by required authenticator verification | `/admin`: authorized administration, invitations, users, kiosk assignments, account status and email activity |

Email OTP is the proposed first release because this task concerns the email system. Phone remains contact information until a separately verified phone authentication integration is implemented. Forms will stop claiming that email fields also accept mobile numbers or invented kiosk email addresses.

The scope includes restoring real access to the three workspaces and connecting their account-related controls. Existing business modules will be preserved and connected to authorized data. Seeded workspace screens will not be presented as completed backend features. Rebuilding unrelated accounting, payment processing, AI or mobile features is outside this plan; existing consumers must be checked for authentication compatibility.

## What the audit established

The repository contains substantial existing uncommitted work. Implementation must preserve it and build on the current backend identity checks.

| Finding | Evidence | What must change |
| --- | --- | --- |
| The root website API uses Express; a second Fastify authentication implementation also exists | `api/index.js:3`, `vercel.json`, `backend/src/src/modules/auth/` | Select one production authentication contract and adapt existing consumers to it |
| Main password login already validates the Supabase identity, database role and customer ownership | `js/auth-core.js:14`, `ai-agent/server/server/auth.js:41` | Preserve this guard and require it for every login method and protected request |
| All three roles currently land in one client-styled React portal | `website/src/portal-main.jsx:27`, `website/src/components/StaffLoginModal.jsx:54` | Provide separate client, kiosk and admin route shells with server authorization |
| Registration behaves differently between the two websites | `website/src/new-site/ClientAccess.jsx:23`, `website/src/pages/StitchNewWebsite.jsx:160` | One shared registration flow that waits for verification and completed provisioning |
| Staff recovery only displays contact-admin alerts; OTP is restricted to clients | `website/src/components/StaffLoginModal.jsx:153`, `js/auth-core.js:55` | Implement recovery and role-aware OTP for all three account types |
| Recovery UI opens from a query flag without a complete callback lifecycle | `website/src/new-site/NewWebsite.jsx:12`, `js/auth-core.js:60` | Validate the recovery session and render loading, expired, used and success states |
| Supabase service-role, email-provider and webhook credentials appear in source | `config/public-auth.json`, `ai-agent/server/server/auth.js`, `backend/src/src/lib/utils/notify/email.ts`, older webhook migration | Remove credential fallbacks, scan artifacts, and coordinate credential rotation before launch |
| Local code expects an email queue that the connected database does not contain | Local September migration creates `public.portal_email_outbox`; read-only production inspection found no such table or `callback_requests` | Reconcile and verify migrations before enabling dependent features |
| Live database policies allow broad kiosk reads and public inserts | `pg_policies`: `agent can read all customers`, `agent can read all payments`, and permissive service/document insert policies | Replace them with explicit ownership rules and server-controlled writes |
| Notification scheduling is daily and claims ten jobs per invocation | `vercel.json:13`, September migration's `portal_claim_emails()` | Deliver promptly with a durable worker and frequent recovery |
| A separate email outbox simulates delivery | `backend/src/src/modules/email/email-outbox.service.ts:181` | Consolidate on the real provider and durable queue |

The connected Supabase project matching the application configuration is `finfit-prod`, reported active and healthy. Schema, migrations and policies were inspected read-only. No customer records were read for this plan. Live policy findings require grant/trigger verification and access tests; RLS being enabled alone does not prove isolation.

Supabase advisors also report privileged function exposure, mutable function search paths and disabled leaked-password protection. Address relevant findings during implementation using the [function privilege guidance](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [search-path guidance](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable), and [password security guidance](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). Tables with RLS and no policies can intentionally be backend-only; do not add broad policies merely to silence informational findings.

Legacy HTML, browser-generated OTP and seeded OS components also contain unsafe fallback behavior. Current build inspection does not establish that those legacy screens are deployed. They must be retired or made harmless so they cannot reintroduce a second login system.

## Architecture decision

Keep Supabase Auth for passwords, verification, OTP, recovery and managed sessions. Keep the existing Postgres business records and canonical role names. Use the currently routed Express API as the web authentication boundary; Fastify consumers must delegate to the same identity and lifecycle rules while compatibility is maintained.

```mermaid
flowchart TD
    A[Shared VFinFit sign-in and account screens] --> B[Same-origin authentication API]
    B <--> C[Supabase Auth: credentials, codes and sessions]
    B <--> D[Postgres: role, account status and assignment]
    B --> E{Verified account and required factors}
    E --> F[Client panel]
    E --> G[Kiosk workspace]
    E --> H[Admin panel]
    C --> I[Resend SMTP: authentication emails]
    D --> J[Durable transactional email queue]
    J --> K[Worker and Resend API]
    K --> L[Delivery webhooks and admin email activity]
```

Proposed browser session design: the API manages Supabase session tokens in Secure, HttpOnly, SameSite cookies. A single frontend auth service calls this API; React screens do not copy tokens or authority into multiple localStorage keys. Add CSRF protection, strict origin checks, explicit CORS and safe local development behavior. Supabase clients that hold user sessions must be isolated per request. Concurrent refreshes must not overwrite a newer session with stale credentials.

Existing mobile or other bearer-token consumers can use a temporary adapter through the same verification and authorization code. Inventory them before removing old endpoints or changing database grants. Supabase remains the identity provider; application code will not implement password hashing or generate its own email login codes.

Inventory browser calls that currently use a Supabase user token for direct Data API or Storage access. Move them to authorized same-origin data routes or secure download endpoints before removing browser-readable sessions; successful login must not leave a workspace making anonymous data requests.

Every protected API checks the verified identity, current account status, database role and resource ownership. Admin operations also check MFA assurance. A valid token alone is insufficient. Define strict session revocation using the managed session ID and a server-checked revocation mechanism; do not assume signing out invalidates an already-issued access token immediately. [Supabase session behavior](https://supabase.com/docs/guides/auth/sessions)

## The account journeys

### 1. Create a client account

1. Client selects **Create account**, enters name, email and password; phone is optional contact information.
2. Backend normalizes the email, validates inputs, applies abuse controls and creates only a `CUSTOMER` registration.
3. Record provisioning progress. Auth identity creation and application database writes cannot be treated as one atomic transaction; use an idempotent workflow with retry and reconciliation. A partial failure must not strand the client behind a duplicate-account error.
4. Show **Check your email to verify your account**, with change-email and resend actions. Do not redirect into a protected panel yet.
5. Verification callback validates the provider token, completes the profile and resolves the authoritative identity.
6. Link any existing service/customer record only after verified ownership. Conflicting or multiple matches go to a controlled admin reconciliation workflow. Never claim records based solely on an unverified phone number or signup email.
7. Open the client panel with their real records or a useful empty state. Queue one welcome message after verification and provisioning succeed.

Repeated submissions must not create duplicate profiles, duplicate welcome emails, or a second client history. Failed registration should provide a recoverable status without revealing whether an unrelated person has an account.

### 2. Password login

Enter email and password → provider validates credentials → backend resolves role, status and assignment → satisfy any required factor → open the authorized destination.

Provide show/hide password, password-manager support, loading state and clear errors. A person who selects the wrong staff entry can be shown an explicit link to their authorized panel after authentication; the selected entry cannot change their role. An unverified account sees verification recovery, a suspended account sees an access message, and an incomplete kiosk assignment cannot enter the workspace.

### 3. Login with email OTP

Enter email → request a managed code → enter code → verify it → run the same backend checks as password login → enter the correct panel.

- Login OTP must not silently create accounts: enforce `shouldCreateUser: false` at the provider boundary.
- Show a masked destination, resend cooldown, expiry, change-email action and retry states.
- Configure a single code format and display matching input validation. Initial target: six digits, a 60-second resend cooldown and a short provider-configured validity period. Validate these settings against the actual project before release.
- Use shared server-side request limits and provider abuse controls, including failed-verification limits. Browser timers are only a convenience.
- Verify the challenge purpose so a recovery or invitation flow cannot be consumed as an ordinary login action.
- Admin OTP login still requires a separate authenticator factor. Email OTP by itself is one factor.

Supabase uses the same email implementation for OTP and magic links; the template must contain the code variable. Its email expiration setting also affects other email links, so signup, reset and invitation wording must match the selected provider setting. [Supabase email OTP configuration](https://supabase.com/docs/guides/auth/auth-email-passwordless)

### 4. Forgot password and account security

**Forgot password** is available from client, kiosk and admin sign-in. Submit email → receive a generic acknowledgement → open the recovery email → validate a real recovery session → enter and confirm a new password → revoke the required sessions → show success and return to sign-in.

The reset page must reject a manually added `?reset=1`, expired or reused links, wrong-purpose tokens, and callback errors without a valid recovery session. Test opening a link in both a clean browser and an already signed-in browser. Clean sensitive tokens from the address bar after exchange. Restrict return URLs to approved application paths.

Changing a password while signed in is a separate account-settings action requiring recent authentication. Email changes require verification of the new address and the configured old-address confirmation/notification; they must not automatically move customer history. Security emails are emitted by confirmed provider events, never by a browser claim that a change succeeded. [Supabase recovery flow](https://supabase.com/docs/guides/auth/passwords)

### 5. Kiosk and admin invitations

Admin enters the recipient email, chooses the permitted role and assigns a kiosk where required. The backend stores a pending invitation and sends an acceptance link. The recipient verifies control of that email, sets their own password, completes setup and enters the assigned workspace.

Invitation role and kiosk assignment are server-owned. Acceptance is one-time; expired, revoked and replaced invitations cannot grant access. Invitation record lifetime and the provider authentication challenge lifetime are separate: a still-valid invitation may request a fresh short-lived verification challenge.

Public signup has no staff-role selector. The first admin uses a controlled operator bootstrap; subsequent admin grants require a currently authorized administrator with MFA. Prevent removal or suspension of the last active administrator. Never email a plaintext or temporary shared password. MFA enrollment and lost-factor recovery must be included so admins cannot be permanently locked out. [Supabase authenticator MFA](https://supabase.com/docs/guides/auth/auth-mfa/totp)

### 6. Session and shared-kiosk behavior

Reload and saved links restore the correct role without flashing another panel. Missing/expired credentials return to sign-in while preserving a safe destination. Logout clears protected data and synchronizes across tabs. A different client must never see the previous client's documents or account state.

Kiosk sessions use a shorter, server-enforced idle timeout and visible expiry warning; no persistent remember-me behavior on shared devices. Client remember-me must genuinely affect persistence. Suspension, kiosk reassignment and role changes take effect at the backend on the next protected request, with session revocation for sensitive changes.

## Email implementation

Use the existing Resend integration as the delivery provider, subject to verifying its account and sending domain. Authentication delivery and transactional delivery need separate configuration even when they share a provider.

| Message group | Trigger and implementation | Expected result |
| --- | --- | --- |
| Signup confirmation, login OTP, recovery, invitation | Supabase Auth with custom Resend SMTP and versioned templates | Provider-generated, time-limited authentication message |
| Password/email change and MFA security notices | Enable the relevant Supabase notification settings | Event-backed security notification |
| Welcome, service request, status/document updates, payment/receipt/refund and callback acknowledgement | Committed server event → durable outbox → Resend API | Retryable notification tied to an actual record |
| Delivery status | Signed Resend webhook → deduplicated event store | Accurate accepted/delivered/delayed/bounced/failed/complained states |

Supabase custom SMTP must be configured in Supabase itself. Setting `RESEND_API_KEY` on the website API alone does not enable OTP or recovery delivery. Configure the verified sender, reply-to, exact callback allowlist and SPF/DKIM/DMARC without overwriting existing mail records. [Supabase SMTP guidance](https://supabase.com/docs/guides/auth/auth-smtp), [Resend SMTP integration](https://resend.com/docs/send-with-supabase-smtp)

Improve the existing `portal_email_outbox` design: atomic enqueue with business changes; unique event keys; template versions; verified recipients; bounded batches; concurrency-safe claims; provider idempotency keys; exponential retry; dead-letter handling; and recovery for crashed workers, including exhausted claims. Record provider IDs and distinguish provider acceptance from recipient-server delivery. Auth messages bypass the transactional queue so invoice backlogs cannot delay a login code.

Replace daily dispatch with prompt queue execution and a frequent recovery worker. Initial operational target: eligible transactional jobs begin processing within one minute in normal conditions; validate worker infrastructure and capacity before promising this target. No detached background send should depend on a serverless process staying alive after its response.

Verify webhook signatures against the raw body, reject replays, handle duplicate and out-of-order events, and suppress permanent bounces/complaints. Provide an admin email activity screen with filters, masked recipient details, failure reasons and controlled retry for eligible transactional jobs. Authentication codes are never displayed in logs or reused through a manual retry button. [Resend webhook behavior](https://resend.com/docs/webhooks/introduction)

## Backend contract and data changes

Canonical web endpoints under `/api/auth`:

| Endpoint | Responsibility |
| --- | --- |
| `POST /register` | Validated client-only registration and retryable provisioning |
| `POST /login/password` | Managed password authentication and session setup |
| `POST /otp/request`, `POST /otp/verify` | Purpose-bound managed challenges and verification |
| `POST /verification/resend` | Uniform response and rate-limited confirmation resend |
| `POST /password/forgot`, `POST /password/reset` | Recovery request and validated password update |
| `GET /me`, `POST /refresh`, `POST /logout` | Authoritative identity, session renewal and revocation |
| `POST /mfa/enroll`, `/mfa/challenge`, `/mfa/verify` | Authenticator enrollment and required verification |
| `POST /email/change` | Recent-authentication check and verified email-change flow |

Browser routes: `/login`, `/signup`, `/auth/callback`, `/auth/verify-email`, `/auth/reset-password`, `/auth/accept-invite`, and the three protected destinations. Preserve existing `/dashboard.html`, staff links and `/new.html` entry points as compatibility redirects into the shared flow. Every callback uses an allowlisted destination.

Admin-only endpoints manage invitations, kiosk assignment, suspension/reactivation and email activity. Their authorization checks cannot depend on a caller-supplied role or actor ID. The identity response includes `id`, canonical `role`, lifecycle/provisioning status, verified contact state, `customerId` or `kioskId`, required MFA state and authorized destination; it contains no provider secrets.

Extend existing records instead of creating competing user tables:

- `user`: explicit invited/pending/active/suspended status and provisioning state; role remains server-owned.
- `customer`, `kiosk`, `agent_wallet`: retain existing relationships and uniqueness; repair missing links idempotently. Do not delete customer history when changing role.
- Private invitation and provisioning records: purpose, intended recipient, role/assignment binding, provider reference or token hash, expiry and processed-event IDs.
- Private session-policy records tied to the managed Supabase `session_id`: last activity, idle/absolute expiry, revocation time and refresh coordination state. These enforce portal session policy without creating a second password or OTP authority.
- Durable email outbox and provider-event records; an audit trail for grants, suspension, invitations, resets and MFA changes, excluding passwords, codes and tokens.

Reconcile local Prisma migration history with live Supabase history before generating new migrations. Inspect actual policy names; local hardening scripts have renamed policies that later scripts fail to remove. Review direct database consumers before changing grants. Default business writes to validated backend routes, retain only necessary public catalogue reads, and explicitly scope client/kiosk data. Backend service credentials bypass RLS, so every server handler must still enforce ownership.

## Implementation order and completion gates

| Phase | Work | Completion gate |
| --- | --- | --- |
| 1. Establish a safe baseline | Preserve current edits; inventory active web/mobile/backend consumers; remove embedded credentials and fallbacks; prepare and coordinate rotation; add configuration validation | Missing server configuration fails clearly; public/build artifacts contain no privileged credentials; exposed credentials revoked |
| 2. Repair identity and database foundations | Reconcile migrations, current policies and Auth/profile links; implement account status, idempotent provisioning, invitation records and shared authorization | Existing accounts/history preserved; interrupted provisioning recoverable; client and kiosk isolation tests pass |
| 3. Connect production email foundations | Verify sender/DNS; configure Supabase SMTP, templates, callbacks and provider notification settings; deploy durable transactional queue/worker/webhook | Controlled external mailboxes receive real messages and working links; failures are observable and retry correctly |
| 4. Implement all authentication journeys | Shared frontend state machine and API; registration, confirmation, password login, OTP, recovery, callbacks, sessions and admin MFA | Each journey passes in a real browser, including expired, duplicate, outage and wrong-role cases |
| 5. Connect role workspaces and administration | Separate protected route shells; connect real kiosk scope; invitations, account status, assignment and email activity controls | Each role lands correctly and can use authorized account functions; direct URL/API bypass tests fail safely |
| 6. Stage and release | Review migration effects, test complete built routes and existing consumers, configure deployment, perform controlled smoke tests and document rollback | Evidence-backed launch checklist completed; no simulated success paths remain reachable |

Implementation can parallelize email templates/worker work and shared frontend work after the identity/API contract is fixed. Backend authorization and data reconciliation come first because frontend redirects cannot repair permissive database access.

## Verification and rollout

Current baseline: 13 authentication/browser-VM tests and 5 notification tests pass. These use mocks. They do not prove actual browser navigation, production schema compatibility, email receipt or working reset links. No authentication emails were sent during this audit.

Required acceptance evidence:

1. New client registers, verifies their email, reaches the client panel, and sees the same account through password and OTP login.
2. Existing clients retain service history; duplicate, partial and ambiguous account provisioning recover without accidental merging.
3. Client, kiosk and admin each reach the correct destination through password, OTP, refresh, direct URL and saved links; admin MFA is enforced.
4. Wrong/expired/replayed OTPs and links fail; resend and failed-attempt limits work across browser sessions and backend instances.
5. All three account types can recover a password from a clean browser; old passwords stop working and session revocation behaves as documented.
6. Invitations cannot be reused, modified or accepted after revocation; missing kiosk assignment and suspended accounts are blocked.
7. Client A cannot read client B; kiosk A cannot read kiosk B's customers. Test API routes, direct Data API access, document downloads, and role tampering in metadata, storage and URLs.
8. Logout, token refresh, multi-tab use and account switching never expose previous-user data; provider/database outages never manufacture a session.
9. Controlled Gmail/Outlook test inboxes receive verification, OTP, reset, invitation and security messages. Record provider IDs and webhook events without storing codes in reports.
10. Queue timeout/rejection, concurrent workers, duplicate events, crashes after acceptance, exhausted leases, bounce suppression and webhook signature checks pass.
11. Production build routes, callback links and compatibility clients pass smoke tests; public artifact scans and required project checks pass.

Use staging or isolated test identities first. Back up account relationships and rehearse additive migrations before production changes. Deploy schema/backend compatibility before switching frontends. Do not restore exposed credentials or broad policies as a rollback; disable affected entry points and use a forward repair where security changes cannot safely be reversed. Avoid destructive account cleanup as part of release.

Deployment dependencies still to verify: actual Supabase confirmation/OTP/SMTP settings, approved sender/domain and provider account status, production/preview callback URLs, worker hosting cadence, environment completeness, existing consumer usage, and controlled test inboxes. Secrets should be set through environment/provider settings, never pasted into chat or committed. Live provider settings and DNS were not inspected in this planning task.

## What will be handed over

- Working client, kiosk and admin sign-in journeys connected to the same backend identity system.
- Client account creation and verified history linking; invitation-based staff onboarding.
- Working email OTP, password recovery, security settings and administrator MFA recovery procedure.
- Separate authorized workspaces, account suspension and kiosk assignment controls.
- Branded authentication/transactional emails with delivery tracking and controlled retry.
- Reviewed migrations, configuration/template examples, automated tests and browser verification evidence.
- A short administrator runbook for inviting staff, helping locked-out users, reviewing delivery failures and operating the release.

This document is the proposed implementation, not a claim that the system is already repaired or deployed.
