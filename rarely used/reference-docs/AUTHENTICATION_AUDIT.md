# VFinFit — Client Authentication & Identity Resolution Security Audit

**Document Date:** September 2026  
**Auditor:** Antigravity AI Security & Systems Engineering  
**Scope:** VFinFit Platform (Client Portal, Landing & Marketing Pages, Node/Express AI-Agent Backend, Supabase Auth & PostgreSQL Database)  
**Status:** Audit Completed — Architecture Redesign & Remediation Planned

---

## Executive Summary

A comprehensive, end-to-end security and architectural audit of the VFinFit Client Portal authentication, authorization, and data isolation systems was conducted across the codebase and live Supabase infrastructure (`soxsxeubcnmkmilgkhus.supabase.co`).

The audit revealed severe architectural vulnerabilities across all layers:
1. **Frontend-Only Authentication & Mock Fallbacks:** If Supabase session is missing or fails, `js/app.js` and `js/supabase-auth.js` automatically manufactured simulated users (`usr_cust_01`, `usr_admin_01`), forged mock JWTs (`mock_jwt_token_...`), and granted portal access without authentication.
2. **Plaintext Password Storage in LocalStorage:** `signUp()` and `signIn()` stored plain user passwords in `localStorage` under `finfit_registered_customers`.
3. **Cross-Client Data Leakage via Fallbacks:** When a real customer had 0 service requests, `renderCustomerRequests()` in `js/app.js` executed:
   ```javascript
   if (myReqs.length === 0 && allReqs.length > 0 && (!user || user.email === 'client@finfit.io' || user.role === 'CUSTOMER')) {
     myReqs = allReqs;
   }
   ```
   This literally leaked every customer's application, private notes, document names, and financial fees to any new client!
4. **URL Role Escalation:** `preHydrateSession()` in `js/app.js` read `?role=ADMIN` or `?role=CUSTOMER` from URL query parameters and switched authorization state accordingly.
5. **Disconnected Login Methods & Identity Fragmentation:** Email+Password, Email+OTP, and Google OAuth were handled differently across `index.html`, `js/supabase-auth.js`, and `website/src/services/supabaseAuth.js`, with OTP and OAuth set to `shouldCreateUser: true`, creating orphan accounts unmapped to client records.
6. **Backend APIs Lacking Client-Bound Authorization:** `/api/invoices`, `/api/financials/client/:id`, and `/api/clients/:id` accepted client identifiers from URL parameters or query strings without validating the calling user's Supabase session.

---

## 1. Existing Supabase Auth Implementation

### 1.1 Infrastructure & SDKs
* **Project URL:** `https://soxsxeubcnmkmilgkhus.supabase.co`
* **Anon Key:** Hardcoded in `js/supabase-auth.js`, `dashboard.html`, `website/src/services/supabaseAuth.js`, and `.env` files.
* **Service Role Key:** Available in `.env.seed` and `ai-agent/server/server/.env.local`.
* **Client Initialization:**
  - In browser: Initialized in `js/supabase-auth.js` (`window.FinFitAuth`) using `@supabase/supabase-js` v2 from CDN.
  - In Vite website: Initialized in `website/src/services/supabaseAuth.js` (`authService`).
  - In server (`ai-agent/server/server/index.js` & `db.js`): Uses raw REST fetch calls with `SUPABASE_SERVICE_KEY`.

### 1.2 Discrepancies
* Two separate implementations of `supabaseAuth` existed (`js/supabase-auth.js` and `website/src/services/supabaseAuth.js`), diverging in role resolution, fallback handling, and storage structures.
* Token refresh was enabled in config (`autoRefreshToken: true`), but the dashboard and APIs rarely read the fresh access token, instead relying on static strings in `localStorage.getItem("finfit_auth_session")`.

---

## 2. Existing Login Methods

Three login methods existed across the surfaces, but with fragmented, insecure implementations:

