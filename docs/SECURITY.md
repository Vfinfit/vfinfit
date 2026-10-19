# vFINFIT Security Policy & Hardening Standards

**Document Version:** 1.0.0  
**Status:** Authoritative Production Policy  

---

## 1. Authentication Standards

1. **Authoritative Session Management:**
   - Web application sessions MUST use `HttpOnly`, `Secure`, `SameSite=Lax` cookies.
   - Mobile and API clients MUST provide valid Supabase Auth JWTs in the `Authorization: Bearer <token>` header.
   - Service-role keys MUST NEVER be passed as bearer tokens by client requests or fallbacks.
2. **Brute-Force & Credential Stuffing Defense:**
   - Distributed rate limiting on `/api/auth/login` (maximum 5 attempts per minute per IP/email).
   - Rate limiting on `/api/auth/otp` and `/api/auth/resend` to prevent SMS/email flooding.
   - Generic authentication error messages: *"Email or password is incorrect"* (prevents user enumeration).
3. **Mandatory Administrative 2FA:**
   - All `ADMIN` role logins require TOTP MFA challenge verification before granting access to privileged administrative routes.
   - `ENFORCE_ADMIN_MFA=true` is mandatory in all production configurations.

---

## 2. Authorization & Tenant Isolation (IDOR / BOLA Prevention)

1. **Role-Based Access Control (RBAC):**
   - Every API endpoint is protected by `requireAuth()`, `requireRole()`, or `requireAnyRole()`.
   - Never trust frontend route guards or hidden UI elements.
2. **Object-Level Authorization Matrix:**
   - **Service Requests:** Customers can only view and update service requests where `customerId == session.customerId`. Agents can only access requests submitted by their assigned kiosk.
   - **Invoices & Receipts:** Access requires ownership validation (`invoice.customerId == session.customerId`) or `ADMIN` role.
   - **Deliverables & Documents:** Signed download URLs generated only after verifying user ownership or administrative assignment.
3. **Administrative Impersonation Controls:**
   - Admins can only impersonate with a verified admin session and active MFA.
   - Impersonation sessions MUST generate an immutable audit log entry containing: admin ID, target user ID, reason, and timestamp.

---

## 3. Secret Management & Zero-Leakage Policy

1. **Storage & Configuration:**
   - Zero secrets committed to Git repositories.
   - Secrets are loaded exclusively via encrypted platform environment variables (Vercel Project Settings / Secret Manager).
   - All `.env*` and `extra.env` files are strictly excluded via `.gitignore`.
2. **Client Bundle Sanitization:**
   - Frontend bundles (`/js/*`, `website/dist/*`) MUST NOT contain private API keys, database connection strings, or service-role keys.
   - Frontend only has access to publishable anon keys (`SUPABASE_ANON_KEY`).
3. **Startup Validation:**
   - Fastify backend and Express server MUST validate required environment variables at boot and fail closed immediately if mandatory secrets are missing.

---

## 4. HTTP Headers, CORS & CSRF Protection

1. **CORS Allowlist:**
   - Strict origin validation against `TRUSTED_ORIGINS`.
   - Wildcard `*` is strictly prohibited on endpoints accepting credentials (`credentials: true`).
2. **Security Headers:**
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Content-Security-Policy: default-src 'self' ...`
3. **CSRF Defense:**
   - State-changing mutations (POST/PUT/DELETE/PATCH) using cookie authentication MUST enforce SameSite cookie policies and custom headers (`Content-Type: application/json` or anti-CSRF tokens).

---

## 5. Audit Logging & Security Observability

1. **Mandatory Audited Operations:**
   - Authentication success, failure, and logout.
   - Admin MFA enrollment and verification.
   - Admin impersonation start and termination.
   - Service request status transitions (with reason).
   - Payment status changes, refunds, and dispute logs.
   - Account deletion and session revocation.
2. **Log Sanitization:**
   - Automatic redaction of: `password`, `token`, `secret`, `salt`, `hash`, `cvv`, `cardNumber`, `aadhaar`.

---

## 6. Security Incident Response Protocol

1. **Compromised Credential Revocation:**
   - Immediately rotate compromised service keys in Supabase, PayU, Resend, and Meta dashboards.
   - Update Vercel environment variables and redeploy immediately.
2. **Session Invalidation:**
   - Execute `DELETE FROM auth.sessions` or call `supabase.auth.admin.signOut(userId, 'all')` to invalidate active attacker sessions.
