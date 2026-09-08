# VFinFit — Financial Data Architecture Audit (FINANCIAL_DATA_AUDIT.md)

**Audit Date:** 2026-09-09  
**System:** VFinFit Financial & Tax Platform  
**Scope:** Complete cross-system audit of databases (Prisma / Supabase PostgreSQL), backend APIs, AI Agent tools, frontend stores, and invoice/receipt generation.

---

## 1. Existing Tables Containing Financial Fields

### 1.1. Supabase / Prisma Database Tables (`schema.prisma` & PostgreSQL)

1. **`payment`**
   - `id` (TEXT / UUID) — Primary Key
   - `serviceRequestId` (TEXT) — Foreign key to `service_request.id`
   - `customerId` (TEXT) — Foreign key to `customer.id`
   - `baseAmount` (DECIMAL(12,2)) — Pre-tax service fee
   - `taxAmount` (DECIMAL(12,2)) — Calculated GST / tax
   - `discountAmount` (DECIMAL(12,2)) — Applied promo or coupon discount
   - `totalAmount` (DECIMAL(12,2)) — Gross payable amount
   - `refundAmount` (DECIMAL(12,2), nullable) — Cumulative refund issued
   - `currency` (TEXT, default "INR")
   - `offerId` (TEXT, nullable) — Foreign key to `offer.id`
   - `method` (ENUM: CASH, CARD, UPI, NET_BANKING, WALLET, CHEQUE)
   - `status` (ENUM: PENDING, PROCESSING, COMPLETED, FAILED, REFUNDED, PARTIALLY_REFUNDED)
   - `taxBreakdown` (JSONB, nullable) — Snapshot: `[{taxId, name, rate, amount}]`
   - `gatewayPaymentId`, `gatewayOrderId`, `gatewayResponse` (JSONB)
   - `paidAt`, `failedAt`, `refundedAt` (TIMESTAMP)

2. **`service_pricing`**
   - `id` (TEXT / UUID)
   - `serviceId` (TEXT) — Foreign key to `service.id`
   - `basePrice` (DECIMAL(12,2)) — Catalog list price
   - `currency` (TEXT, default "INR")
   - `isActive` (BOOLEAN)
   - `validFrom`, `validTo` (TIMESTAMP)

3. **`tax` & `service_pricing_tax`**
   - `id` (TEXT / UUID)
   - `name` (TEXT) — e.g. "GST 18%"
   - `rate` (DECIMAL(5,2)) — e.g. 18.00
   - `isCompound` (BOOLEAN)

4. **`offer` & `service_pricing_offer`**
   - `id` (TEXT / UUID), `code` (TEXT)
   - `discountType` (ENUM: PERCENTAGE, FLAT)
   - `discountValue` (DECIMAL(10,2))
   - `minOrderAmount`, `maxDiscount` (DECIMAL(12,2))

5. **`commission_rule`**
   - `primaryType`, `primaryValue` (DECIMAL(10,2))
   - `secondaryType`, `secondaryValue` (DECIMAL(10,2))
   - `minPaymentAmount`, `maxPaymentAmount` (DECIMAL(12,2))

6. **`commission`**
   - `amount` (DECIMAL(12,2)), `currency` ("INR")
   - `status` (ENUM: PENDING, APPROVED, PAID, CANCELLED)

7. **`agent_wallet` & `wallet_transaction`**
   - `balance`, `totalEarned`, `totalWithdrawn` (DECIMAL(12,2))
   - `wallet_transaction.amount`, `wallet_transaction.balanceAfter` (DECIMAL(12,2))

8. **`withdrawal_request`**
   - `amount` (DECIMAL(12,2)), `status` (ENUM: PENDING, PROCESSING, COMPLETED, FAILED)

9. **`payment_dispute`**
   - `amount` (DECIMAL(12,2)), `status` (TEXT)