### 2.1 Email + Password
* **Implementation:** `signInWithPassword({ email, password })`.
* **Critical Flaws:**
  - If Supabase returned an error (e.g. unconfirmed email, wrong password), the code fell back to checking `localStorage.getItem("finfit_registered_customers")` and `mockDB.users`.
  - Forged a fake session (`access_token: "mock_jwt_token_" + Date.now()`).
  - In `index.html`, the modal form handler `handleAuthFormLogin` actually discarded the password field entirely and immediately called `handleSendLoginOTP`, breaking password-only logins.

### 2.2 Email + OTP
* **Implementation:** `sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })` paired with custom transactional email delivery via `otp-service.js` and server `/api/send-otp-email`.
* **Critical Flaws:**
  - `shouldCreateUser: true` allowed arbitrary email addresses to be auto-registered in Supabase Auth without an associated VFinFit `customer` profile.
  - No pre-validation occurred to verify whether the email was registered as an eligible VFinFit client.
  - If Supabase verification failed, a secondary `window.FinfitOTP.verifyOTP(otpInput)` fallback accepted mock verification codes and minted fake user IDs (`usr_otp_Date.now()`).

### 2.3 Google OAuth
* **Implementation:** `sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '/dashboard.html?role=CUSTOMER' } })`.
* **Critical Flaws:**
  - Any random Gmail account could authenticate with Google and receive a valid Supabase session.
  - When returning to `/dashboard.html?role=CUSTOMER`, `checkAuthGuard()` failed to verify if this Google email belonged to an existing VFinFit client. It simply defaulted `effectiveRole = "CUSTOMER"` and granted Client Portal access to an unlinked or blank profile.
  - Did not link Google identities with pre-existing client records that share the same normalized email address.

---

## 3. Existing Session Handling

* **Dual Storage Conflict:**
  - Supabase Auth maintains its internal session in `sb-soxsxeubcnmkmilgkhus-auth-token` in `localStorage`.
  - Application code independently serialized a custom object into `localStorage.setItem("finfit_auth_session", ...)`.
* **Session Desynchronization:**
  - When Supabase session expired or was signed out in another tab, `finfit_auth_session` remained in `localStorage`, leading to zombie sessions.
  - In `js/app.js`:
    ```javascript
    if (!session) {
      session = {
        access_token: "active_token",
        user: {
          id: stored?.user?.id || "usr_cust_01",
          email: stored?.user?.email || "customer@finfit.io",
          ...
        }
      };
    }
    ```
    If `getSession()` returned `null`, instead of redirecting to login, the application invented a session!

---

## 4. Existing Client Mapping Architecture

### 4.1 Database Models
The database contains two core tables:
1. `public.user`:
   - `id`: UUID (matches `auth.users.id`).
   - `email`: string, unique.
   - `role`: Enum (`CUSTOMER`, `AGENT`, `ADMIN`).
   - `name`, `phone`, etc.
2. `public.customer`:
   - `id`: UUID (Primary Key, represents the VFinFit Client / Customer record).
   - `userId`: Nullable UUID (Foreign Key referencing `user.id`).
   - `email`, `name`, `phone`, `referralSource`, etc.

### 4.2 Legacy vs Active Tables
* The database also contains legacy unmigrated tables: `public.clients` and `public.profiles`.
* Active application queries use `customer` and `user`.
* **The Mapping Gap:**
  - When leads/applications are pre-registered via public forms or kiosks, a `customer` row is created with `userId = NULL`.
  - Linking only occurred best-effort via `linkCustomerRecord` in `js/app.js`:
    ```javascript
    await sb.from("customer").update({ userId: session.user.id }).eq("email", profile.email).is("userId", null);
    ```
  - If multiple customer records shared an email, or if email casing/whitespace differed, linking failed or linked non-deterministically.
  - Currently in Supabase: 8 customers are linked, while 6 customers have `userId IS NULL` (including 5 duplicate rows for `tanishkasingh3122@gmail.com`).

---

## 5. Existing RLS Policies

