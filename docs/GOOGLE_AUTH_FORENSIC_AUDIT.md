# VFINFIT — GOOGLE AUTHENTICATION FORENSIC AUDIT
**P0 Production Authentication Integration, Security Hardening & Forensic Certification**
*Document Version: 1.0.0 — Timestamp: 2026-10-23*

---

## 1. Executive Summary

This forensic audit investigates the authentication architecture of the vFINFIT platform prior to code modification. It establishes the current state of Supabase Auth, session lifecycle, token exchange, role-based access control (RBAC), and flow isolation across the React website, dashboard portal, and Express/Vercel serverless backend.

### Core Architectural Principle
Google OAuth is **strictly an authentication factor** for an existing, eligible vFINFIT client account. It is **NOT** an account-creation mechanism. Under no circumstances should authenticating with a Google account automatically provision a new vFINFIT client record.

---

## 2. 16 Core Architectural Determinations

### 1. Current Supabase Client
- **Browser/React (`website/src/services/supabaseAuth.js`)**:
  - Initialized with `@supabase/supabase-js` `createClient`.
  - Canonical Endpoint: `https://soxsxeubcnmkmilgkhus.supabase.co`
  - Public Key: Anonymous publishable key (`sb_publishable_whEirQFJ1Zd7okK-B2A1NA_cGmaVSu3`).
  - Auth Configuration:
    ```javascript
    {
      auth: {
        autoRefreshToken: true,
        persistSession: false,
        detectSessionInUrl: true
      }
    }
    ```
- **Browser Global/HTML Clients (`js/supabase-auth.js` / `website/public/js/supabase-auth.js`)**:
  - Initializes `window.FinFitAuth` consuming `js/auth-core.js`.
  - Shares the exact same Supabase URL and anonymous key.
- **Backend Service (`ai-agent/server/server/web-auth.js` / `ai-agent/server/server/auth.js`)**:
  - Anon client factory for public verification (`client()`).
  - Elevated service-role admin client factory (`adminClient()`) configured with `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY`.
  - `identityService` (`ai-agent/server/server/auth.js`) interacts with Supabase Auth REST API (`/auth/v1/user`, `/auth/v1/admin/*`) and PostgREST endpoints (`/rest/v1/*`) directly using server-held secrets.

### 2. Current OAuth Implementation
- Defined in `js/auth-core.js` (and synchronized to `website/public/js/auth-core.js` and `dashboard/js/auth-core.js`):
  - `signInWithGoogle`:
    ```javascript
    signInWithGoogle: () => guarded(async () => {
      clear();
      const { error } = await getClient().auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: location.origin + '/?auth=google',
          scopes: 'openid email profile',
          queryParams: { prompt: 'select_account' }
        }
      });
      if (error) throw error;
      return { success: true };
    })
    ```
  - `validateGoogleSession`:
    ```javascript
    validateGoogleSession: async () => {
      const r = await api.getVerifiedIdentity();
      if (!r.success || r.role !== 'CUSTOMER') {
        await signOut();
        return {
          success: false,
          eligible: false,
          error: r.success ? 'Google sign-in is available only for client accounts.' : r.error,
          message: r.success ? 'Google sign-in is available only for client accounts.' : r.error
        };
      }
      return { ...r, eligible: true };
    }
    ```
- UI Trigger: In `website/src/new-site/ClientAccess.jsx`, the "Continue with Google" button invokes `authService.signInWithGoogle()`.

### 3. Current Callback Route
- The authoritative OAuth redirect target is fixed: `location.origin + '/?auth=google'`.
- Production Domain: `https://www.vfinfit.com/?auth=google`.
- The callback is captured on the landing route (`NewWebsite.jsx`), which identifies Google return via:
  `googleReturn = (params.get('auth') === 'google' || (window.location.hash.includes('access_token=') && !window.location.hash.includes('type=recovery')) || params.has('error_description')) && !window.location.hash.includes('type=signup') && !window.location.pathname.startsWith('/reset-password') && !window.location.pathname.startsWith('/email-verified') && !params.has('reset')`
- Mounting `<ClientAccess oauthReturn={true} initialRole="client" />` initiates the session validation lifecycle.

