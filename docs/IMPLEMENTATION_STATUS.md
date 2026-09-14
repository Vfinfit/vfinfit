# VFinFit implementation status

**Updated:** 14 September 2026

**Production:** [www.vfinfit.com](https://www.vfinfit.com)

**Branch:** `master`

**Payment gateway:** intentionally excluded

## Production-complete application scope

The website and four protected workspaces use one Supabase identity system and one server-authorized backend contract:

- `/new` provides public website, client signup, email verification, password login, email OTP, forgot password, and callback entry.
- `/dashboard.html`, `/client`, `/kiosk`, `/employee`, and `/admin` resolve the stored backend role and refuse role or ownership changes from browser input.
- Client access is scoped to the authenticated client's profile, applications, supporting documents, invoices, receipts, notifications, and delivered vault files.
- Kiosk access requires an active branch assignment and is scoped to that kiosk's clients and applications.
- Employee access requires an active employee profile and is scoped to assigned applications and explicit document/status/delivery permissions.
- Administrator mutations require the `ADMIN` role and authenticator MFA. User, role, status, session, MFA, assignment, service, schema, offer, callback, reconciliation, notification, and audit controls are connected.
- Application transitions are atomic and reason-aware. Supporting uploads and final deliverables use protected storage paths, content signature checks, cleanup on failure, and authorization on every read and write.
- Billing records use integer minor units, immutable invoice/receipt snapshots, authorized reconciliation, PDF generation, email delivery, portal visibility, and WhatsApp queueing. No payment gateway is installed.
- Business email uses a durable Resend outbox, retries, provider IDs, signed webhooks, and early-event reconciliation.
- Callback requests are saved to Supabase before downstream delivery. The production Google Sheet relay is verified.
- Public AI returns approved service-catalog information when the OpenAI provider is unavailable. Admin AI is restricted to supported proposals and the normal protected APIs.
- The document browser extension uses a 15-minute server-issued token tied to the current staff session, role, status, assignment, and limited document endpoints.
- The four-role user manual source remains internal and is excluded from the production deployment.

## Verification evidence

- `npm test`: **65/65 passed**.
- `npm run build`: passed; canonical dashboard assets synchronized into production output.
- `npm run test:e2e`: **3/3 passed** in Chromium.
- Production live smoke: CUSTOMER, AGENT, EMPLOYEE, and ADMIN password login, role route, Secure HttpOnly cookie, backend data scope, and the admin MFA gate passed.
- Production client journey: unverified signup gate, email correction, resend behavior, provider verification, client provisioning, OTP request, and password recovery request passed.
- Resend: confirmation, OTP, and password recovery messages reported **delivered** to `TEST_DELIVERY_EMAIL`.
- Resend operational test: approval, rejection, generated invoice PDF, and generated manual-payment receipt PDF messages all reported **delivered** to `TEST_DELIVERY_EMAIL`.
- Production callback: primary database capture and Google Sheet delivery reported **accepted**; temporary test database rows were removed.
- Production routes `/`, `/new`, `/dashboard.html`, `/client`, `/kiosk`, `/employee`, `/admin`, and `/api/health` returned HTTP 200.
- Latest production deployment had no error/fatal runtime log entries during verification.
- Supabase production migrations and strict browser-role revocations are applied. Security-definer function warnings were removed; browser Data API access to operational tables remains default-deny.
- The 17-page PDF manual was text-checked, rendered page by page, and visually reviewed.

## Provider administration still required

These items are external account settings, not missing application code:

1. **Meta WhatsApp:** the phone is verified and the token contains WhatsApp management/messaging scopes, but its system user has only the `MANAGE` WABA task. Meta returns `(#200) You do not have the necessary permissions to send messages on behalf of this WhatsApp Business Account`. A Meta business administrator must grant that system user the `DEVELOP` task. The new receipt and callback templates also remain `PENDING` at Meta. Jobs stay durable, visible, redacted, and retryable until both requirements are complete.
2. **Supabase password protection:** the project advisor still reports leaked-password protection disabled. The setting requires a Supabase dashboard/Management API account with Auth Config write permission and a plan that supports it. The saved local browser profiles were not signed in, so it was not changed automatically.
3. **Credential rotation:** privileged values were removed from the current source and fixtures, and the private repository now uses environment-only secrets. Historical commits contain older provider credentials. Supabase service-role/JWT, Meta, and OpenAI credentials must be rotated from their provider consoles; then Vercel values must be replaced and the live smoke rerun.

## Source of truth

Use [`CANONICAL_FILE_MAP.md`](CANONICAL_FILE_MAP.md). Edit `website/src/`, `dashboard.html`, `js/`, `css/`, `api/`, `ai-agent/server/server/`, and migrations. Run `npm run build` to regenerate compatibility copies. `rarely used/` contains archives only and has no production imports.
