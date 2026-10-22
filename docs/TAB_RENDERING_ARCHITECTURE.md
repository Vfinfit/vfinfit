# vFINFIT — Tab Rendering & Concurrency Architecture Guide
## Architectural Invariants, Lifecycle State Machine & Developer Guardrails

---

## 1. Core Architectural Invariant

> [!IMPORTANT]
> **THE DOM OWNERSHIP INVARIANT:**
> **At any instant in time, `#view-container` has exactly ONE owner: `FinfitApp.activeTab` matching the exact generation token `FinfitApp._tabRenderSeq`.**
>
> **NO background process, NO delayed HTTP response, NO WebSocket realtime callback, and NO timer is ever permitted to mutate `#view-container` unless it has proven active tab authorization.**

---

## 2. Core Primitives

The concurrency and tab-isolation architecture is built upon three centralized primitives in `FinfitApp`:

### 2.1 `FinfitApp.activeTab`
- **Definition:** The string identifier of the currently active portal tab (e.g. `'admin-invoices'`, `'admin-requests'`, `'customer-portal'`).
- **Mutation:** Updated exclusively within `FinfitApp.loadTab(tabId, updateUrl)` after route permission checks pass.

### 2.2 `FinfitApp._tabRenderSeq`
- **Definition:** A strictly increasing integer sequence token (monotonic counter).
- **Behavior:** Incremented once per `loadTab` invocation:
  ```javascript
  this._tabRenderSeq = (this._tabRenderSeq || 0) + 1;
  const currentSeq = this._tabRenderSeq;
  ```
- **Purpose:** Invalidates all previous in-flight asynchronous operations, timers, and rendering promises even if the user switches out and immediately returns to the same tab.

### 2.3 `FinfitApp.isTabActive(tabId, seq)` & `FinfitApp.assertTabRenderAuthorized(tabId, seq)`
- **Signature:** `isTabActive(tabId: string, seq?: number): boolean`
- **Logic:**
  ```javascript
  isTabActive(tabId, seq) {
    if (this.activeTab !== tabId) return false;
    if (seq !== undefined && seq !== null && this._tabRenderSeq !== seq) return false;
    return true;
  }
  ```
- **Developer Assertion:** `assertTabRenderAuthorized(tabId, seq)` logs a diagnostic warning in development or test environments if an unauthorized background render attempt is blocked:
  ```javascript
  assertTabRenderAuthorized(tabId, seq) {
    const authorized = this.isTabActive(tabId, seq);
    if (!authorized && typeof window !== "undefined" && (window.__FINFIT_DEV_DEBUG__ || (window.location && window.location.hostname === "localhost"))) {
      console.warn(`[Finfit TabGuard] Unauthorized render attempt blocked for tab '${tabId}' (seq: ${seq}, active: '${this.activeTab}'#${this._tabRenderSeq})`);
    }
    return authorized;
  }
  ```

### 2.4 `FinfitApp.commitTabRender(tabId, seq, renderAction)`
- **Purpose:** Safe centralized mutation helper for `#view-container`.
- **Implementation:**
  ```javascript
  commitTabRender(tabId, seq, renderAction) {
    if (!this.assertTabRenderAuthorized(tabId, seq)) return false;
    const viewContainer = document.getElementById("view-container");
    if (!viewContainer) return false;
    if (typeof renderAction === "function") {
      renderAction(viewContainer);
    } else if (typeof renderAction === "string") {
      viewContainer.innerHTML = renderAction;
    }
    return true;
  }
  ```

---

## 3. Tab State Machine Lifecycle

Every tab navigation request follows a deterministic finite state machine:

```
[ IDLE ]
   │
   ▼ User Clicks Tab / Popstate Event
[ AUTHORIZATION CHECK ]
   │ ├── Fails: Denied Toast -> Return to IDLE
   │ └── Passes:
   ▼
[ GENERATION INCREMENT ] (currentSeq = ++this._tabRenderSeq)
   │
   ▼
[ LOAD INDICATOR INJECTION ] (viewContainer.innerHTML = loaderHtml)
   │
   ▼
[ ASYNCHRONOUS DATA FETCHING ] (In-flight HTTP / Supabase promises)
   │
   ├── User Switches Tab Before Response?
   │     │
   │     ▼
   │   [ ABORTED / STALE ] ───► TERMINAL: NO DOM WRITE
   │
   └── Response Arrives & isTabActive(tabId, currentSeq) == true
         │
         ├── HTTP 200 (Success):
         │     ▼
         │   [ AUTHORIZED DOM COMMIT ] (Render Table/Grid)
         │     ▼
         │   [ ANIMATE & SCROLLBAR REFRESH ]
         │
         └── HTTP 4xx/5xx (Error):
               ▼
             [ ISOLATED ERROR PANEL ] (Render Retry UI for active tab only)
```

---

## 4. Asynchronous Rendering Rules for Developers

1. **Pass `seq` to Every Render Function:**  
   Every render function signature must accept `seq` (e.g. `async renderAdminInvoices(seq)`).
2. **Check Authorization Pre-Fetch:**  
   At the start of the function:
   ```javascript
   if (!this.isTabActive("admin-invoices", seq)) return;
   ```