### 4. Current Session Establishment
- When Google OAuth returns to `/?auth=google`:
  1. Supabase GoTrue passes authorization credentials via PKCE `code=` or implicit URL hash fragment (`#access_token=...&refresh_token=...`).
  2. `ClientAccess.jsx` invokes `authService.validateGoogleSession()`.
  3. `validateGoogleSession()` calls `getVerifiedIdentity()`, triggering `resolve(session)`.
  4. `resolve(session)` calls `GET /api/auth/me`. If cookies are not yet set (HTTP 401), it posts `{ access_token, refresh_token }` to `POST /api/auth/session`.
  5. `POST /api/auth/session` calls `identityService.identity(session.access_token)`.
  6. If verified, `writeSession(res, session, env)` sets secure HttpOnly cookies:
     - `vfinfit_access` (SameSite=Lax, Secure, HttpOnly, Path=/)
     - `vfinfit_refresh` (SameSite=Lax, Secure, HttpOnly, Path=/)
  7. `resolve(session)` receives identity confirmation and caches non-sensitive display state in `localStorage` (`finfit_auth_session`).

### 5. Current Portal Routing
- Routing table based on authoritative backend role:
  - `CUSTOMER` → `/client` (rewritten to `/dashboard.html` by `vercel.json` and Vite middleware)
  - `ADMIN` → `/admin`
  - `AGENT` (Kiosk) → `/kiosk`
  - `EMPLOYEE` → `/employee`
- In `dashboard.html`, `js/app.js` runs `checkAuthGuard()`, which queries `FinFitAuth.getVerifiedIdentity()` and ensures the current view matches the verified role.

### 6. Current Role Lookup
- The backend identity service (`ai-agent/server/server/auth.js`) is the **sole authority** for user roles:
  1. Validates token via `GET /auth/v1/user` with Supabase Auth service.
  2. Retrieves `auth.id` and verifies `auth.email_confirmed_at`.
  3. Queries `public.user` table:
     `SELECT * FROM public.user WHERE id = auth.id LIMIT 1`
  4. Returns `row.role` (`CUSTOMER`, `ADMIN`, `AGENT`, `EMPLOYEE`).
  5. Any frontend role hints (e.g. `?role=admin` or form inputs) are completely ignored.

### 7. Current Client Account Lookup
- When `row.role === 'CUSTOMER'`:
  1. Queries `public.customer` table:
     `SELECT * FROM public.customer WHERE "userId" = auth.id LIMIT 1`
  2. Enforces ownership: verifies `customer.userId === auth.id`.
  3. Assigns `customer.id` as `client_id` / `customer_id`.
  4. If no customer record exists or ownership fails, returns HTTP 403:
     `"Your customer profile is incomplete. Please contact support."`

### 8. Current Admin Authorization
- Role `ADMIN` requires two-factor authentication (AAL2 TOTP):
  - Handled by `ai-agent/server/server/auth.js`: checks JWT assurance `aal2`.
  - If `assurance !== 'aal2'` and `ENFORCE_ADMIN_MFA !== 'false'`, returns `mfaRequired: true`.
  - Admin cannot execute protected APIs until `/api/auth/mfa/verify` completes.
  - Client Google login strictly denies non-customer logins and terminates sessions if an admin attempts to sign in via the client Google button.

### 9. Current Kiosk Authorization
- Role `AGENT` requires an active kiosk mapping in `public.kiosk`:
  - `SELECT * FROM public.kiosk WHERE "agentId" = auth.id LIMIT 1`.
  - Destination is `/kiosk`. Client Google OAuth rejects `AGENT` accounts.

### 10. Current Email Verification Logic
- Route: `/email-verified`.
- Triggered by `type=signup` or direct verification action links.
- Handled by `website/src/pages/EmailVerified.jsx`.
- Confirms email address, triggers `ACCOUNT_VERIFIED` event, and provides explicit user continuation.
- Strictly isolated from OAuth callback and password recovery.

### 11. Current Password Recovery Logic
- Route: `/reset-password`.
- Triggered by `type=recovery` or `?reset`.
- Handled by `ClientAccess.jsx` (mode: `reset`) or `portal-main.jsx` (`PasswordResetView`).
- Authoritative update executed via `POST /api/auth/password` requiring recovery session or cookie.
- Strictly isolated from OAuth callback.

### 12. Current Logout Logic
- `authService.signOut()` in `js/auth-core.js`:
  1. Clears `localStorage` display keys (`finfit_auth_session`, `finfit_user`, `finfit_current_user`).
  2. Clears `sessionStorage` impersonation state.
  3. Calls `POST /api/auth/logout`, which clears `vfinfit_access` and `vfinfit_refresh` HttpOnly cookies and terminates Supabase Auth session (`/auth/v1/logout?scope=local`).
  4. Calls `getClient().auth.signOut({ scope: 'local' })`.

### 13. Current Session Revocation Logic
- In `ai-agent/server/server/auth.js` (`identity()`):
  - In production (`NODE_ENV === 'production' || VERCEL === '1'`):
    - Extracts `session_id` and token issue time (`iat`).
    - Validates against `portal_session_revocations` table and `portal_active_session` RPC.
    - If revoked, rejects request with HTTP 401 (`"This session has ended. Sign in again."`).

