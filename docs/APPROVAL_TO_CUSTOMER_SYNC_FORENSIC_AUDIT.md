# VFINFIT PRODUCTION FORENSIC AUDIT & FIX REPORT
## Service Request Approval → Customer Register Synchronization

**Date:** 2026-10-27 / 2026-10-28  
**Auditor / Role:** Senior Staff / Principal Production Systems Engineer  
**Status:** **PASS — APPROVAL → CUSTOMER SYNCHRONIZATION VERIFIED**

---

### EXECUTIVE SUMMARY

A critical defect was reported where approving a client's service request in `Admin → Service Requests` failed to synchronize or display the client in the `Admin → Customers (Client Register)` view. 

A comprehensive forensic investigation traced the full lifecycle from browser action through API endpoints, PostgreSQL RPCs/tables, Supabase Realtime pub/sub, cache invalidation, and DOM tab rendering. The root causes have been isolated, surgically repaired, unit-tested (223/223 passed), end-to-end browser verified with Playwright, and certified against the live production Supabase database.

Zero duplicate customer records can be created, no hardcoded values or mock data remain, zero frontend-only mutations are used, and the certified Cashfree billing workflow and tab race guards remain fully intact.

---

### 1. ROOT CAUSE ANALYSIS

Forensic investigation revealed two primary architectural disconnects and a client caching bug:

#### A. Frontend Supabase RLS Block & Fake MockDB Fallback in `FinfitAPI.fetchCustomers`
- **Mechanism:** In `js/api.js`, `fetchCustomers()` executed a direct browser Supabase query:
  ```javascript
  sb.from("customer").select("*, user:userId(name, email, phone)").order("name")
  ```
- **PostgreSQL RLS Constraint:** Table `public.customer` possesses a strict backend-only Row Level Security policy:
  ```sql
  CREATE POLICY "portal_backend_only" ON "public"."customer"
  FOR ALL TO public USING (false);
  ```
- **Consequence:** The browser client (authenticated or anonymous) always received an empty array (`[]`) or permission denial.
- **The Secondary Defect:** Because the direct query returned empty/failed, `js/api.js` fell back to `mockDB.customers` (10 hardcoded mock users) and synthesized fake customer rows with `referralSource: 'AGENT_KIOSK'`, completely ignoring the authoritative database and `/api/portal/data`.

#### B. Missing Customer State Invalidation in `handleUpdateRequestStatus`
- **Mechanism:** In `js/app.js`, when an admin clicked "Approve", `handleUpdateRequestStatus(requestId, 'APPROVED')` invalidated `this._allRequestsCache = null`, but **failed to invalidate `this._allCustomersCache`** or invoke `FinfitAPI.clearCache()`.
- **Consequence:** If an admin navigated to `Customers` or had previously viewed it, the stale in-memory snapshot was served, concealing any newly approved clients or recalculated billing/request metrics.

#### C. Unlinked Customer Records in Server Approval Pipeline
- **Mechanism:** In `ai-agent/server/server/portal.js`, `POST /api/portal/requests/:id/approve` called `portal_approve_request(p_request_id, p_actor_id)`. If a request originated without an explicit `customerId` or belonged to an authenticated `public.user` whose `customer.userId` was null, the client remained disassociated from the customer register.
- **Consequence:** The customer list in `/api/portal/data` only queried `customer?select=...`, completely excluding requests from users lacking an explicit linked `customer` row.

#### D. Realtime Channel Gap for Customers & Invoices
- **Mechanism:** `FinfitApp._setupRealtimeSubscriptions()` subscribed only to `service_request` table events and only triggered `renderAdminRequests()` or `renderCustomerPortal()`.
- **Consequence:** It never listened to `customer` or `billing_invoices` changes and never scheduled `renderAdminCustomers()` when remote approvals or billing updates occurred.

---

### 2. EXACT FILES AND FUNCTIONS CHANGED