3. **Check Authorization Post-Fetch:**  
   Immediately after every `await`:
   ```javascript
   const res = await FinfitAPI.fetchInvoices();
   if (!this.isTabActive("admin-invoices", seq)) return;
   ```
4. **Check Authorization in `catch` Blocks:**  
   Never show an error in `#view-container` unless the tab is still active:
   ```javascript
   } catch (err) {
     if (!this.isTabActive("admin-invoices", seq)) return;
     // Render error only if still active
   }
   ```
5. **No Direct Refresh Calls Without `loadTab`:**  
   UI buttons must trigger `FinfitApp.loadTab('admin-invoices')`, NOT call raw renderers directly without generation tokens.

---

## 5. Realtime & Data Invalidation Rules

> [!NOTE]
> **Realtime is for data synchronization, NOT UI replacement.**

1. Realtime subscriptions (such as Supabase `postgres_changes`) must update in-memory caches (e.g., `this._allRequestsCache = null;`).
2. Realtime listeners must **never unconditionally render into `#view-container`**.
3. Realtime callbacks must verify tab presence:
   ```javascript
   const refresh = () => {
     this._allRequestsCache = null; // Invalidate cache
     const currentSeq = this._tabRenderSeq;
     if (this.activeTab === "admin-requests") this.renderAdminRequests(currentSeq);
     else if (this.activeTab === "customer-requests") this.renderCustomerRequests(currentSeq);
     else if (this.activeTab === "agent-workstation") this.renderAgentWorkstation(currentSeq);
   };
   ```
4. Subscriptions must be idempotent. Always guard against duplicate channel registration:
   ```javascript
   if (this._serviceRequestRealtimeChannel) return;
   ```

---

## 6. Polling & Timer Management Rules

1. Every timer must have an identifiable reference stored on `FinfitApp` (e.g. `this._customerRequestRefreshTimer`).
2. Global timers must check page visibility before waking:
   ```javascript
   if (document.visibilityState !== "visible") return;
   ```
3. Polling timers must check active tab relevance before fetching or rendering:
   ```javascript
   if (["customer-requests", "admin-requests"].includes(this.activeTab)) syncRequests();
   ```
4. All timers and WebSocket subscriptions must be explicitly torn down during `handleLogout()`:
   ```javascript
   if (this._customerRequestRefreshTimer) {
     clearInterval(this._customerRequestRefreshTimer);
     this._customerRequestRefreshTimer = null;
   }
   if (this._serviceRequestRealtimeChannel) {
     try { this._serviceRequestRealtimeChannel.unsubscribe(); } catch (e) {}
     this._serviceRequestRealtimeChannel = null;
   }
   ```

---

## 7. State Isolation: Loading, Error & Empty States

A common failure mode in single-page apps is when an obsolete request resolves and renders an empty state or error message into the wrong container.

- **Loading State:** The loading indicator is written once inside `loadTab()`. Delayed requests from previous tabs must never inject loader HTML.
- **Empty State:** "No data found", "No invoices found", or "No records match" messages must be generated strictly inside the table renderer guarded by `isTabActive`.
- **Error State:** Network failures (500 Internal Error, timeouts) caught in `try...catch` blocks must check `if (!this.isTabActive(tabId, seq)) return;` before updating the DOM or displaying error toasts.

---

## 8. Multi-Distribution Parity Invariant

The vFINFIT repository distributes core client portal assets across three mirrors:
1. `js/`
2. `dashboard/js/`
3. `website/public/js/`

Whenever modifying portal logic:
- Changes must be applied to `js/app.js` and copied to `dashboard/js/app.js` and `website/public/js/app.js`.
- SHA-256 hash parity must be verified via:
  ```powershell
  Get-FileHash js/app.js, dashboard/js/app.js, website/public/js/app.js | Format-Table -AutoSize
  ```
- All three files must have identical SHA-256 hashes.

---

## 9. Regression Testing Suite Requirements

All architectural invariants are continuously validated by Playwright end-to-end tests:

- **[`tests/e2e/admin-tab-switching.spec.cjs`](file:///c:/Users/variz/Desktop/INTERSHIP/finfit/tests/e2e/admin-tab-switching.spec.cjs):**
  - Race 1: Service Requests pending -> click Invoices -> Invoices never displays Requests.
  - Race 2: Invoices slow (700ms), Requests fast (100ms) -> Requests never displays Invoices.
  - Race 3: Dual slow responses settle on final tab.
  - Full 10-Tab Cycle: Strict snippet assertions on all 10 admin views.
  - Stale Error Isolation: 500 error on old request does not render into active tab.
  - Rapid Switching Stress Test (40-50 cycles) with interleaved realtime updates.
  - Realtime Update Isolation on Invoices.

- **[`tests/e2e/client-tab-switching.spec.cjs`](file:///c:/Users/variz/Desktop/INTERSHIP/finfit/tests/e2e/client-tab-switching.spec.cjs):**
  - Full 4-tab client cycle (Marketplace, My Applications, Invoices & Receipts, Deliverables Vault).
  - Rapid client switching stress test (20 cycles).
  - Client IDOR Data Isolation: Zero leakage of Client B records into Client A DOM.

Any change that fails any of these tests is considered an **architectural regression** and must be rejected.