10. **`invoices` (Legacy / Retired Demo Table in Supabase)**
    - `id` (UUID)
    - `client_id` (UUID / TEXT) — Populated with old demo IDs (`c0000000-0000-0000-0000-000000000001` .. `012`)
    - `service` (TEXT), `amount` (NUMERIC), `paid` (NUMERIC), `status` (TEXT: "paid", "partial", "unpaid")
    - `invoice_date` (DATE), `created_at` (TIMESTAMP)

---

## 2. Existing Duplicate & Conflicting Fields

| Conceptual Quantity | Database Representation | Frontend Representation (`mockDB` / `app.js`) | Company OS Representation (`seedData.js`) | Legacy Supabase `invoices` |
| :--- | :--- | :--- | :--- | :--- |
| **Base Price / Fee** | `payment.baseAmount`, `service_pricing.basePrice` | `subtotal`, `amount`, `price` | `basePrice`, `subtotal` | `amount` |
| **Tax Amount** | `payment.taxAmount` | `taxAmount`, `totalAmount - subtotal` | `taxAmount` | N/A (implicit) |
| **Discount** | `payment.discountAmount` | `discountAmount` | `discountAmount` | N/A |
| **Gross Total** | `payment.totalAmount` | `totalAmount`, `amount` | `totalAmount` | `amount` |
| **Amount Paid** | Calculated via `payment WHERE status='COMPLETED'` | `localStorage`, `paidAmount`, `backendPaidAmt` | `paidAmount` | `paid` |
| **Amount Pending / Due** | Not stored (dynamically derived) | `dues`, `dueAmount`, `pendingAmount`, `lineDue` | `balanceAmount` | `amount - paid` |
| **Status** | `PaymentStatus` (PENDING, PROCESSING, COMPLETED, FAILED, REFUNDED, PARTIALLY_REFUNDED) | `PAID`, `UNPAID`, `OVERDUE` | `PAID`, `PENDING` | `paid`, `partial`, `unpaid` |

---

## 3. Every Location Where Financial Calculations Occur

1. **`backend/src/src/modules/payments/payment.service.ts`**:
   - `calculateAmounts(pricingId, offerId)`: Computes base, tax per tier, discount, and `Math.max(0, base + tax - discount)`.
   - `creditCommission(...)`: Multiplies `baseAmt * rule.primaryValue / 100` or flat value.
   - `refundPayment(...)`: Computes `remaining = payment.totalAmount - refundAmount`.
2. **`backend/src/src/modules/service-requests/service-request.service.ts`**:
   - `createServiceRequest`: Calls `calculateAmounts` and inserts an initial `payment` row with `status: PENDING`.
3. **`backend/src/src/modules/dashboard/dashboard.service.ts`**:
   - `adminDashboard`: Aggregates `payment._sum.totalAmount` where `status: "COMPLETED"`.
   - `customerDashboard`: Aggregates `payment._sum.totalAmount` for customer where `status: "COMPLETED"`.
4. **`ai-agent/server/server/db.js`**:
   - `liveCompanyOverview`: Sums **ALL** payments for `totalBilled` (regardless of status, including `FAILED` and `PENDING`), sums `COMPLETED` for `totalCollected`, and computes `pendingDues = totalBilled - totalCollected`.
   - `liveClientDetails`: Sums **ALL** payments for `billed`, `COMPLETED` for `paid`, and computes `dues = billed - paid`.
   - `liveRevenueReport`: Sums **ALL** payments for `totalBilled`, non-completed for `totalDue`.
5. **`js/api.js`**:
   - `fetchAdminDashboard`: Queries Supabase `payment` table, sums all payments for `totalBilled`, and falls back to hardcoded `totalRevenue: totalCollected || 284500` and `pendingCommissionPayout: 18200`.
   - `fetchInvoices`: Ad-hoc mapping: `subtotal = p.subtotal || p.amount || 1500`, `taxAmount = Math.round(1500 * 0.18)`, `totalAmount = 1770`.
   - `persistInvoiceAsPayment`: Inserts or updates payment rows with fallback constants (`1499`, `269.82`, `1768.82`).
   - `resolveMock`: Returns mock numbers (`128450`, `34500`, `1420500`).
