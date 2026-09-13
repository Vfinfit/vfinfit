# VFinFit implementation status

**Updated:** 13 September 2026
**Production:** [www.vfinfit.com](https://www.vfinfit.com)
**Release commit:** `5780de5` on `master`
**Payment gateway:** intentionally excluded

## Verified complete

The client portal is production-connected and verified end to end:

- `/new` opens the client entry flow and `/dashboard.html` is the protected portal shell.
- Signup provisions a client only through the backend and requires email verification.
- Password login, email OTP login, forgot-password recovery and logout use backend-managed cookies.
- The backend resolves the Supabase identity, role, active status and client ownership for every portal request.
- Clients can view the live service catalog, submit requests, update their profile, view invoices and open only their own delivered files.
- Anonymous dashboard access redirects to the client sign-in flow; no demo identity or browser role parameter grants access.
- Kiosk, employee and admin routes now load the protected operations workspace; admin APIs stay blocked until authenticator MFA is complete.
- Hosted dashboard assets fail closed when the API is unavailable; demo data and localStorage mock records are opt-in for localhost only.
- Supabase migrations for profile updates, active-session checks and removal of the retired signup webhook are applied.
- Resend recovery delivery, live health, production build and browser checks passed.

## Verification evidence

- `npm test`: 55/55 passed.
- `npm run build`: passed; canonical assets synchronized.
- Production health: database, backend, LLM and email reported configured/online.
- Live client journey: signup, verification email, password login, OTP login, portal scope, request creation and recovery reset.
- Live role checks: client `/client`, kiosk `/kiosk`, employee `/employee`, and admin `/admin` resolve to the correct backend roles; kiosk/employee data is scoped, and admin mutation APIs return the expected MFA gate until AAL2 verification.
- Disposable verification identities were removed after testing.

## Scope boundary

The client portal release is complete. The broader four-workspace operations platform still requires role-specific production sign-off for kiosk, employee and admin journeys, plus provider-specific verification for WhatsApp/outbox delivery. Payment-provider integration is deliberately deferred. These items are tracked in [`VFINFIT_SINGLE_IMPLEMENTATION_PLAN.md`](VFINFIT_SINGLE_IMPLEMENTATION_PLAN.md) and must not be represented as client-portal blockers.

## Source of truth

Use [`CANONICAL_FILE_MAP.md`](CANONICAL_FILE_MAP.md). Edit `website/src/`, `dashboard.html`, `js/`, `css/`, `api/`, `ai-agent/server/server/` and migrations; run `npm run build` to regenerate mirrors. Do not edit `dashboard/`, `website/public/` or build output by hand.