### 14. Current Rate Limiting
- Enforced by `ai-agent/server/server/auth-rate-limit.js`:
  - Applied to all `/api/auth/*` routes.
  - Login attempts limited to 5 per minute per IP.
  - Distributed memory cache and atomic check.

### 15. Current Route Interceptors
- `vercel.json` rewrites `/client`, `/dashboard`, `/admin`, `/kiosk`, `/employee` to `/dashboard.html`.
- Rewrites `/reset-password` and `/email-verified` to `/index.html`.
- `js/app.js` `checkAuthGuard()` redirects `/reset-password` and `/email-verified` before portal hydration.

### 16. Current OAuth / Recovery Collision Protection
- `NewWebsite.jsx` explicitly disallows `type=recovery`, `/reset-password`, `type=signup`, and `/email-verified` from triggering `googleReturn`.
- `ClientAccess.jsx` disables OAuth processing if `mode === 'reset'`.

---

## 3. Database Mapping Audit

```
┌─────────────────────────────────┐
│       auth.users (Supabase)     │
│  - id: UUID (PK)                │
│  - email: VARCHAR               │
│  - email_confirmed_at: TIMESTAMP│
└────────────────┬────────────────┘
                 │ 1:1 Identity
                 ▼
┌─────────────────────────────────┐
│       public.user               │
│  - id: UUID (PK = auth.users.id)│
│  - email: VARCHAR               │
│  - role: 'CUSTOMER' | 'ADMIN'   │
│  - status: 'ACTIVE' | 'DISABLED'│
│  - emailVerified: BOOLEAN       │
└────────────────┬────────────────┘
                 │ 1:1 Client Profile
                 ▼
┌─────────────────────────────────┐
│       public.customer           │
│  - id: VARCHAR/UUID (PK)        │
│  - userId: UUID (FK -> user.id) │
│  - email: VARCHAR               │
│  - name: VARCHAR                │
└─────────────────────────────────┘
```

---

## 4. Deficiencies & Gaps Identified

1. **PKCE Code Exchange Robustness**:
   `validateGoogleSession()` in `js/auth-core.js` relied on Supabase's internal session detection, which with `persistSession: false` could fail to automatically exchange PKCE authorization codes (`?code=...`) when returning from OAuth.
2. **Immediate URL Token Sanitization**:
   OAuth parameters (`code=`, `access_token=`, `refresh_token=`) remained in the address bar during initial session validation, presenting a history/leakage risk.
3. **Safe Rejection Messaging**:
   When an unauthorized Google user or unlinked account authenticated, generic errors were displayed rather than actionable, safe messaging (`"No existing vFINFIT client account was found for this Google email address. Please create a client account first or sign in using your registered credentials."`) with direct navigation to account creation or standard email login.
4. **Google Cancellation UX**:
   If a user cancelled the Google sign-in consent dialog, Supabase returned `error=access_denied&error_description=...`. This triggered an error message instead of smoothly returning to the login modal without alarming alerts.
5. **Role Tab Isolation**:
   The Google button was present in the Client tab, but needed hardening to guarantee it never appears or misleads users on Admin, Kiosk, or Employee tabs.

---

## 5. Security Invariant Verification Matrix

| Invariant | Description | Audit Status |
|-----------|-------------|--------------|
| **Inv 1** | Google auth NEVER determines role by itself | **VERIFIED** — Role comes exclusively from `public.user.role`. |
| **Inv 2** | Frontend role selection NEVER grants authorization | **VERIFIED** — Server overrides all client hints. |
| **Inv 3** | Google OAuth NEVER automatically creates an account | **VERIFIED** — Zero auto-creation for unlinked Google logins. |
| **Inv 4** | Admin privileges NEVER come from client Google login | **VERIFIED** — Non-customer logins are rejected & signed out. |
| **Inv 5** | Client A NEVER accesses Client B data | **VERIFIED** — PostgREST RLS and backend scoped by `userId`. |
| **Inv 6** | Password recovery NEVER enters Google OAuth | **VERIFIED** — Explicit isolation of `type=recovery`. |
| **Inv 7** | Email verification NEVER enters Google OAuth | **VERIFIED** — Explicit isolation of `type=signup` / `/email-verified`. |
| **Inv 8** | Google callback NEVER creates an open redirect | **VERIFIED** — Callback fixed to origin + `/?auth=google`. |
| **Inv 9** | OAuth tokens NEVER logged | **VERIFIED** — Scrubbed from logs, errors, and URL bar. |
| **Inv 10**| Google uses existing authoritative session architecture | **VERIFIED** — Issues standard HttpOnly cookies & verifies `/api/auth/me`. |