6. **`js/app.js`**:
   - `showCustomerFinanceModal` (lines 1597–1720): Waterfall algorithm allocating `unallocatedPaid` across synthetic invoices; reads `localStorage.getItem("finfit_client_payments_" + customerId)`.
   - `renderAdminCEO`: Uses `dashboardData.totalRevenue || 284500`.
   - `resolveInvoiceBasis`: Queries latest non-completed payment and extracts `baseAmount ?? totalAmount`.
   - `invoiceUrl`: Generates link with hardcoded `&paid=0`.
7. **`invoice-generator.html`**:
   - `parseUrlParams`: Back-calculates `subtotal = totalAmt / 1.18`.
   - `renderPreview`: Computes CGST/SGST/IGST dynamically; completely ignores `paid`, discount, and balance due.
8. **`website/src/os/workspaces/ClientWorkspace.jsx`**:
   - Reads `INVOICES` array from `seedData.js`.

---

## 4. Current Source of Truth (and Its Failure Points)

There is **currently NO single source of truth**. Instead, there are 5 conflicting silos:
1. **Supabase `payment` table**: The intended relational truth, currently containing 4 pending payments and 0 completed payments.
2. **Hardcoded UI Fallbacks**: When DB values return 0 or empty, `app.js` and `api.js` fall back to `₹2,84,500` revenue, `142` clients, and `1768.82` / `1500.00` invoices.
3. **Browser `localStorage`**: Stores payments locally under `finfit_client_payments_<customerId>`, completely invisible to the backend and other users.
4. **`invoice-generator.html`**: Performs standalone back-calculations (`total / 1.18`) ignoring discounts and payments.
5. **Legacy `public.invoices` table**: Contains 15 disconnected rows from July 2026 for dummy clients `c0000000-0000-0000-0000-000000000001` through `012`.

---

## 5. Identified Inconsistencies & Critical Vulnerabilities

1. **Payment Attempt Double-Counting Bug**:
   In `ai-agent/server/server/db.js` and `api.js`, `totalBilled` is calculated by summing `totalAmount` across all payment rows. Because a failed payment attempt or regenerated payment creates a new payment row, failed attempts are counted as additional billings!
2. **Corrupted Tax & Base Ratios in Live Database**:
   Inspection of live Supabase records revealed:
   - Payment `305640e7-c13c-49ac-b26c-b9cc494bfac5`: `baseAmount: 2000, taxAmount: 360, totalAmount: 2000` (Math contradiction: 2000 + 360 ≠ 2000).
   - Payment `93b800eb-433c-46a1-874d-79c3842ac7d5`: `baseAmount: 1770, taxAmount: 318.6, totalAmount: 1770` (Gross was placed into baseAmount, and tax calculated on top).
   - Payment `fbb949f7-d984-4f40-b411-ae317b0e9472`: `baseAmount: 13088, taxAmount: 2355.84, totalAmount: 13088`.
3. **Orphan Completed Service Request**:
   Service Request `0cad823a-92ba-401a-ac2a-3dbf54a21cd0` is marked `COMPLETED` in Supabase, but has ZERO payment rows in `payment` table. (Must NOT be auto-invented as paid; must be flagged for admin audit).
4. **Client-Side Shadow Accounting**:
   When an admin records a payment in `showCustomerFinanceModal`, it writes to `localStorage` and optionally posts a partial row without `serviceRequestId` to Supabase. Other browsers or the client portal never see these payments.
5. **Invoice Generator Disconnect**:
   `invoice-generator.html` accepts `&amount=1768.82&paid=0` from URL params, back-calculates `subtotal = 1768.82 / 1.18 = 1499.00`, and displays `total = 1768.82`. It does not support discount deduction, partial payment display, or remaining balance.

---

## 6. Proposed Canonical Architecture (Enforcing Single Backend Engine)

