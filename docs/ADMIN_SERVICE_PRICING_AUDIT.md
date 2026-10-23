# VFINFIT — ADMIN SERVICE PRICING AUDIT (P0)

**Document Status:** Complete Forensic Audit  
**Date:** October 2026  
**Auditor:** Antigravity AI Engineering Team  
**Scope:** Service catalog, pricing models, database schema, payment gateways (Cashfree only; no PayU), invoice snapshot immutability, RBAC authorization, and frontend tab-rendering architecture.

---

## 1. Executive Summary

This forensic audit investigates the end-to-end service fee lifecycle across the vFINFIT platform. The objective is to design and implement a production-grade, secure, admin-only fee management capability within the existing **Admin Portal → Services → Service Catalogue** tab (`admin-services`) while strictly preserving existing UI structures, invoice immutability, Cashfree payment calculations, and role-based access control (RBAC).

---

## 2. Authoritative Database Schema & Pricing Field

### 2.1 Database Tables Involved

1. **`public.service`** (Service Catalog Entity):
   - `id` (`text`/`uuid`): Primary key.
   - `name` (`text`): Display name of the service (1–120 characters).
   - `description` (`text`): Optional Markdown/text description (up to 3,000 chars).
   - `category` (`text`): Classification (`INDIVIDUAL`, `BUSINESS`, `VALUE_ADDED`, `INTERNAL`).
   - `isActive` (`boolean`): Active catalog flag.
   - `displayOrder` (`integer`): Ordinal rank in the catalog.
   - `createdAt`, `updatedAt` (`timestamptz`): Audit timestamps.

2. **`public.service_pricing`** (Authoritative Price History):
   - `id` (`text`/`uuid`): Primary key.
   - `serviceId` (`text`): Foreign key referencing `public.service(id)` on delete cascade.
   - `basePrice` (`numeric(12,2)` / `Decimal`): **Authoritative Pricing Field**. Holds the standard fee in INR (Rupees).
   - `currency` (`varchar`): Defaults to `'INR'`.
   - `label` (`varchar`): Pricing tier label (e.g. `'Standard'`).
   - `isActive` (`boolean`): Indicates whether this record is the currently active price for the service.
   - `validFrom` (`timestamptz`): Start timestamp of price validity.
   - `validTo` (`timestamptz`): End timestamp (set when price is retired/superseded).
   - `createdAt`, `updatedAt` (`timestamptz`): Audit timestamps.

3. **`public.billing_invoices`** (Immutable Financial Snapshot):
   - `id` (`uuid`): Invoice identifier.
   - `number` (`text`): Sequential invoice number (e.g., `VF-2026-0000123`).
   - `request_id` (`text`): References `public.service_request(id)`.
   - `customer_id` (`text`): References `public.customer(id)`.
   - `actor_id` (`text`): Admin who approved the request / issued the invoice.
   - `customer_snapshot` (`jsonb`): Frozen customer details at invoice generation time.
   - `items` (`jsonb`): Array of item snapshots: `[{"description": "...", "quantity": 1, "unit_minor": 149900}]`.
   - `subtotal_minor` (`bigint`): Integer paise subtotal.
   - `discount_minor` (`bigint`): Integer paise discount.
   - `tax_minor` (`bigint`): Integer paise tax.
   - `total_minor` (`bigint`): **Immutable Total Amount in integer minor units (paise)**.

4. **`public.portal_audit_events`** (Administrative Audit Log):
   - `id` (`uuid`): Audit event identifier.
   - `actor_id` (`text`): UUID of the authenticated actor.
   - `resource` (`text`): Entity or action tag (e.g., `'service'`, `'SERVICE_PRICE_UPDATED'`).
   - `entity_id` (`text`): The ID of the modified entity (e.g., `serviceId`).
   - `before_value` (`jsonb`): State snapshot prior to mutation.
   - `after_value` (`jsonb`): State snapshot after mutation, including `reason` and `basePrice`.
   - `created_at` (`timestamptz`): Server-generated timestamp.

### 2.2 Authoritative Pricing Field Determination

The authoritative pricing field is:
$$\mathbf{public.service\_pricing.basePrice}$$

- Represented in standard INR units with up to 2 decimal places (e.g. `1499.00`).
- Converted to integer minor units (paise) during invoice issuance via:
  `amount_minor := round((pricing."basePrice"::numeric) * 100)::bigint;`
- Floating-point calculations are strictly avoided in backend financial workflows.

---

## 3. Financial Invariant & Historical Invoice Immutability

### 3.1 Strict Snapshot Architecture

When an administrative fee is changed (e.g., from ₹1,499 to ₹1,799):
1. The active `service_pricing` record for the service has its `isActive` flag set to `false` and `validTo` set to `now()`.
2. A new `service_pricing` record is inserted with `basePrice = 1799`, `isActive = true`, `validFrom = now()`.
3. Existing rows in `billing_invoices` are **untouched**.
   - `billing_invoices.total_minor` preserves the historical snapshot (`149900`).
   - `billing_invoices.items` preserves the historical unit minor snapshot (`149900`).
   - Cashfree orders read `balance` directly from `invoice.total_minor` minus settled receipts.
   - Existing payment attempts (`billing_payment_attempts`) and receipts (`billing_receipts`) remain unchanged.

### 3.2 Proof of Immutability in Existing Procedures

