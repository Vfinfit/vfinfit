# VFinFit implementation and launch status

Updated 11 September 2026. The code is implemented locally for the core portal flows. This is not a production completion certificate: the production migration has not been committed and real provider delivery has not been tested.

## Available in the implementation

- Backend-owned login, email OTP, signup verification, recovery, refresh and logout using HttpOnly cookies. Server role and ownership checks route customers, kiosk agents, employees and administrators to their workspaces. Administrator MFA and invitations are included.
- Account status controls, recovery requests, session revocation and audit records. No administrator password override. Kiosk assignment is an explicit management operation.
- Assigned applications, customers, document requirements saved per application, submission/review, previous submission snapshots and final document uploads.
- Immutable invoice snapshots, coupons, discounts, taxes, configured UPI QR, manual payment reconciliation, duplicate-reference protection, receipts and print/save-PDF views.
- Durable email queues with retries and signed delivery webhooks; callback capture with queued sheet, workflow and WhatsApp integrations.
- Administrative service, kiosk, offer, knowledge and document-schema controls; public assistant restricted to published knowledge; admin assistant proposals requiring confirmation.
- Extension proof of concept with short-lived scoped connection codes, assigned application documents and final uploads.

## Verification performed

- `npm test`: 45 passed, zero failures. These use controlled fixtures; they do not send mail or mutate customer accounts.
- `npm run build`: successful production frontend build and authentication asset synchronization.
- Backend entrypoint syntax checked.
- Pending migration plus SQL fixtures executed inside BEGIN/ROLLBACK: invoice immutability, receipt idempotency, overpayment rejection, schema snapshots and outbox creation passed. No fixture data or schema changes were retained.
- Browser staff password/OTP form switching checked. Real authenticated end-to-end flows and extension installation remain unverified.

## Required before activation

1. Configure server-only Supabase service credentials, verified `RESEND_API_KEY`, `EMAIL_FROM`, `RESEND_WEBHOOK_SECRET`, canonical `PUBLIC_SITE_URL`, and `CRON_SECRET`. Configure Supabase Auth SMTP and allowed verification/recovery redirect URLs. Never put service credentials in browser variables.
2. Supply the company's actual `UPI_PAYEE_VPA` and `UPI_PAYEE_NAME`. Payment reconciliation currently requires an administrator to confirm funds received; QR generation does not prove payment.
3. Configure desired workflow/sheet endpoints and approved WhatsApp templates. Configure `OPENAI_API_KEY` for natural-language assistant proposals and `EXTENSION_ORIGINS` for installed extension IDs.
4. Rotate the previously embedded service credential through the provider: removing its source fallback does not revoke a credential already exposed in repository history.
5. Coordinate production migration and frontend/API cutover. The migration restricts direct browser Data API access. Legacy/mobile clients must use protected backend routes before rollout. Back up production and review the migration first.
6. Configure a scheduler to invoke `/api/notification-jobs` with the cron bearer secret every few minutes. The repository's daily Vercel schedule is insufficient for timely delivery; select a supported paid schedule or an external scheduler. Do not expose the secret in URLs.
7. Run disposable-account acceptance tests for signup confirmation, password and OTP login, expired codes, recovery, role routing, administrator MFA, disabled/revoked access, cross-customer document denial, invoice reconciliation and provider delivery webhooks. Verify inbox/spam placement and bounce handling.

## Combined-plan items still outstanding

- Automatic payment gateway verification, credit-note/refund correction workflows and attached invoice PDFs.
- Invoice/receipt WhatsApp templates and WhatsApp delivery-status webhooks (callback dispatch is implemented).
- The expanded draft/payment-pending/delivered application lifecycle; current supported operational statuses remain in use.
- Distributed abuse limiting, full document version-history browsing, latest Instagram reel configuration, and comprehensive mobile/extension end-to-end testing.
- Fully atomic account changes plus audit writes, concurrent last-administrator protection and invite provisioning recovery require further hardening.

These are real remaining items; they must not be presented as completed features. The full scope remains in `VFINFIT_SINGLE_IMPLEMENTATION_PLAN.md`.