Database migration inspection revealed:
* `user`:
  - `admin full access user`: `app_user_role() = 'ADMIN'`.
  - Trigger `trg_enforce_client_role_immutable`: blocks client-side role elevation.
  - Missing a clean SELECT policy for `CUSTOMER` to read own record (`id = auth.uid()`).
* `customer`:
  - `admin full access customer`: `app_user_role() = 'ADMIN'`.
  - `agent can read all customers`: `app_user_role() = 'AGENT'`.
  - `user can read own customer`: `userId = (auth.uid())::text`.
* `service_request`:
  - `admin full access service_request`: `app_user_role() = 'ADMIN'`.
  - `agent can read all service requests`: `app_user_role() = 'AGENT'`.
  - `submit service_request for own or unclaimed customer`: INSERT only.
  - **CRITICAL VULNERABILITY:** **NO SELECT policy existed for CUSTOMER on `service_request`!**
    Because of this omission, direct queries by customers returned 0 rows, which induced developers to introduce the insecure all-customer data leak fallback in `js/app.js`!
* `payment`:
  - `admin full access payment`: `app_user_role() = 'ADMIN'`.
  - `agent can read all payments`: `app_user_role() = 'AGENT'`.
  - `create pending payment`: INSERT only.
  - **CRITICAL VULNERABILITY:** **NO SELECT policy existed for CUSTOMER on `payment`!**
* `service_deliverable`:
  - RLS enabled with **zero policies** (silent deny-all). Deliverables could not be read directly by clients.

---

## 6. Existing OAuth Implementation

* Triggered via `signInWithOAuth({ provider: 'google', options: { redirectTo } })`.
* Lacks pre-verification and post-authentication client resolution.
* An unknown user logging in via Google was granted a Supabase session and immediately admitted to `/dashboard.html?role=CUSTOMER` with no existing VFinFit client account.
* No account linking logic to bind verified Google email to pre-existing `customer` records where `userId` was null.

---

## 7. Existing OTP Implementation

* Frontend invoked both `sb.auth.signInWithOtp` and custom server endpoint `/api/send-otp-email`.
* `shouldCreateUser: true` in `js/supabase-auth.js` allowed OTP to create arbitrary accounts.
* Dual OTP verification attempted Supabase `verifyOtp`, but on failure fell back to `window.FinfitOTP.verifyOTP(otpInput)` and issued simulated customer credentials.
* Rate limiting on `/api/send-otp-email` was in-memory and easily circumvented.

---

## 8. Authentication Vulnerabilities Matrix

| Severity | Vulnerability Description | Location | Impact |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | Mock Session Manufacturing & Bypass | `js/app.js:315-327` | Anyone can access the portal without credentials |
| **CRITICAL** | Plaintext Password Storage in LocalStorage | `js/supabase-auth.js:116` | Credential theft via XSS or browser inspection |
| **CRITICAL** | Mock User Fallback & Passwordless Bypass | `js/supabase-auth.js:176-200` | Any email can be impersonated without password |
| **CRITICAL** | OTP Secondary Bypass | `index.html:1842-1854` | Arbitrary OTP codes bypass authentication |
| **HIGH** | URL Parameter Role Injection (`?role=ADMIN`) | `js/app.js:221-235` | Users can claim roles via URL manipulation |
| **HIGH** | Unchecked Google OAuth Portal Access | `StitchNewWebsite.jsx:202` | Unknown Google accounts access empty portal |

---

## 9. Authorization & Data Isolation Vulnerabilities

| Severity | Vulnerability Description | Location | Impact |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | Mass Cross-Client Application Leakage | `js/app.js:5714-5716` | New clients see all other clients' filings & fees |
| **CRITICAL** | Unprotected Invoices API Parameter | `ai-agent/server/server/index.js:92-95` | `GET /api/invoices?customerId=...` returns any client's invoices |
| **CRITICAL** | Unprotected Client Financials API | `ai-agent/server/server/index.js:86-90` | `GET /api/financials/client/:id` exposes financial breakdown |
| **CRITICAL** | Missing RLS SELECT on `service_request` & `payment` | Supabase Database | Customers cannot query own records via Supabase |
| **HIGH** | FinBot Tool Data Scope Bypass | `ai-agent/server/server/index.js:354` | AI queries can pull other clients' data |

