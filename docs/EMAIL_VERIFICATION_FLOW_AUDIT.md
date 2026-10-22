# VFINFIT — EMAIL VERIFICATION FLOW AUDIT
**P0 AUTHENTICATION UX HARDENING + REDIRECT CONTROL**
**Date:** 2026-10-22
**Status:** FORENSIC AUDIT COMPLETED — ROOT CAUSE IDENTIFIED

---

## 1. EXECUTIVE SUMMARY & OBJECTIVE

The current post-email-verification user experience for vFINFIT customer registrations immediately and automatically boots into the authenticated client portal (`/client` -> `/dashboard.html`). When a client clicks the verification link in their email, they never see an explicit confirmation that their email was verified; instead, they are unceremoniously dumped into the live application workspace.

### Target UX Architecture:
```
Create Account
      ↓
Verification Email
      ↓
Click Verification Link
      ↓
Supabase verifies email
      ↓
Dedicated Email Verification Success Page (/email-verified)
      ↓
User sees:
"You're good to go."
"Your email has been successfully verified."
"Your vFINFIT account is ready. Continue to your portal when you're ready."
      ↓
User explicitly clicks:
[ Continue to Portal → ]
      ↓
Authoritative authenticated portal opens (/client, /admin, /kiosk, /employee)
```

**Non-Negotiable:** Do NOT automatically open the portal immediately after verification.

---

## 2. CURRENT FLOW MAPPING

```
1. Signup
   User submits registration form (ClientAccess.jsx / StitchNewWebsite.jsx)
   → authService.signUp() POSTs to /api/auth/register
   → ai-agent/server/server/auth.js creates user with email_confirm: false via Supabase Admin API
   → Records row in public.portal_pending_registrations
   → Calls Supabase /auth/v1/resend or /auth/v1/admin/generate_link with:
       email_redirect_to: redirectOrigin + '/client'
       redirectTo: redirectOrigin + '/client'
      ↓
2. Email Delivery
   Supabase or transactional Resend sends email with confirmation link:
   https://soxsxeubcnmkmilgkhus.supabase.co/auth/v1/verify?token=<token_hash>&type=signup&redirect_to=https://www.vfinfit.com/client
      ↓
3. Verification
   User clicks link in verification email.
   Supabase GoTrue verifies token_hash, confirms user email (email_confirmed_at = now()).
      ↓
4. Callback
   Supabase issues HTTP 303/302 redirect to:
   https://www.vfinfit.com/client#access_token=<JWT>&refresh_token=<RT>&type=signup
      ↓
5. Interception & Immediate Redirect
   - vercel.json rewrites /client to /dashboard.html
   - website/src/App.jsx intercepts /client and replaces location with /dashboard.html
   - vite.config.js dev server rewrites /client to /dashboard.html
      ↓
6. Session Establishment & Immediate Launch
   /dashboard.html loads js/app.js.
   checkAuthGuard() runs:
   - Supabase client parses hash parameters and establishes session.
   - window.FinFitAuth.getVerifiedIdentity() resolves identity via /api/auth/me.
   - app.js executes this.switchRole(this.authRole, true).
   - document.body.classList.remove("auth-pending").
   - Authenticated customer portal appears immediately.
```

---

## 3. CURRENT REDIRECT TARGET

- **Configured Target:** `redirectOrigin + '/client'` (in `ai-agent/server/server/auth.js:303, 318, 393, 403` and `web-auth.js:101`) and `redirectOrigin + '/dashboard.html'` (in `web-auth.js:95`).
- **Browser Destination:** `https://www.vfinfit.com/client#access_token=...&refresh_token=...&type=signup`.
- **Runtime Rewrite:** `/dashboard.html`.

---

## 4. ROOT CAUSE IDENTIFICATION

1. **Hardcoded Verification Redirect URLs:**
   - In `ai-agent/server/server/auth.js`:
     - Line 303: `options: redirectOrigin ? { email_redirect_to: redirectOrigin + '/client' } : undefined`
     - Line 318: `options: { redirectTo: redirectOrigin ? redirectOrigin + '/client' : undefined }`
     - Line 393: `options: { email_redirect_to: origin + '/client' }`
     - Line 403: `options: { redirectTo: origin ? origin + '/client' : undefined }`
   - In `ai-agent/server/server/web-auth.js`:
     - Line 95: `options: { emailRedirectTo: redirectOrigin(req) + '/dashboard.html' }`
     - Line 101: `options: { redirectTo: redirectOrigin(req) + '/client' }`