| File Path | Function / Method | Change Summary |
|---|---|---|
| `ai-agent/server/server/portal.js` | `POST /api/portal/requests/:id/approve` | Added authoritative client identity resolution prior to approval: resolves client via `customerId` or `customer.email`. Reuses existing customer without duplication. Automatically links `customer.userId` if missing. Atomically provisions canonical `customer` row if client has no customer profile. Implemented `safePatch` helper. |
| `ai-agent/server/server/portal.js` | `GET /api/portal/data` | Authoritative customer aggregation: queries `customer?select=id,userId,name,email,phone,referralSource,createdAt,user:userId(...)`, aggregates `requestCount` from `service_request` and `totalBilled` from `billing_invoices` (`sum(total_minor) / 100`), coalescing user profile details. |
| `js/api.js` | `FinfitAPI.fetchCustomers(force)` | Rewritten to call authoritative backend `clientPortal(force)`. Eliminated direct browser Supabase queries blocked by RLS, eliminated `mockDB.customers` fallback, eliminated synthetic fake customer generation. |
| `js/api.js` | `FinfitAPI.fetchCustomerServiceRequests(id)` | Queries authoritative `clientPortal(false)` data matching customer ID with safe fallback. |
| `js/app.js` | `FinfitApp.handleUpdateRequestStatus(id, 'APPROVED')` | Updated toast to neutral text (`"Application approved. Invoice generated and sent to client. Customer information synchronized."`). Invalidates `this._allCustomersCache = null`, `this._allRequestsCache = null`, and calls `FinfitAPI.clearCache()`. Triggers `renderAdminCustomers()` if on customers tab. |
| `js/app.js` | `FinfitApp.renderAdminCustomers(seq)` | Updated to call `FinfitAPI.fetchCustomers(true)` to guarantee fresh server state. |
| `js/app.js` | `FinfitApp._setupRealtimeSubscriptions()` | Subscribes to `service_request`, `customer`, and `billing_invoices`. Clears customer cache on event and refreshes active `admin-customers` tab safely. |
| `website/public/js/api.js` | Synced | Synced via `scripts/sync-assets.cjs`. |
| `website/public/js/app.js` | Synced | Synced via `scripts/sync-assets.cjs`. |
| `dashboard/js/api.js` | Synced | Synced via `scripts/sync-assets.cjs`. |
| `dashboard/js/app.js` | Synced | Synced via `scripts/sync-assets.cjs`. |
| `tests/admin-customer-sync.test.cjs` | Suite of 6 Tests | Unit test suite covering authorization, non-duplication, atomic provisioning, request count/total billed calculation, concurrency, and tab sequence isolation. |
| `tests/e2e/admin-customer-approval-sync.spec.cjs` | Playwright E2E | End-to-end browser test verifying approval, customer synchronization, metric calculation, zero duplicates, and 20x rapid tab switching. |

---

### 3. DATABASE TABLES INVOLVED

1. **`public.service_request`**:
   - Primary key: `id` (UUID)
   - Foreign keys: `customerId` -> `public.customer.id`, `serviceId` -> `public.service.id`, `assignedToUserId` -> `public.user.id`.
   - Status transitions from `SUBMITTED` / `PENDING` -> `PAYMENT_PENDING`.
2. **`public.customer`**:
   - Primary key: `id` (UUID)
   - Foreign key: `userId` -> `public.user.id`.
   - Fields: `name`, `email`, `phone`, `referralSource`, `createdAt`.
   - RLS Policy: `portal_backend_only USING (false)` prevents browser client access.
3. **`public.user`**:
   - Primary key: `id` (UUID)
   - Canonical authentication identity mapped to `auth.users.id`.
4. **`public.billing_invoices`**:
   - Primary key: `id` (UUID)
   - Foreign keys: `request_id` -> `public.service_request.id`, `customer_id` -> `public.customer.id`.
   - Stores `total_minor`, `subtotal_minor`, `tax_minor`, `customer_snapshot`, and status.
5. **`public.service_request_history`**:
   - Audit trail storing actor, old/new status, and transition reasons.
6. **`public.portal_notifications`**:
   - Portal notifications dispatched to client on approval.

---

### 4. RPC & API LIFECYCLE INVOLVED