In `portal_approve_request` (`backend/src/prisma/migrations/20260925120000_complete_client_application_workflow/migration.sql`):
```sql
SELECT * INTO pricing FROM public.service_pricing
  WHERE "serviceId"=item."serviceId" AND "isActive"=true
    AND ("validFrom" IS NULL OR "validFrom"<=now())
    AND ("validTo" IS NULL OR "validTo">=now())
  ORDER BY "createdAt" DESC LIMIT 1;

amount_minor := round((pricing."basePrice"::numeric) * 100)::bigint;

SELECT public.portal_issue_invoice(invoice_id, p_request_id, p_actor_id, jsonb_build_object(
  'items', jsonb_build_array(jsonb_build_object('description', coalesce(service_item.name,'Professional service'), 'quantity', 1, 'unit_minor', amount_minor)),
  'subtotal_minor', amount_minor, 'discount_minor', 0, 'tax_minor', 0, 'total_minor', amount_minor, 'tax_bps', 0, 'coupon_code', NULL
))::jsonb INTO invoice_json;
```
Once `portal_issue_invoice` writes to `billing_invoices`, the amount is permanently decoupled from `service_pricing`.

---

## 4. Cashfree Payment Gateway Invariant

- **Exclusive Gateway**: Cashfree remains the sole payment gateway. PayU is not present and will not be reintroduced.
- **Invariant**:
  $$\text{Invoice total\_minor} = \text{Cashfree order\_amount} \times 100 = \text{Verified payment amount} = \text{Receipt total\_minor}$$
- In `ai-agent/server/server/cashfree.js`, `order_amount` is calculated as `balance / 100`, where `balance` is strictly derived from `invoice.total_minor`. Updating service prices never mutates existing Cashfree orders.

---

## 5. Security & RBAC Enforcement

### 5.1 Zero-Trust Role Derivation
- Frontend role indicators (`localStorage.finfit_auth_session`, `?role=admin`, tab navigation, query params, request body hints) are untrusted.
- `requireClientAuth` in `ai-agent/server/server/auth.js` derives identity strictly from the verified Supabase Auth JWT (`Authorization: Bearer <token>` or HttpOnly cookie).
- The identity record is cross-referenced with `public.user`.

### 5.2 Role Protection Matrix
| Role | Access to `PATCH /api/admin/services/:id/price` | Expected Response |
| :--- | :--- | :--- |
| **Unauthenticated** | DENIED | `401 Unauthorized` |
| **CUSTOMER (Client)** | DENIED | `403 Forbidden` (`Administrator access required.`) |
| **AGENT (Kiosk)** | DENIED | `403 Forbidden` (`Administrator access required.`) |
| **EMPLOYEE** | DENIED | `403 Forbidden` (`Administrator access required.`) |
| **ADMIN (Impersonating)** | DENIED | `403 Forbidden` (`Administrator access required.`) |
| **ADMIN (Direct Session)** | **PERMITTED** | `200 OK` + Mutated Price & Audit Trail |

---

## 6. Frontend Tab Architecture & Concurrency

### 6.1 Admin Services Catalogue Renderer
- Located in `js/app.js`:
  - `renderAdminServices(seq)`: Fetches data via `FinfitAPI.fetchServices()`, stores in `this._allServicesCache`, and calls `renderAdminServicesGrid(seq)`.
  - Table headers: `Service Name | Fee | Description | Status`.
  - Table rows: Currently render fee as `<td class="op-amt">${s.price == null ? '—' : '₹' + Number(s.price).toLocaleString()}</td>`.

### 6.2 Tab Guard Integration
- Tab isolation is guarded by:
  - `this.isTabActive(tabId, seq)`: Checks `this.activeTab === tabId && this._tabRenderSeq === seq`.
  - `this.assertTabRenderAuthorized(tabId, seq)`: Emits diagnostics if an obsolete asynchronous render attempt occurs.
  - `this.commitTabRender(tabId, seq, renderAction)`: Commits DOM mutations only if the current sequence matches.
- Rapid tab switching between `admin-services`, `admin-invoices`, and `admin-requests` will never result in cross-tab DOM clobbering.

---

## 7. Required Implementations

1. **Backend Route**:
   - `PATCH /api/admin/services/:serviceId/price` (also aliased to `:id`) in `ai-agent/server/server/admin-operations.js`.
   - Validates:
     - Actor is authenticated `ADMIN` (and not impersonating).
     - `serviceId` is valid and service exists in `public.service`.
     - `price` is positive, finite, numeric INR, $>0$, $\le 10,000,000$, with at most 2 decimal places.
     - `reason` is a non-empty string explaining the fee change.
   - Deactivates previous active `service_pricing` row, inserts new `service_pricing` row.
   - Records audit event in `public.portal_audit_events` with `actor_id`, `resource: 'SERVICE_PRICE_UPDATED'`, `entity_id: serviceId`, before and after price snapshots, and reason.
   - Returns updated service object.

2. **Frontend Client & UI**:
   - `FinfitAPI.updateServiceFee({ serviceId, price, reason })` in `js/api.js`.
   - Update `renderAdminServicesGrid` in `js/app.js` to add an `[Edit Fee]` button adjacent to the displayed fee in the Fee column.
   - Implement `openEditFeeModal(serviceId, serviceName, currentPrice)` and `handleUpdateServiceFeeSubmit(event, serviceId)` in `js/app.js`.
   - Include confirmation prompt when the new price differs by $>100\%$ or $<50\%$ from the existing price.
   - Synchronize via `scripts/sync-assets.cjs` to `website/public/js/` and `dashboard/js/`.

3. **Automated Verification**:
   - Comprehensive unit and integration test suite (`tests/admin-service-pricing.test.cjs`).
   - Playwright E2E test suite (`tests/e2e/admin-service-pricing.spec.cjs`).
   - Regression verification running all existing 179 unit tests and E2E suites.