The system enforces:
```text
           DATABASE (PostgreSQL / Supabase Ledger)
                             ↓
              BACKEND FINANCIAL SERVICE ONLY
         (ai-agent/server/server/financial_service.js)
                             ↓
                 CANONICAL API CONTRACTS
       (/api/financials/client/:id, /api/invoices/:id, etc.)
                             ↓
    ┌────────────────┬───────────────┬────────────────┬───────────────┐
    ↓                ↓               ↓                ↓               ↓
Admin Dashboard  Client Portal  Invoice Viewer  Company OS / Mobile FinBot AI
  (Formatting      (Formatting     (Snapshot        (Formatting      (Authoritative
     Only)            Only)          Only)             Only)          Query Only)
```

**Rule: ZERO Client Calculation Engines.** Frontend applications only format numbers (e.g. `formatCurrency(val)`), and NEVER calculate balances (`total - paid` in frontend is forbidden).

### 6.1. Deterministic Mathematical Formulas (Preserving Signed Balance)

For any specific invoice / service request:
```text
taxable_amount        = round2(base_fee - discount_amount)
tax_amount            = round2(taxable_amount * (tax_rate / 100))
final_invoice_amount  = round2(taxable_amount + tax_amount)

amount_paid           = sum(payments.totalAmount WHERE status == 'COMPLETED')
amount_refunded       = sum(payments.refundAmount WHERE status IN ('COMPLETED', 'PARTIALLY_REFUNDED', 'REFUNDED'))
net_paid              = round2(amount_paid - amount_refunded)

balance               = round2(final_invoice_amount - net_paid)
amount_due            = Math.max(0, balance)
credit_balance        = Math.max(0, -balance)
```

### 6.2. Deterministic Payment Status Engine

```text
if (final_invoice_amount == 0):
    status = "PAID"
else if (net_paid >= final_invoice_amount):
    status = (net_paid > final_invoice_amount) ? "OVERPAID" : "PAID"
else if (net_paid == 0 && amount_refunded > 0):
    status = "REFUNDED"
else if (net_paid > 0 && amount_refunded > 0):
    status = "PARTIALLY_REFUNDED"
else if (net_paid > 0 && net_paid < final_invoice_amount):
    status = "PARTIALLY_PAID"
else:
    status = "UNPAID"
```

### 6.3. Separate Invoice Scope vs Client Scope

- **Invoice Level (`invoice.balance`)**:
  - `invoice_id`
  - `amount_due`
  - `credit`
  - `status`
- **Client Level (`client.balance`)**:
  - `client_id`
  - `total_billed` (sum of all finalized invoice amounts for this client)
  - `total_paid` (sum of all completed payments for this client)
  - `total_refunded` (sum of all refunds for this client)
  - `total_amount_due` (sum of `amount_due` across all client invoices)
  - `total_credit` (sum of `credit` across all client invoices + unallocated advances)
  - `status` (client-wide financial status)

### 6.4. Explicit Payment Allocation & Append-Only Ledger

- Every payment transaction must specify `service_request_id` or `invoice_id`.
- Unallocated payments are tracked explicitly as `unallocated_advance`.
- Refunds and adjustments do NOT overwrite original payment amounts. They append a transaction record:
  - `action: "PAYMENT_REFUNDED"`, referencing `original_payment_id`, `amount`, `reason`, `authorized_by`.

### 6.5. Idempotency & Transaction Atomicity

- `POST /api/payments` enforces an `Idempotency-Key` header and unique database transaction constraints to prevent double-charging on retries or page refreshes.
- Payment insertion, allocation, invoice status update, agent commission credit, and audit log write are executed within an atomic database transaction.

---

## 7. Migration Strategy (Dry Run First)

1. **Dry-Run Audit & Reconciliation**:
   - `reconcile_production_data.js` runs in `--dry-run` mode first.
   - Audits all 4 live payments and flagged records (e.g. SR `0cad823a...` with missing payment).
   - Generates `FINANCIAL_RECONCILIATION_REPORT.md` with exact before, expected, difference, and proposed corrections.
   - Requires manual verification before executing live fixes.