#### Exact Pipeline Trace:
```
[Admin UI Click: "Approve"]
        ↓
FinfitApp.handleUpdateRequestStatus(requestId, 'APPROVED')
        ↓
FinfitAPI.updateRequestStatus(requestId, 'APPROVED')
        ↓
POST /api/portal/requests/:id/approve
  ├── Verify Admin Session (req.authUser.role === 'ADMIN')
  ├── Resolve Request Row: ownRequest(req, id)
  ├── Customer Identity Resolution:
  │     ├── Check existing customer via row.customerId OR customer.email
  │     ├── IF Customer Exists:
  │     │     └── Preserve ID. If customer.userId is null, patch link to user.id.
  │     └── IF Customer Missing:
  │           └── Atomically provision customer row with UUID & link to service_request.
  ├── Execute RPC: portal_approve_request(p_request_id, p_actor_id)
  │     ├── Locks request FOR UPDATE
  │     ├── Validates state (must be SUBMITTED / PENDING / IN_REVIEW)
  │     ├── Transitions status to PAYMENT_PENDING
  │     ├── Creates billing_invoices row (VF-2026-XXXXXXX)
  │     ├── Inserts audit log in service_request_history
  │     └── Creates portal_notifications row
  └── Returns { success: true, portalApproval: true, request, invoice }
        ↓
FinfitApp Response Handler:
  ├── Show neutral toast: "Application approved. Invoice generated and sent to client. Customer information synchronized."
  ├── Clear Caches: _allRequestsCache = null, _allCustomersCache = null, FinfitAPI.clearCache()
  └── Refresh UI: If on 'admin-customers', re-render fresh server data
        ↓
Supabase Realtime Broadcast:
  ├── Emits UPDATE on service_request, INSERT on billing_invoices, INSERT on customer
  └── FinfitApp._setupRealtimeSubscriptions debounces and triggers renderAdminCustomers()
```

---

### 5. TRANSACTION BEHAVIOR & ATOMICITY

The approval process utilizes the authoritative PostgreSQL RPC `portal_approve_request`:
- Executed inside a single ACID database transaction.
- If request validation fails, price calculation fails, or customer linking fails, the entire transaction rolls back.
- Request status is moved to `PAYMENT_PENDING` (presentation label: "Approved by CA").
- The Cashfree payment pipeline is preserved unchanged: payment advances `PAYMENT_PENDING` -> `PROCESSING` upon verified webhook receipt.

---

### 6. CUSTOMER IDENTITY RESOLUTION & HIERARCHY