---

## 10. Duplicate User & Client Risks

* **Case-Sensitivity & Whitespace:** In `customer` table, emails were stored with inconsistent casing and leading/trailing whitespace.
* **Multiple Rows per Email:** Audit discovered 5 separate `customer` rows for `tanishkasingh3122@gmail.com` with different IDs:
  - `7ac4d488-3214-4a0d-a3ef-82d6d7f62ef5`
  - `01686fd7-2524-4f01-a5df-5313324a8b50`
  - `9bf1e36d-1719-4476-9aa7-0ee474dfd10f`
  - `5b07b156-15f6-45ce-b329-23124f0fb018`
  - `f56ccee9-7bbc-41d3-813d-fd4cbf08ffbf`
* **Risk:** Arbitrary selection of customer ID results in fragmented invoices and lost application history. Identity resolution must deterministically map to the canonical record.

---

## 11. Mock Authentication & Fallbacks Identified for Removal

1. `mockDB` in `js/api.js` (lines 17-68) — hardcoded users, customers, and invoices.
2. `finfit_registered_customers` in `localStorage` — stores plain text passwords and fake profiles.
3. `active_token` / `mock_jwt_token_...` session fabrication in `js/app.js` and `js/supabase-auth.js`.
4. Fallback customer auto-creation `usr_cust_Date.now()` on OTP failure.
5. Insecure fallback `myReqs = allReqs` in `js/app.js:5714`.
6. Hardcoded role overrides based on regex patterns (e.g. `/admin|ceo/i.test(email)`).

---

## 12. Proposed Canonical Architecture

### 12.1 Identity Invariant
```text
AUTH METHOD (Password, OTP, or Google)
                 ↓
         SUPABASE AUTH
                 ↓
           auth.users.id (UUID)
                 ↓
        public.user (role = 'CUSTOMER')
                 ↓
       public.customer.id (CLIENT-ID)
                 ↓
       EXACT CLIENT PORTAL
```

### 12.2 Key Architectural Components
1. **Unified Auth Service:** Single source of truth in frontend (`window.FinFitAuth` & React `authService`). No fallback accounts or stored passwords.
2. **Canonical Identity Endpoint (`GET /api/auth/me`):**
   - Validates Supabase JWT from `Authorization: Bearer <token>`.
   - Resolves `auth.uid()` -> `user` (`role = 'CUSTOMER'`) -> `customer` (`client_id`).
   - Rejects unauthenticated or unauthorized callers.
3. **Pre-Authentication Lookup (`POST /api/auth/check-account`):**
   - Normalizes email (`toLowerCase().trim()`).
   - Returns `{ exists: true|false }` without exposing PII.
   - Prevents OTP dispatch to non-existent accounts.
   - `signInWithOtp` configured with `shouldCreateUser: false`.
4. **Controlled Google OAuth Resolution:**
   - Google login verifies identity.
   - Callback verifies VFinFit account eligibility.
   - If no account exists: signs out immediately and renders "No VFinFit account found. Create an account to continue."
   - If account exists: links Google `auth.uid()` to canonical `customer` record.
5. **Ownership-Ignoring Client APIs:**
   - Client Portal queries `/api/client/*` (`/dashboard`, `/invoices`, `/documents`, `/financials`).
   - The backend derives ownership solely from `auth.uid() -> customer.id`. User-supplied query parameters are ignored.
6. **Direct Supabase RLS Policies:**
   - Add RLS policies for `CUSTOMER` role on `service_request`, `payment`, `service_deliverable`, `service_request_document` requiring:
     `customerId IN (SELECT id FROM public.customer WHERE "userId" = (auth.uid())::text)`.