2. **Build Central Financial Service (`ai-agent/server/server/financial_service.js`)**:
   - Implements all canonical calculations and REST endpoints.
3. **Migrate Frontend Consumers to IDs & Snapshots**:
   - `invoice-generator.html` accepts `?invoice_id=XYZ`, fetches immutable snapshot from `/api/invoices/XYZ`.
   - `js/app.js` and `js/api.js` remove `localStorage` caching and call `/api/financials/client/:id`.
4. **Purge Fake Fallbacks**:
   - Eliminate `|| 284500`, `|| 142`, `|| 18200`, `|| 1500`, `|| 1768.82`.
5. **Cross-Surface Consistency Test**:
   - Run `test_financial_consistency.js` across Database, Dashboard, Client Portal, Company OS, Invoice Generator, FinBot AI, and Mobile App.

---

## 8. Risky Legacy Fields & Actions

| Field / Location | Risk | Action |
| :--- | :--- | :--- |
| `localStorage["finfit_client_payments_*"]` | Desynchronizes browser state from database truth. | **Delete & Replace** with atomic backend payment endpoint |
| `dashboardData.totalRevenue \|\| 284500` | Displays fake revenue if real revenue is 0. | **Remove fallback**, display actual calculated revenue |
| `payment?select="totalAmount",status` in `db.js` | Sums failed/pending payments into totalBilled. | **Filter strictly** by active service requests & completed payments |
| URL parameters in `invoice-generator.html` | Allows client tampering and desync. | **Pass ID only** (`?invoice_id=XYZ`), fetch backend snapshot |
| Auto-inventing missing payment for completed SR | Violates accounting reality. | **Flag for review** in reconciliation report, do not fabricate |
| `public.invoices` (dummy IDs) | Confuses queries with orphaned records. | **Quarantine / Scope** |

---

## 9. Canonical Fields (Kept & Standardized)

- `currency` = `"INR"` (Explicit on all records)
- `client_id`, `service_request_id`, `invoice_id`, `payment_id`, `transaction_id`, `receipt_id`
- `base_fee` / `baseAmount` (NUMERIC(12,2)) — Pre-tax fee
- `discount_amount` / `discountAmount` (NUMERIC(12,2)) — Applied discount
- `taxable_amount` (NUMERIC(12,2)) — Base minus discount
- `tax_rate` (NUMERIC(5,2)) — Snapshotted rate (e.g. 18.00)
- `tax_amount` / `taxAmount` (NUMERIC(12,2)) — Applicable GST
- `final_invoice_amount` / `totalAmount` (NUMERIC(12,2)) — Gross payable
- `amount_paid` (NUMERIC(12,2)) — Total completed payments
- `amount_refunded` (NUMERIC(12,2)) — Total refunds issued
- `net_paid` (NUMERIC(12,2)) — Amount paid minus refunds
- `balance` (NUMERIC(12,2)) — Signed balance (positive = due, negative = credit)
- `amount_due` (NUMERIC(12,2)) — `max(0, balance)`
- `credit_balance` (NUMERIC(12,2)) — `max(0, -balance)`
- `payment_status` (ENUM: UNPAID, PARTIALLY_PAID, PAID, OVERPAID, PARTIALLY_REFUNDED, REFUNDED)
- `payment_method`, `paid_at`, `created_at`, `created_by`, `idempotency_key`

---

## 10. Fields & Mechanisms to be Deprecated

- `localStorage` payment cache (`finfit_client_payments_*`)
- Mirrored client calculation engines
- Client-side waterfall allocation math (`unallocatedPaid`)
- Unfiltered payment summation (`payments.reduce((s, p) => s + p.totalAmount)`)
- Hardcoded fallback values (`284500`, `142`, `18200`, `1768.82`, `1500.00`)
- URL parameter financial calculations in `invoice-generator.html`
- Standalone unlinked rows in `public.invoices`
- Synthetic placeholder invoices (`inv_default_01`, `inv_default_02`)