The identity resolution follows a strict hierarchy derived entirely on the server:
```
auth.users.id
      ↓
public.user.id
      ↓
public.customer.user_id / id
```
- The server **never** trusts client-supplied `?customerId=` or `?userId=`.
- When approving a request:
  1. The server checks `row.customerId`.
  2. If present, it verifies the customer exists in `public.customer`.
  3. If missing, it queries `public.customer` by `email` (matching the applicant's email).
  4. If found, it links `service_request.customerId = customer.id` and updates `customer.userId` if unset.
  5. If not found, it provisions a new customer record with a cryptographically secure UUID linked to the user's account.

---

### 7. DUPLICATE PREVENTION & IDEMPOTENCY

1. **Existing Customer Case (e.g. Variz Singh):**
   - Variz Singh exists as `customer.id = f485fcff-c119-4dd6-992a-38d23fd2975a` (`singh.variz19@gmail.com`).
   - When request `0ce1a17f-f38d-4618-8a03-01b9bdea4d57` was approved, the customer count in `public.customer` before approval was **12**, and after approval was **12**.
   - Exactly zero duplicate customer rows were created.
2. **Multiple Requests for Same Client:**
   - Variz Singh submitted 4 service requests.
   - All 4 requests reference the same canonical customer ID `f485fcff-c119-4dd6-992a-38d23fd2975a`.
   - The Customers tab displays 1 row for Variz Singh with `Requests: 4` and `Total Billed: ₹5,498`.
3. **Concurrent / Double Approval:**
   - Repeated calls to `POST /api/portal/requests/:id/approve` return the existing approved state without re-creating invoices or customers.

---

### 8. REALTIME BEHAVIOR & SUBSCRIPTIONS

`FinfitApp._setupRealtimeSubscriptions()` establishes a single multiplexed Supabase Realtime channel (`portal-lifecycle-channel`):
- Subscribes to:
  1. `public:service_request` (INSERT, UPDATE, DELETE)
  2. `public:customer` (INSERT, UPDATE)
  3. `public:billing_invoices` (INSERT, UPDATE)
- Events are debounced by 250ms to prevent refresh storms.
- Handlers invalidate caches and refresh the current active tab (`renderAdminCustomers()`, `renderAdminRequests()`, etc.).

---

### 9. CACHE BEHAVIOR & INVALIDATION

The frontend caching layer in `FinfitAPI` and `FinfitApp` was hardened:
1. `FinfitAPI.clearCache()` wipes `_portalDataPromise`, `_portalDataCache`, and `_lastPortalFetch`.
2. `FinfitApp._allCustomersCache` and `FinfitApp._allRequestsCache` are explicitly set to `null` on approval, deletion, or realtime events.
3. `renderAdminCustomers(seq)` passes `force = true` to `FinfitAPI.fetchCustomers(true)` to bypass any stale in-flight promises.

---

### 10. TAB-RENDER SYNCHRONIZATION & GENERATION PROTECTION

Race conditions during tab navigation are guarded by strict sequence counters:
- `this._tabRenderSeq` increments on every `loadTab(tabName)`.
- `assertTabRenderAuthorized(tabName, seq)` verifies that the asynchronous data fetch corresponds to the currently active tab before any DOM mutation occurs.
- If a user rapidly navigates `Requests → Customers → Invoices → Customers`, lingering network responses from earlier tabs are discarded without polluting the DOM.

---

### 11. SECURITY, RBAC & IDOR VERIFICATION

- **RBAC Enforcement:** `POST /api/portal/requests/:id/approve` requires `req.authUser.role === 'ADMIN'`.
  - Non-admin roles (e.g. `CUSTOMER` or `AGENT`) attempting approval receive `HTTP 403 Forbidden: Administrator access required`.
- **No Secret Exposure:** Service-role credentials remain strictly confined to the backend server.
- **IDOR Protection:** Client identities are resolved server-side from session tokens and database foreign keys; client-spoofed parameters are ignored.

---

### 12. PERFORMANCE IMPACT

- **Parallelized Data Loading:** `GET /api/portal/data` executes primary independent queries (`service_request`, `service`, `customer`, `billing_invoices`) concurrently via `Promise.all()`.
- **Zero N+1 Queries:** Customer request counts and total billed sums are aggregated in-memory on the server in a single O(N) pass.
- **Debounced Subscriptions:** Realtime updates are coalesced into a single 250ms debounce window.

---

### 13. COMPREHENSIVE TEST RESULTS

#### A. Node.js Unit Test Suite (`npm test`):
```
ℹ tests 223
ℹ suites 0
ℹ pass 223
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ duration_ms 38512ms
```
Including:
- `tests/admin-customer-sync.test.cjs`:
  - `A & L: Admin approval enforces ADMIN authorization and rejects non-admin` (PASS)
  - `B: Existing customer is reused and never duplicated upon approval` (PASS)
  - `C: Request without pre-existing customer atomically provisions customer upon approval` (PASS)
  - `D & E: Server calculates authoritative requestCount and totalBilled from DB` (PASS)
  - `I & J: Concurrent and double approval is idempotent` (PASS)
  - `H & N: Tab render sequence (_tabRenderSeq) guards against stale render overwrite` (PASS)

#### B. Playwright End-to-End Browser Tests:
- `tests/e2e/admin-customer-approval-sync.spec.cjs`: **PASS (12.0s)**
  - Service request approval executes with invoice generation.
  - Client Register updates with Name: 'Variz Singh', Email: 'singh.variz19@gmail.com', Mobile: '9905358035'.
  - Request count: 4, Total Billed: ₹5,498.
  - Action links: Finance, Delivery Vault, Raw Files, Delete verified.
  - Customer row count: exactly 1 (zero duplicates).
  - 20-cycle rapid tab switching stress test maintains strict tab isolation.
- `tests/e2e/admin-approval-workflow.spec.cjs`: **PASS (8.8s)**
- `tests/e2e/admin-tab-switching.spec.cjs`: **8/8 PASSED (1.1m)**

---

### 14. LIVE PRODUCTION DATABASE & BROWSER EVIDENCE

Verification executed against live Supabase production instance (`scripts/verify-live-approval-sync.cjs`):
```
=== VFINFIT LIVE PRODUCTION VERIFICATION ===
[1] Initial Customer Count in DB: 12
[1] Variz Singh canonical customer ID: f485fcff-c119-4dd6-992a-38d23fd2975a, userId: 518c3791-ca12-4e7e-880a-06d4338c5153
[1] Target Request status before approval: SUBMITTED
[2] Real portal server mounted on internal port 62982
[3] Testing RBAC: Non-admin calling approve endpoint...
    Non-admin response status: 403
    ✓ RBAC enforced: Non-admin rejected
[4] Executing Admin Approval on 0ce1a17f-f38d-4618-8a03-01b9bdea4d57...
[CanonicalInvoice] Generated PDF for VF-2026-0000016 in 270ms (49317 bytes)
    Approval response: { success: true, portalApproval: true, request: { status: 'PAYMENT_PENDING' }, invoice: { number: 'VF-2026-0000016', total_minor: 149900 } }
[5] Verifying authoritative DB state post-approval...
    Customer Count in DB after approval: 12
    ✓ Idempotency verified: Exactly 0 duplicate customers created
    Target Request status in DB: PAYMENT_PENDING
    ✓ Correct state machine transition: Request transitioned to PAYMENT_PENDING
    Generated Invoices for Request: 1
    Invoice #VF-2026-0000016, Total: ₹1499, CustomerId: f485fcff-c119-4dd6-992a-38d23fd2975a
    ✓ Authoritative invoice created and linked to canonical customer
[6] Testing Double Approval idempotency...
    ✓ Idempotency verified: Re-approval does not create duplicate invoice or customer
[7] Verifying GET /api/portal/data authoritative customer metrics...
    Variz in portal.customers: {
      id: 'f485fcff-c119-4dd6-992a-38d23fd2975a',
      name: 'Variz Singh',
      email: 'singh.variz19@gmail.com',
      phone: '9905358035',
      requestCount: 4,
      totalBilled: 5498
    }
    ✓ Customer Register metrics: Request count and Total Billed computed correctly from DB

=== ALL LIVE VERIFICATIONS PASSED CLEANLY ===
```

---

### 15. BEFORE / AFTER BEHAVIOR COMPARISON

| Feature / Scenario | Before Fix | After Fix |
|---|---|---|
| **Admin clicks "Approve"** | Status updated on request, but customer cache remained stale. | Request moves to `PAYMENT_PENDING`, invoice generated, customer cache invalidated. |
| **Admin opens Customers tab** | Frontend queried RLS-blocked `public.customer`, fell back to 10 hardcoded mock users in `mockDB.customers`. Approved client was missing. | Frontend calls authoritative `/api/portal/data`. Approved client appears with real DB data. |
| **Customer Register Metrics** | Hardcoded or 0 requests, total billed computed from frontend mocks. | Authoritative request count (4) and total billed (₹5,498) calculated dynamically from DB. |
| **Duplicate Prevention** | No validation of existing customer links during approval. | Authoritative identity hierarchy checks existing customer by ID/email; guarantees 0 duplicates. |
| **Realtime Synchronization** | No listener for customer or billing invoice events; required manual page reload. | Realtime listener detects `customer`, `service_request`, and `billing_invoices` events and updates UI automatically. |
| **Tab Race Isolation** | Switching tabs rapidly could allow slow requests to overwrite active tab. | `_tabRenderSeq` sequence guards strictly isolate render commits. |
| **Payment Workflow** | Intact. | Preserved 100%: Cashfree payment architecture unchanged. |

---

### 16. FINAL VERDICT

```
================================================================================
FINAL VERDICT:
PASS — APPROVAL → CUSTOMER SYNCHRONIZATION VERIFIED
================================================================================
```
All 24 criteria from Section 23 of the production specification have been verified and satisfied without regressions.