2. **Immediate Route Interception:**
   - Both production (`vercel.json`) and SPA routing (`App.jsx`, `vite.config.js`) immediately translate `/client` to `/dashboard.html`.
3. **Absence of Dedicated Intermediate Verification Landing View:**
   - The application lacked a dedicated `/email-verified` route and UI component.
   - Any landing on `/client` or `/dashboard.html` with an authenticated session triggers `checkAuthGuard()`, which immediately renders the full dashboard without pausing for user acknowledgment.

---

## 5. FILES INVOLVED

| File | Role | Action Required |
|------|------|-----------------|
| `ai-agent/server/server/auth.js` | Backend registration & email link generation | Update `email_redirect_to` and `redirectTo` from `/client` to `/email-verified`. |
| `ai-agent/server/server/web-auth.js` | Secondary auth helper & resend handler | Update `emailRedirectTo` and `redirectTo` from `/client` / `/dashboard.html` to `/email-verified`. Ensure `/reset-password` (`type=recovery`) remains intact. |
| `vercel.json` | Production deployment routing | Add rewrite rule mapping `/email-verified` to `/index.html` (alongside `/reset-password`). |
| `website/vite.config.js` | Dev server middleware | Add `/email-verified` to SPA rewrites resolving to `/index.html`. |
| `website/src/new-site/NewWebsite.jsx` | Public website router | Detect `pathname.startsWith('/email-verified')`. Exclude `/email-verified` from OAuth `googleReturn`. Render dedicated `<EmailVerified />` component. |
| `website/src/App.jsx` | App router | Ensure `/email-verified` is excluded from the `/dashboard.html` interception list. |
| `website/src/pages/EmailVerified.jsx` | Dedicated Success Component | **NEW FILE:** Build standalone, responsive, accessible verification success page with token sanitization, session establishment, and authoritative role routing. |
| `website/src/portal-main.jsx` | Legacy portal router | Exclude `/email-verified` from automatic unauthenticated redirection. |
| `website/public/js/app.js` | Dashboard bootstrap | Ensure `/email-verified` does not auto-mount portal; preserve password recovery checks. |
| `tests/email-verification.test.cjs` | Unit / integration tests | **NEW FILE:** Test link generation, redirect targets, role mapping, security boundaries, token stripping, and isolation from password reset and OAuth. |
| `tests/e2e/email-verification.spec.cjs` | Playwright E2E suite | **NEW FILE:** Test full verification lifecycle, mobile viewports (390×844, 360×800), expired links, invalid links, already verified, direct access, and button navigation. |

---

## 6. SUBSYSTEM ISOLATION MATRIX (SAFETY CHECK)

To guarantee that hardening post-verification UX does not break existing certified systems:

1. **Password Recovery (`/reset-password`):**
   - Uses `type=recovery`.
   - Generates links targeting `/reset-password`.
   - Handled exclusively by `ClientAccess.jsx` in `reset` mode.
   - **MUST REMAIN COMPLETELY UNTOUCHED.**
2. **Google OAuth (`?auth=google`):**
   - Uses provider redirects with `#access_token=...` but without `type=signup` or `type=recovery`.
   - Handled via `authService.validateGoogleSession()`.
   - **MUST REMAIN COMPLETELY UNTOUCHED.**
3. **Role-Based Portal Access (RBAC):**
   - The "Continue to Portal →" button on `/email-verified` will query `authService.getVerifiedIdentity()` to determine `targetWorkspace`.
   - Under no circumstances will query parameters (e.g. `?role=admin`) be trusted.
4. **Token Hygiene:**
   - Hash parameters (`#access_token=...`, `#refresh_token=...`, `#type=signup`) and query codes (`?code=...`) will be consumed into the session and immediately scrubbed via `window.history.replaceState(null, '', '/email-verified')`.
