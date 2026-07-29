# FinFit Frontend — Components & Functionality Specification

**Source of truth:** the FinFit backend (Fastify + Prisma + better-auth, 131 HTTP endpoints).
**Purpose:** define every page, tab, table, form, button, modal, and state the frontend MUST implement so that **100 % of backend capability is reachable through the UI**.

This document specifies **functionality**, not visual styling. Pair it with `DESIGN.md` for the look.

---

## 0. How to read this document

| Marker | Meaning |
|---|---|
| `▸ ENDPOINT` | The exact backend call a UI element must fire |
| **[ADMIN]** / **[AGENT]** / **[CUSTOMER]** | Which role sees the element. Anything not marked is visible to all authenticated roles. |
| **MUST** | Non-negotiable. Missing it leaves backend capability unreachable. |
| **SHOULD** | Strongly recommended for usability. |

---

## 1. Backend Contract — Global Rules

### 1.1 API base & envelope

```
BASE = /api/v1
```

Every response is wrapped:

```jsonc
// success
{ "success": true, "data": <payload> }

// failure
{ "success": false, "error": "Human readable message" }

// unhandled server error additionally carries
{ "success": false, "error": "Internal server error", "requestId": "..." }
```

**MUST:** a single API client layer unwraps `data` and throws on `success:false`, surfacing `error` verbatim in a toast. Backend error strings are already user-facing and specific — never replace them with generic copy.

### 1.2 Authentication

- Auth is **cookie-session based** (better-auth), `httpOnly`, `sameSite: lax`, `secure` in production.
- All requests **MUST** be sent with `credentials: "include"`.
- Auth routes are proxied at `/api/v1/auth/*` — the Next.js app proxies to the backend so cookies look same-origin.
- **No bearer tokens.** Do not build a token store.

**Auth capabilities exposed by the backend:**

| Capability | Notes |
|---|---|
| Email + password sign-up | `requireEmailVerification: true` — user cannot log in until email is verified |
| Email + password sign-in | |
| Email OTP (6 digit, 5 min expiry) | Sign-**in** only — `disableSignUp: true`, so OTP never creates an account |
| Phone OTP (6 digit, 5 min expiry) | Delivered WhatsApp → SMS → email fallback. Sets `phoneNumberVerified`. |
| Phone number field | Unique. Duplicate phone at sign-up returns *"This phone number is already registered"* |

**MUST-have auth screens:**

1. **Sign Up** — name, email, phone, password. Inline duplicate-phone and duplicate-email errors.
2. **Sign In** — email + password, with a "Sign in with OTP instead" toggle.
3. **Email OTP screen** — 6-digit input, resend timer (300 s), expiry countdown.
4. **Verify Email** — blocking interstitial after sign-up ("check your inbox"), with resend.
5. **Phone OTP / Verify Phone** — 6-digit input. **SHOULD** be prompted right after sign-up: phone verification triggers agent-attribution linking on the backend (`callbackOnVerification`), so an unverified phone silently costs an agent their commission.
6. **Forgot / Reset Password**.
7. **Sign Out**.

### 1.3 Roles

```
CUSTOMER (default)  |  AGENT  |  ADMIN
```

- Role lives on the user record (`user.role`) and is returned by `▸ GET /users/me`.
- **MUST:** the app shell reads role once after login and renders a **completely different navigation tree** per role (see §3).
- **MUST:** unauthorised route access redirects to that role's dashboard, never a blank 403 page.
- Backend returns `401 Unauthorized` (not logged in) and `403 Forbidden` (wrong role / not your record). Handle both: 401 → redirect to sign-in; 403 → inline "You don't have access to this" panel.

### 1.4 Pagination

Every list endpoint accepts:

```
?page=1&limit=20        // limit clamped 1..100, default 20
```

and returns:

```jsonc
{ "items": [...], "pagination": { "total": 0, "page": 1, "limit": 20, "totalPages": 0 } }
```

**MUST:** a single shared `<DataTable>` component that consumes this shape and renders: rows, page-size selector (10 / 20 / 50 / 100), prev/next, and "Showing X–Y of Z".

### 1.5 Search & filter params supported by the backend

| Endpoint | Supported query params |
|---|---|
| `GET /users` | `role`, `search`, `page`, `limit` |
| `GET /services` | `search`, `page`, `limit` |
| `GET /customers` | `search`, `page`, `limit` |
| `GET /leads` | `status`, `search`, `page`, `limit` |
| `GET /kiosks` | `city`, `search`, `page`, `limit` |
| `GET /document-types` | `search`, `page`, `limit` |
| `GET /service-requests` | `status`, `customerId`, `serviceId`, `page`, `limit` |
| `GET /payments` | `status`, `page`, `limit` |
| `GET /commissions` | `status`, `agentId`, `page`, `limit` |
| `GET /commissions/monthly-summary` | `month` (`YYYY-MM`), `agentId` |
| `GET /analytics/revenue` | `serviceId`, `kioskId`, `from`, `to` |
| `GET /customers/lookup` | `phone`, `email` |

**MUST:** every filter above is exposed as a real control in the UI. A supported filter with no control = wasted backend capability.

### 1.6 Enumerations (drive every dropdown, badge, and filter)

```
Role                  CUSTOMER | AGENT | ADMIN
ReferralSource        SELF | AGENT
LeadStatus            PENDING | CLAIMED | EXPIRED
FieldType             TEXT | TEXTAREA | NUMBER | DATE | PHONE | EMAIL |
                      SELECT | RADIO | CHECKBOX | PHOTO | FILE
DocumentStatus        PENDING | SUBMITTED | APPROVED | REJECTED
ServiceRequestStatus  PENDING | IN_REVIEW | DOCUMENTS_REQUIRED | PROCESSING |
                      COMPLETED | REJECTED | CANCELLED
CommissionType        PERCENTAGE | FLAT
CommissionStatus      PENDING | APPROVED | PAID | CANCELLED
CommissionRole        PRIMARY | SECONDARY
WithdrawalStatus      PENDING | PROCESSING | COMPLETED | FAILED
WalletTransactionType CREDIT_COMMISSION | DEBIT_WITHDRAWAL | DEBIT_REFUND_CLAWBACK |
                      CREDIT_WITHDRAWAL_REVERSAL | ADJUSTMENT
DiscountType          PERCENTAGE | FLAT
PaymentMethod         CASH | CARD | UPI | NET_BANKING | WALLET | CHEQUE
PaymentStatus         PENDING | PROCESSING | COMPLETED | FAILED |
                      REFUNDED | PARTIALLY_REFUNDED
```

**MUST:** one shared `<StatusBadge type="..." value="..." />` component that maps every enum value above to a colour + label. No ad-hoc badges.

### 1.7 Money & number formatting

- All amounts are **Decimal(12,2)**, currency defaults to `INR`. Render as `₹1,234.56` using `Intl.NumberFormat("en-IN")`.
- `completionRate` / `rejectionRate` from analytics are **fractions (0–1)** — the frontend multiplies by 100 itself.
- Commission/tax rates are percentages already (e.g. `18.00` = 18 %).

---

## 2. Global Shell Components (all roles)

| Component | Requirement |
|---|---|
| **App shell** | Sidebar rail + top header + content area |
| **Sidebar nav** | Role-specific items (§3). Active item highlighted. Collapse on mobile. |
| **Header: page title** | Mirrors current route |
| **Header: global search** | **SHOULD** — routes to the most relevant list page with `?search=` pre-filled |
| **Header: user chip** | Avatar, name, email, chevron → dropdown |
| **User dropdown menu** | *My Profile* → `/profile` · *Settings* · *Sign out* |
| **Header: notification bell** | **SHOULD** — badge count of items needing action (role-specific, see §3) |
| **Toast system** | Success / error / info. Errors show the backend `error` string verbatim. |
| **Confirm dialog** | Reused for every destructive action (delete, cancel, refund, reject) |
| **Global loading skeletons** | Per-card, never a full-page spinner |
| **Empty state component** | Icon + one-line explanation + primary CTA |
| **Error boundary** | Shows `requestId` when present, plus a Retry button |
| **File uploader** | Shared. Handles presign → PUT → confirm (see §9) |
| **File viewer** | Opens `GET /uploads/:key` (302 → signed CDN URL) in a new tab / lightbox for images & PDFs |

### 2.1 Profile page (all roles) — `/profile`

| Element | Action |
|---|---|
| Profile form: name, image URL, phone | ▸ `GET /users/me` to load · ▸ `PUT /users/me` to save |
| Email field | Read-only (auth-owned) |
| "Verify phone" button | Shown when `phoneNumberVerified === false` → triggers phone OTP flow |
| Email verified badge | From `emailVerified` |
| Change password | Via better-auth endpoint |
| Role badge | Read-only |

---

## 3. Navigation Trees

### 3.1 [ADMIN] — 9 top-level sections

```
Dashboard
Service Requests
Customers
Users
Kiosks & Agents
Catalogue        ├ Services
                 ├ Document Types
                 ├ Pricing
                 ├ Taxes
                 └ Offers
Payments         ├ All Payments
                 └ Refund Requests
Commissions      ├ Commissions
                 ├ Commission Rules
                 ├ Monthly Payouts
                 └ Agent Wallets
Analytics        ├ Revenue
                 ├ Service Funnel
                 └ Agent Leaderboard
```

### 3.2 [AGENT] — 6 top-level sections

```
Dashboard
My Kiosk
Clients          ├ My Clients
                 └ Register Client
Service Requests
Earnings         ├ Commissions
                 └ Wallet & Withdrawals
Leads (legacy)   ← show only if legacy lead data exists
```

### 3.3 [CUSTOMER] — 5 top-level sections

```
Dashboard
Services          (browse & apply)
My Requests
Payments
Documents         (all uploaded docs + deliverables)
```

---

## 4. [ADMIN] Pages

### 4.1 Admin Dashboard — `/admin`

▸ `GET /dashboard/admin`

**Stat cards (MUST — one per returned field):**

| Card | Field |
|---|---|
| Total Users | `totalUsers` |
| Total Customers | `totalCustomers` |
| Total Agents | `totalAgents` |
| Total Kiosks | `totalKiosks` |
| Total Revenue | `totalRevenue` |
| Pending Commission Payout | `pendingCommissionPayout` |

**Service request breakdown card** — `serviceRequests.{total, completed, pending, rejected}` as a 4-segment bar or donut. Each segment **MUST** be clickable → `/admin/service-requests?status=<STATUS>`.

**Secondary widgets (SHOULD):**
- Revenue chart — ▸ `GET /analytics/revenue` (last 12 months)
- Funnel snapshot — ▸ `GET /analytics/services`
- Top 5 agents — ▸ `GET /analytics/agents`
- Recent service requests table (5 rows) — ▸ `GET /service-requests?limit=5`

**Action buttons:** *New Service Request*, *Add Service*, *Add Offer*.

---

### 4.2 Service Requests — `/admin/service-requests`

▸ `GET /service-requests?status=&customerId=&serviceId=&page=&limit=`

**Filter bar (MUST):**
- Status dropdown — all 7 `ServiceRequestStatus` values + "All"
- Service dropdown — populated from ▸ `GET /services`
- Customer picker — searchable, from ▸ `GET /customers?search=`
- Clear filters button

**Table columns:** Request ID (short) · Customer name + email · Service · Status badge · Payment status badge · Amount · Submitted by (kiosk / self) · Created date · Actions.

**Row actions:** *View* → detail page.

---

### 4.3 Service Request Detail — `/admin/service-requests/[id]`

▸ `GET /service-requests/:id` (returns service, customer+user, documents with `documentType.fields` and `fieldValues`, payments, commissions)

**Tabs (MUST — all five):**

#### Tab 1 — Overview
- Customer card: name, email, phone, referral source, home kiosk
- Service card: name, description
- Status card with the **status transition control** (below)
- Notes editor — ▸ `PUT /service-requests/:id/notes` (Admin & Agent)
- Submitted-by kiosk card

**Status transition control (MUST enforce the backend state machine):**

```
PENDING            → IN_REVIEW, DOCUMENTS_REQUIRED, PROCESSING, COMPLETED, REJECTED, CANCELLED
IN_REVIEW          → DOCUMENTS_REQUIRED, PROCESSING, COMPLETED, REJECTED, CANCELLED
DOCUMENTS_REQUIRED → IN_REVIEW, PROCESSING, COMPLETED, REJECTED, CANCELLED
PROCESSING         → COMPLETED, REJECTED, CANCELLED
COMPLETED          → (terminal)
REJECTED           → (terminal)
CANCELLED          → (terminal)
```

▸ `PUT /service-requests/:id/status` — body `{ status, reason?, refundAmount? }`

**MUST** only offer legal target statuses in the dropdown. **MUST** pre-validate these backend guards client-side and explain *why* an option is blocked rather than letting the request 409:

| Target | Guard |
|---|---|
| `COMPLETED` | every `ServiceRequestDocument.status === "APPROVED"` **AND** a payment with `status === "COMPLETED"` exists **AND** ≥ 1 deliverable uploaded |
| `REJECTED` | `reason` is required (non-empty) |
| `CANCELLED` or `REJECTED` **when a COMPLETED payment exists** | `refundAmount` required, `> 0` and `≤ payment.totalAmount` |

**MUST:** a *Complete Request* button that shows a live checklist:
`☐ All documents approved  ☐ Payment completed  ☐ Deliverable uploaded` — disabled until all three are ticked, with tooltips naming the blocker.

**MUST:** a *Reject* modal with a required reason textarea, and a *Cancel* modal — both showing a refund-amount input (pre-filled with the payment total, max-capped) whenever a completed payment exists, plus a warning that refunds are **manual** (money is moved outside the system; this only records it, reverses commissions, and claws back the agent wallet).

#### Tab 2 — Documents
▸ `GET /service-requests/:id/documents`

- One expandable card per required document type
- Card header: document type name · status badge · submitted-at · reviewed-at · reviewer
- Card body: every `DocumentField` rendered read-only with its submitted value; `PHOTO`/`FILE` values render as a thumbnail/file chip that opens the viewer
- **Review buttons (MUST):** *Approve* / *Reject* → ▸ `PUT /service-request-documents/:id/review` body `{ status: "APPROVED" | "REJECTED", reviewNote? }`. Reject **SHOULD** require a `reviewNote`.
- Per-document status filter chips: All / Pending / Submitted / Approved / Rejected

#### Tab 3 — Payment
▸ payments array from the detail response, plus ▸ `GET /payments/:id`

- Amount breakdown: base · tax (itemised from `taxBreakdown` JSON: name, rate, amount) · discount · **total**
- Applied offer chip
- Method + status badges, `paidAt` / `failedAt` / `refundedAt`, gateway IDs
- **Buttons:**
  - *Confirm Offline Payment* — ▸ `POST /payments/:id/confirm` (cash/cheque). **[ADMIN][AGENT]**
  - *Verify with Gateway* — ▸ `POST /payments/:id/verify`
  - *Refund* — ▸ `POST /payments/:id/refund` body `{ amount?, note? }`. Enabled only when status is `COMPLETED` or `PARTIALLY_REFUNDED`. Modal takes partial amount + note.
- Disputes list, when present, with gateway dispute id / status / amount / resolution note

#### Tab 4 — Deliverables
▸ `GET /service-requests/:id/deliverables`

- Grid of uploaded output files: filename, label, size, mime, uploaded-by, date
- ***Upload Deliverable* button (MUST)** — opens uploader → ▸ `POST /service-requests/:id/deliverables` body `{ fileUrl, fileName, fileSize?, mimeType?, label? }`
- *Delete* per file — ▸ `DELETE /service-requests/:id/deliverables/:deliverableId`
- Empty state must say: *"Upload at least one deliverable before this request can be completed."*

#### Tab 5 — Timeline
▸ `GET /service-requests/:id/timeline`

Vertical timeline built from: request created → each document `submittedAt` / `reviewedAt` (+ `reviewNote`) → each deliverable `createdAt` → current status + notes.

**Commissions strip (MUST, on Overview):** the detail response includes `commissions[]` — show PRIMARY and SECONDARY rows with agent, amount, status.

---

### 4.4 Customers — `/admin/customers`

▸ `GET /customers?search=&page=&limit=`

- **Table:** name · email · phone · linked-account badge (`userId` null = **Pending stub**, else **Linked**) · referral source (`SELF` / `AGENT`) · home kiosk · created
- **Search box** on name/email/phone
- **Filter chips:** All / Linked / Pending stubs
- **Row → detail** `/admin/customers/[id]` — ▸ `GET /customers/:id`
- **Detail page tabs:** Profile · Service Requests (▸ `GET /customers/:id/service-requests`) · Payments · Commissions generated
- **Edit attribution (MUST, admin-only):** ▸ `PUT /customers/:id` body `{ referredByKioskId, referralSource }` — a modal with a kiosk picker. This is the only way to re-attribute a customer; it must not be hidden.

---

### 4.5 Users — `/admin/users`

▸ `GET /users?role=&search=&page=&limit=`

- **Filter:** role dropdown (CUSTOMER / AGENT / ADMIN / All) + search
- **Table:** name · email · phone · role badge · email-verified · phone-verified · created · actions
- **Row → detail** ▸ `GET /users/:id`
- ***Change Role* modal (MUST)** — ▸ `PUT /users/:id` body `{ role }`. This is how an agent is created; without it the whole AGENT tree is unreachable.
- ***Delete User*** — ▸ `DELETE /users/:id` with a confirm dialog warning that sessions, accounts, and the customer record cascade.

---

### 4.6 Kiosks & Agents — `/admin/kiosks`

▸ `GET /kiosks?city=&search=&page=&limit=`

- **Filters:** city dropdown + search
- **Table:** agent name · city · address · lat/lng · customers count · created · actions
- ***Create Kiosk*** — ▸ `POST /kiosks` body `{ agentId, longitude, latitude, city?, address? }`. Agent picker filtered to `role=AGENT` users without a kiosk.
- ***Edit Kiosk*** — ▸ `PUT /kiosks/:id`
- ***Delete Kiosk*** — ▸ `DELETE /kiosks/:id`
- **Detail page** ▸ `GET /kiosks/:id` with two tabs:
  - *Customers* — ▸ `GET /kiosks/:id/customers`
  - *Stats* — ▸ `GET /kiosks/:id/stats` → cards for `totalLeads`, `claimedLeads`, `pendingLeads`, `totalCustomers`, `totalServiceRequests`, `pendingEarnings`, `totalEarnings`
- **SHOULD:** map view plotting kiosks from lat/lng

---

### 4.7 Catalogue → Services — `/admin/services`

▸ `GET /services?search=&page=&limit=` (admins see inactive services too)

- **Table:** name · description · active toggle · required documents count · pricing tiers count · actions
- ***Create Service*** — ▸ `POST /services` body `{ name, description?, isActive? }`
- ***Edit*** — ▸ `PUT /services/:id` · ***Delete*** — ▸ `DELETE /services/:id`
- **Service detail** `/admin/services/[id]` — ▸ `GET /services/:id` with **three tabs**:

#### Tab: Required Documents
▸ `GET /services/:id/documents`
- Ordered list of attached document types with `mandatory` and `order`
- ***Attach Document Type*** — ▸ `POST /services/:id/documents` body `{ documentTypeId, mandatory?, order? }`
- ***Edit link*** — ▸ `PUT /services/:serviceId/documents/:docTypeId` (toggle mandatory / change order)
- ***Detach*** — ▸ `DELETE /services/:serviceId/documents/:docTypeId`
- Drag-to-reorder **SHOULD** write `order` through the edit endpoint

#### Tab: Pricing
▸ `GET /services/:id/pricing`
- Cards per tier: label, base price, currency, active, validFrom/validTo
- ***Add Pricing Tier*** — ▸ `POST /services/:id/pricing` body `{ basePrice, currency?, label?, isActive?, validFrom?, validTo? }`
- ***Edit*** — ▸ `PUT /service-pricing/:id` · ***Delete*** — ▸ `DELETE /service-pricing/:id`
- Per tier, two sub-sections:
  - **Taxes** — ▸ `GET /service-pricing/:id/taxes` · attach ▸ `POST /service-pricing/:id/taxes` · detach ▸ `DELETE /service-pricing/:pricingId/taxes/:taxId`
  - **Offers** — ▸ `GET /service-pricing/:id/offers` · attach ▸ `POST /service-pricing/:id/offers` · detach ▸ `DELETE /service-pricing/:pricingId/offers/:offerId`
- **Live price preview (MUST):** a mini calculator using ▸ `POST /payments/calculate` body `{ pricingId, offerId? }` so the admin sees base → tax → discount → total exactly as the customer will.

#### Tab: Commission Rules
▸ `GET /commission-rules` filtered to this service
- ***Add Rule*** — ▸ `POST /commission-rules` body `{ serviceId, primaryType, primaryValue, secondaryType?, secondaryValue?, minPaymentAmount?, maxPaymentAmount?, isActive? }`
- ***Edit*** — ▸ `PUT /commission-rules/:id` · ***Delete*** — ▸ `DELETE /commission-rules/:id`
- **MUST** explain the two tiers inline: **PRIMARY** = customer's home kiosk; **SECONDARY** = the submitting kiosk when different (leave `secondaryValue` empty for none).

---

### 4.8 Catalogue → Document Types — `/admin/document-types`

▸ `GET /document-types?search=&page=&limit=`

- **Table:** name · description · field count · used-by services count · actions
- ***Create*** — ▸ `POST /document-types` body `{ name, description? }`
- ***Edit*** — ▸ `PUT /document-types/:id` · ***Delete*** — ▸ `DELETE /document-types/:id`

#### Document Type Detail — the **Form Builder** (`/admin/document-types/[id]`)

▸ `GET /document-types/:id/fields` (ordered by `order`)

This is the highest-value admin screen — it defines what customers are asked to submit.

**Field list:** drag-handle · label · `name` key · type badge · required flag · edit · delete.

***Add Field* / *Edit Field* modal (MUST expose every DocumentField column):**

| Input | Field | Notes |
|---|---|---|
| Label | `label` | Display text |
| Key | `name` | Internal, snake_case, unique per document |
| Type | `fieldType` | All 11 `FieldType` values |
| Required | `required` | Toggle |
| Order | `order` | Number (or implied by drag) |
| Placeholder | `placeholder` | |
| Help text | `helpText` | |
| Options builder | `options` | **Only for `SELECT` / `RADIO`** — repeatable `{value, label}` rows |
| Min length | `minLength` | Text types |
| Max length | `maxLength` | Text types |
| Regex pattern | `pattern` | Text types, with a live test box **SHOULD** |
| Max file size (MB) | `maxFileSizeMb` | **Only for `PHOTO` / `FILE`** |
| Allowed MIME types | `allowedMimeTypes` | Multi-select: `image/jpeg`, `image/png`, `image/webp`, `application/pdf` |

▸ create `POST /document-types/:id/fields` · ▸ update `PUT /document-fields/:id` · ▸ delete `DELETE /document-fields/:id` · ▸ read one `GET /document-fields/:id`

***Reorder*** — drag-and-drop persists via ▸ `PUT /document-types/:id/fields/reorder`.

**MUST:** a **live preview pane** rendering the customer-facing form exactly as the dynamic renderer (§8) will draw it.

---

### 4.9 Catalogue → Taxes — `/admin/taxes`

▸ `GET /taxes`

- **Table:** name · description · rate % · compound flag · active · actions
- ***Create*** — ▸ `POST /taxes` body `{ name, description?, rate, isCompound?, isActive? }`
- ***Edit*** — ▸ `PUT /taxes/:id` · ***Delete*** — ▸ `DELETE /taxes/:id` · read one ▸ `GET /taxes/:id`

### 4.10 Catalogue → Offers — `/admin/offers`

▸ `GET /offers`

- **Table:** name · promo code (or "Auto-applied" when null) · discount type + value · min order · max discount · uses (`usedCount / maxUses`) · valid window · active · actions
- ***Create*** — ▸ `POST /offers` body `{ name, description?, code?, discountType, discountValue, minOrderAmount?, maxDiscount?, maxUses?, validFrom, validTo, isActive? }`
- ***Edit*** — ▸ `PUT /offers/:id` · ***Delete*** — ▸ `DELETE /offers/:id` · read one ▸ `GET /offers/:id`
- **MUST:** a usage progress bar and an "Expired" / "Limit reached" badge computed from `validTo` and `usedCount ≥ maxUses`.

---

### 4.11 Payments — `/admin/payments`

▸ `GET /payments?status=&page=&limit=`

- **Filter:** status dropdown (all 6 `PaymentStatus`) + date range **SHOULD**
- **Table:** payment id · customer · service request link · method · status badge · base · tax · discount · **total** · paid-at · actions
- **Row → detail** ▸ `GET /payments/:id` — full breakdown, tax breakdown table, gateway ids, raw gateway response (collapsed), disputes
- **Buttons:** *Confirm* (▸ `POST /payments/:id/confirm`) · *Verify* (▸ `POST /payments/:id/verify`) · *Refund* (▸ `POST /payments/:id/refund`)
- **Summary strip:** totals for the current filter (collected / refunded / pending)

### 4.12 Payments → Refund Requests — `/admin/refunds`

▸ `GET /refund-requests`

Dedicated queue of payments needing refund action. Table: payment · customer · amount · reason/note · requested-at · *Process Refund* button → the refund modal.

---

### 4.13 Commissions — `/admin/commissions`

▸ `GET /commissions?status=&agentId=&page=&limit=`

- **Filters:** status (PENDING / APPROVED / PAID / CANCELLED), agent picker
- **Table:** agent · customer · service request · role badge (**PRIMARY** / **SECONDARY**) · rule applied · amount · status · created · actions
- **Row → detail** ▸ `GET /commissions/:id`
- **Buttons:** *Mark Paid* → ▸ `PUT /commissions/:id/pay` · *Cancel* → ▸ `PUT /commissions/:id/cancel` (confirm dialog: this claws back the agent's wallet)
- ***Bulk Pay* (MUST):** multi-select checkboxes + a bulk action bar → ▸ `POST /commissions/bulk-pay` body `{ commissionIds: [...] }`

### 4.14 Commissions → Monthly Payouts — `/admin/commissions/monthly`

▸ `GET /commissions/monthly-summary?month=YYYY-MM&agentId=`

- **Month picker** + optional agent filter
- **Table grouped by agent × month:** agent · month · total amount · pending amount · approved amount · paid amount · request count
- ***Pay Month* per row (MUST)** — ▸ `POST /commissions/bulk-pay-monthly` body `{ agentId, month }`, pays all `APPROVED` commissions for that agent+month. Confirm dialog shows the exact amount.
- Expandable row → the individual commission rows behind the total

### 4.15 Commissions → Agent Wallets — `/admin/wallets`

▸ `GET /admin/wallets`

- **Table:** agent · balance · total earned · total withdrawn · fund account registered (UPI VPA / bank masked) · actions
- **Row → withdrawals** ▸ `GET /admin/wallets/:agentId/withdrawals` — table of amount · status badge · gateway transfer id · failure reason · processed-at
- **MUST** mask `payuAccountNumber` (show last 4 only); never render it in full.

---

### 4.16 Analytics — `/admin/analytics`

Three tabs, each a distinct endpoint:

#### Tab: Revenue — ▸ `GET /analytics/revenue?serviceId=&kioskId=&from=&to=`
- **Filters (MUST all four):** service dropdown, kiosk dropdown, from date, to date
- **Stat cards:** `total`, `totalTax`, `totalDiscount`, `transactionCount`
- **Breakdown table/chart:** `breakdown[]` → service name · amount · count. Bar chart + table toggle.

#### Tab: Service Funnel — ▸ `GET /analytics/services`
- Funnel chart across `PENDING → IN_REVIEW → PROCESSING → COMPLETED`, with `REJECTED` and `CANCELLED` shown as drop-off
- Cards: `total`, **completion rate** (`completionRate × 100`), **rejection rate** (`rejectionRate × 100`)

#### Tab: Agent Leaderboard — ▸ `GET /analytics/agents`
- Ranked table (already sorted by `totalEarned`): rank · agent name · email · kiosk · leads · customers · requests · total earned · pending earnings
- Row → agent's kiosk detail page

---

## 5. [AGENT] Pages

### 5.1 Agent Dashboard — `/agent`

▸ `GET /dashboard/agent`

**MUST handle the `{ noKiosk: true }` response:** render a full-page onboarding card — *"Set up your kiosk to start registering clients"* — with a **Create My Kiosk** form → ▸ `POST /kiosks/me` body `{ longitude, latitude, city?, address? }`, including a "Use my current location" button (browser geolocation).

**Once a kiosk exists, stat cards (one per returned field):**

| Card | Field |
|---|---|
| Total Clients | `totalClients` |
| Linked Clients | `linkedClients` |
| Pending Clients | `pendingClients` |
| Service Requests | `totalServiceRequests` |
| Pending Earnings | `pendingEarnings` |
| Total Earnings | `totalEarnings` |

**Quick actions:** *Register New Client* · *New Service Request* · *Withdraw Earnings*.
**Recent activity:** last 5 service requests + last 5 commissions.

### 5.2 My Kiosk — `/agent/kiosk`

▸ `GET /kiosks/me`

- Kiosk detail card: city, address, coordinates, created
- ***Edit Kiosk*** — ▸ `PUT /kiosks/:id` (agent may edit their own)
- **Stats** — ▸ `GET /kiosks/:id/stats` (same 7 cards as §4.6)
- **My customers** — ▸ `GET /kiosks/:id/customers`

### 5.3 My Clients — `/agent/clients`

▸ `GET /customers?search=&page=&limit=` (backend auto-scopes to the agent's kiosk)

- **Table:** name · email · phone · status badge (**Pending** when `userId` null, **Linked** otherwise) · created · actions
- **Search** + Linked/Pending filter chips
- **Row → client detail** — ▸ `GET /customers/:id`, plus their requests ▸ `GET /customers/:id/service-requests`
- **Primary CTA:** *Register New Client*

### 5.4 Register Client — `/agent/clients/new`

▸ `POST /customers/register` body `{ name, email?, phone? }`

**Validation the UI MUST mirror:**
- At least one of email or phone is required
- Phone must be **exactly 10 digits**, no prefix (backend normalises to `+91…`)
- `409` response → show *"A client with this email or phone is already registered in the system"* and offer the lookup flow below

**Secondary flow — link an existing registered user:** ▸ `POST /customers` body `{ userId }`.

**Cross-kiosk lookup (MUST):** ▸ `GET /customers/lookup?phone=&email=` — a search panel that tells the agent whether the person already exists under another kiosk before they create a duplicate.

### 5.5 Agent Service Requests — `/agent/service-requests`

▸ `GET /service-requests` (auto-scoped to `submittedByKioskId`)

Same table as §4.2 minus admin-only columns.

**Create Service Request wizard (MUST — this is the agent's core action):**

▸ `POST /service-requests` body:
```jsonc
{
  "customerId": "…",          // OR
  "walkIn": { "name": "…", "email": "…", "phone": "…" },
  "serviceId": "…",
  "pricingId": "…",           // optional — backend auto-picks the active tier
  "offerId": "…"              // optional
}
```

**Wizard steps:**
1. **Choose client** — existing client picker **or** the *Walk-in / New client* toggle (name, email, phone). At least one of email/phone required; phone exactly 10 digits.
2. **Choose service** — ▸ `GET /services` (active only for non-admins).
3. **Choose pricing tier** — ▸ `GET /services/:id/pricing`.
4. **Apply promo code** — ▸ `POST /offers/validate` body `{ code, amount }` → shows `calculatedDiscount` and `finalAmount`, or the specific error (*not found* / *not active* / *not yet valid* / *expired* / *usage limit reached* / *minimum order amount*).
5. **Review** — live totals via ▸ `POST /payments/calculate`.
6. **Submit** → the backend auto-creates document shells for every required document **and** a `PENDING` payment.
7. **Post-create** → land on the request detail with the document checklist open.

**Agent's request detail page** mirrors §4.3 with these differences:
- No status-change control (admin only)
- **Can** edit notes — ▸ `PUT /service-requests/:id/notes`
- **Can** fill and submit documents on the client's behalf (§8)
- **Can** cancel while `PENDING` — ▸ `PUT /service-requests/:id/cancel`
- **Can** confirm an offline payment — ▸ `POST /payments/:id/confirm`
- **Can** view deliverables (read-only)

### 5.6 Earnings → Commissions — `/agent/commissions`

▸ `GET /commissions` (auto-scoped to the agent)

- **Filter:** status
- **Table:** service request · customer · role badge (PRIMARY / SECONDARY) · amount · status · earned date
- **Summary cards:** pending · approved · paid (lifetime)
- Read-only — agents cannot pay or cancel their own commissions

### 5.7 Earnings → Wallet — `/agent/wallet`

▸ `GET /agent/wallet`

- **Balance cards:** available balance · total earned · total withdrawn
- **Fund account card:** shows the registered UPI VPA or masked bank account
  - ***Add / Update Fund Account*** — ▸ `POST /agent/wallet/fund-account`
    - **UPI mode:** `{ name, vpa }`
    - **Bank mode:** `{ name, accountNumber, ifsc }`
    - Validation: `name` always required; then **either** `vpa` **or** (`accountNumber` **and** `ifsc`)
- ***Withdraw* button (MUST)** — ▸ `POST /agent/wallet/withdraw` body `{ amount }`
  - Client-side guards mirroring the backend: amount `> 0`; a fund account must exist (else the error *"Register a fund account first"*); amount `≤ balance` (else *"Insufficient wallet balance"*)
  - Disabled with an explanatory tooltip when no wallet exists yet (*"No commissions earned yet"*)
- **Withdrawal history** — ▸ `GET /agent/wallet/withdrawals` — amount · status badge (PENDING / PROCESSING / COMPLETED / FAILED) · transfer id · failure reason · processed-at
- **SHOULD:** a wallet ledger view (`WalletTransaction`) showing credits, debits, clawbacks, and reversals with running `balanceAfter`

### 5.8 Leads (legacy) — `/agent/leads`

The Lead module is **deprecated** in the backend (superseded by `POST /customers/register`). Ship a minimal read/manage screen only while legacy rows exist:

▸ `GET /leads?status=&search=` · ▸ `GET /leads/:id` · ▸ `PUT /leads/:id` · ▸ `DELETE /leads/:id` · ▸ `POST /leads` (hide behind a "legacy" flag)

Table: name · email · phone · status (PENDING / CLAIMED / EXPIRED) · expires · claimed-at. Show a deprecation banner pointing to *Register Client*.

---

## 6. [CUSTOMER] Pages

### 6.1 Customer Dashboard — `/dashboard`

▸ `GET /dashboard/customer`

- **Cards:** total requests · pending · completed · rejected · total payments · total amount paid
- **Active requests list** with per-request progress (documents approved / total)
- **Action-required banner (MUST):** when any request is `DOCUMENTS_REQUIRED` or any document is `REJECTED` → *"N documents need your attention"* → deep link
- **CTA:** *Browse Services*

### 6.2 Browse Services — `/services`

▸ `GET /services` (non-admins receive active services only)

- Search + card grid: name, description, starting price
- **Detail** ▸ `GET /services/:id` with:
  - Pricing tiers — ▸ `GET /services/:id/pricing`, each with a computed total via ▸ `POST /payments/calculate`
  - Required documents checklist — ▸ `GET /services/:id/documents` ("you'll need: PAN card, Aadhaar…")
  - Available offers — ▸ `GET /service-pricing/:id/offers`
- ***Apply Now*** → the customer version of the request wizard (§5.5) with the client step removed (self-resolved from session)

### 6.3 My Requests — `/requests`

▸ `GET /service-requests` (auto-scoped to the customer)

- Status filter chips + cards/table: service · status badge · progress · amount · created
- **Detail** ▸ `GET /service-requests/:id` — tabs:
  - **Overview** — status, service, admin notes (read-only), rejection reason when rejected
  - **Documents** — the fill-and-submit flow (§8)
  - **Payment** — breakdown + *Pay Now*
  - **Deliverables** — ▸ `GET /service-requests/:id/deliverables`, download only
  - **Timeline** — ▸ `GET /service-requests/:id/timeline`
- ***Cancel Request*** — ▸ `PUT /service-requests/:id/cancel`, visible **only** while status is `PENDING` (backend rejects otherwise)

### 6.4 Payments — `/payments`

▸ `GET /payments` (auto-scoped)

- Table: service request · amount · method · status · date · receipt
- **Detail** ▸ `GET /payments/:id` with the full tax breakdown
- ***Pay Now*** → the PayU flow (§7)
- ***Download Receipt*** **SHOULD** — client-side PDF from the payment breakdown

### 6.5 Documents — `/documents`

Aggregated view across all the customer's requests: every submitted document + every received deliverable, filterable by status. Uses the per-request endpoints; no extra backend needed.

---

## 7. Payment Flow (PayU) — Cross-role

The backend exposes a full online + offline payment path. **All of it MUST be reachable.**

### 7.1 Online (PayU) sequence

```
1. Calculate      ▸ POST /payments/calculate      { pricingId, offerId? }
                    → { baseAmount, taxAmount, discountAmount, totalAmount, currency, taxBreakdown }

2. Create/resolve ▸ POST /payments                { serviceRequestId, method, offerId? }
   (alias)        ▸ POST /payments/initialize     — same contract, kept for compatibility

3. Initiate       ▸ POST /payments/payu/initiate  { paymentId }
                    → PayU form params (key, txnid, amount, productinfo, firstname,
                      email, hash, surl, furl …)

4. Frontend MUST auto-POST those params to PayU's endpoint (hidden form, target popup or redirect)

5. PayU redirects the browser to the backend callback, which then redirects to
   the frontend page  /payu-callback

6. On /payu-callback  ▸ POST /payments/payu/verify  { txnid }
                        → final authoritative status
```

**MUST-build components:**

| Component | Requirement |
|---|---|
| `<PaymentSummary>` | base → tax lines → discount → total, from `calculate` |
| `<PromoCodeInput>` | ▸ `POST /offers/validate`, applies/removes, shows the specific error |
| `<PayUForm>` | Hidden auto-submitting form built from the `initiate` response |
| `/payu-callback` page | Polls ▸ `POST /payments/payu/verify`; three outcomes: **Success** (→ request detail), **Failed** (→ retry), **Pending** (→ "we're confirming, refresh shortly") |
| `<PaymentStatusPoller>` | While `PENDING` / `PROCESSING`, re-check ▸ `GET /payments/:id` every ~5 s for up to ~2 min |
| Never trust the redirect | Status shown to the user comes only from the verify/get response, never from PayU's query string |

### 7.2 Offline payment **[AGENT][ADMIN]**

▸ `POST /payments/:id/confirm` — used for `CASH` / `CHEQUE` at a kiosk. Modal: method picker + optional reference note + confirm. **MUST** warn that this marks money as received and triggers commission crediting.

### 7.3 Refunds **[ADMIN]**

▸ `POST /payments/:id/refund` body `{ amount?, note? }` — allowed only from `COMPLETED` or `PARTIALLY_REFUNDED`. **MUST** state clearly in the modal that refunds are **manual**: recording it reverses the related commissions and claws back the agent's wallet, but the money itself is moved outside the system.

### 7.4 Webhooks (no UI, but consequences)

`POST /payments/payu/callback`, `POST /payments/webhook`, `POST /payments/payu/payout-webhook` are server-to-server. The UI **MUST** therefore treat payment and withdrawal status as **eventually consistent** — always offer a manual *Refresh status* button rather than assuming the client's last known value.

---

## 8. Dynamic Document Form Renderer — the single most important component

Document requirements are fully data-driven: a service points at document types, each document type owns an ordered list of `DocumentField`s. The frontend **MUST** render these generically. Hard-coding any specific document (PAN, Aadhaar…) is a spec violation.

### 8.1 Field type → input mapping (all 11 MUST be implemented)

| `fieldType` | Input | Validation applied from the field definition |
|---|---|---|
| `TEXT` | single-line text | `minLength`, `maxLength`, `pattern` |
| `TEXTAREA` | multi-line | `minLength`, `maxLength` |
| `NUMBER` | numeric input | `minLength`/`maxLength` as digit bounds |
| `DATE` | date picker | ISO output |
| `PHONE` | tel input, 10-digit mask | 10 digits |
| `EMAIL` | email input | email format |
| `SELECT` | dropdown | choices from `options[] {value,label}` |
| `RADIO` | radio group | choices from `options[]` |
| `CHECKBOX` | checkbox / checkbox group | boolean or multi from `options[]` |
| `PHOTO` | image uploader + preview + camera capture on mobile | `maxFileSizeMb`, `allowedMimeTypes` |
| `FILE` | file uploader + file chip | `maxFileSizeMb`, `allowedMimeTypes` |

Every field also renders `label`, `placeholder`, `helpText`, and a required asterisk from `required`. Fields render in `order`.

### 8.2 Submission

Values are saved as a **bulk upsert**:

▸ `POST /service-request-documents/:id/field-values`
```jsonc
{ "fieldValues": [
    { "fieldId": "...", "textValue": "ABCDE1234F" },
    { "fieldId": "...", "fileUrl": "...", "fileName": "pan.jpg", "fileSize": 184320, "mimeType": "image/jpeg" }
]}
```

- ▸ `GET /service-request-documents/:id/field-values` — load existing values (draft resume)
- ▸ `PUT /document-field-values/:id` — patch a single value
- ▸ `PUT /service-request-documents/:id/submit` — final submit, moves the document to `SUBMITTED`

**MUST:** *Save draft* (field-values only) and *Submit for review* (then `submit`) as two distinct buttons.

### 8.3 Document status behaviour

| Status | UI behaviour |
|---|---|
| `PENDING` | Editable. CTA: *Submit for review*. |
| `SUBMITTED` | Read-only, "Awaiting review" badge. |
| `APPROVED` | Read-only, green. Collapsed by default. |
| `REJECTED` | **Editable again.** Show `reviewNote` prominently in a red banner. CTA: *Fix & resubmit*. |

**MUST:** when the parent request is `CANCELLED`, the whole form is locked with the backend's message: *"This service request has been cancelled — documents can no longer be submitted or updated."*

**MUST:** a per-request progress indicator — `approvedCount / totalDocuments` — shown on the request card, detail header, and dashboard.

---

## 9. File Upload Subsystem

Two upload paths exist; implement **both**.

### 9.1 Presigned direct-to-S3 (preferred for large files)

```
1. ▸ POST /uploads/presign  { contentType, filename }
     → { key, uploadUrl, url }
2. PUT the raw file bytes to `uploadUrl` (no auth headers)
3. Store the returned `url` (i.e. /api/v1/uploads/<key>) in the field value / deliverable
```

### 9.2 Proxy upload (simpler, server-validated)

```
▸ POST /uploads   multipart/form-data
    file: <binary>
    documentFieldId: <optional — makes the server enforce that field's
                      maxFileSizeMb and allowedMimeTypes>
```

**MUST** send `documentFieldId` whenever uploading against a document field, so server-side validation matches the field's own rules.

### 9.3 Read & delete

- ▸ `GET /uploads/:key` — **302 redirect to a signed CDN URL.** Never render the key directly; always link through this endpoint so ownership is enforced.
- ▸ `DELETE /uploads/:key` — owner or admin only.

### 9.4 Uploader component requirements

- Drag & drop + click to browse + **mobile camera capture** for `PHOTO` fields
- Client-side pre-check of size and MIME against the field's rules (default: 15 MB, `image/jpeg`, `image/png`, `image/webp`, `application/pdf`)
- Progress bar, cancel, retry
- Image preview thumbnails; PDF file chips with page-count-free fallback
- Replace / remove actions
- Explicit error surfacing for the backend message *"File exceeds maximum allowed size of NMB"*

---

## 10. Notifications & Action Queues

Backend state implies work queues. **MUST** surface them per role:

| Role | Queue | Source |
|---|---|---|
| **ADMIN** | Documents awaiting review | requests with any `SUBMITTED` document |
| **ADMIN** | Requests ready to complete | all docs `APPROVED` + payment `COMPLETED` + ≥1 deliverable |
| **ADMIN** | Payments pending verification | `GET /payments?status=PENDING` |
| **ADMIN** | Refund requests | `GET /refund-requests` |
| **ADMIN** | Commissions awaiting payout | `GET /commissions?status=APPROVED` |
| **ADMIN** | Open payment disputes | disputes on payment detail |
| **AGENT** | Clients with unlinked accounts | customers with `userId === null` |
| **AGENT** | Requests with rejected documents | scoped request list |
| **AGENT** | Withdrawable balance available | wallet balance > 0 |
| **CUSTOMER** | Documents required / rejected | own requests |
| **CUSTOMER** | Payment due | own `PENDING` payments |
| **CUSTOMER** | Deliverables ready | completed requests with deliverables |

The header bell badge = the sum of the current role's queues. Clicking an item deep-links straight to the actionable screen.

---

## 11. Complete Endpoint → UI Coverage Matrix

Every one of the 131 endpoints and where it must be consumed. **Nothing may be left unmapped.**

### Users & Auth
| Endpoint | UI location |
|---|---|
| `GET /users/me` | Session bootstrap, profile page |
| `PUT /users/me` | Profile page save |
| `GET /users` | Admin → Users list |
| `GET /users/:id` | Admin → User detail |
| `PUT /users/:id` | Admin → Change role modal |
| `DELETE /users/:id` | Admin → Delete user |
| `/auth/*` | Sign-up, sign-in, OTP, verify, reset, sign-out |

### Kiosks
| Endpoint | UI location |
|---|---|
| `POST /kiosks` | Admin → Create kiosk |
| `GET /kiosks` | Admin → Kiosks list |
| `POST /kiosks/me` | Agent → Kiosk onboarding card |
| `GET /kiosks/me` | Agent → My Kiosk |
| `GET /kiosks/:id` | Admin → Kiosk detail |
| `PUT /kiosks/:id` | Admin + Agent → Edit kiosk |
| `DELETE /kiosks/:id` | Admin → Delete kiosk |
| `GET /kiosks/:id/customers` | Kiosk detail → Customers tab |
| `GET /kiosks/:id/stats` | Kiosk detail → Stats tab |

### Leads (legacy)
| Endpoint | UI location |
|---|---|
| `POST /leads` | Agent → Leads (legacy, flagged) |
| `GET /leads` | Agent + Admin → Leads list |
| `GET /leads/:id` | Lead detail |
| `PUT /leads/:id` | Edit lead |
| `DELETE /leads/:id` | Delete lead |
| `POST /leads/match` | Internal — fired post-signup; no direct UI |

### Customers
| Endpoint | UI location |
|---|---|
| `POST /customers/register` | Agent → Register Client |
| `POST /customers` | Agent → Link existing user |
| `GET /customers` | Admin + Agent → Clients list |
| `GET /customers/me` | Customer → profile context |
| `GET /customers/lookup` | Agent → Cross-kiosk lookup panel |
| `GET /customers/:id` | Customer detail page |
| `PUT /customers/:id` | Admin → Edit attribution modal |
| `GET /customers/:id/service-requests` | Customer detail → Requests tab |

### Services
| Endpoint | UI location |
|---|---|
| `POST /services` | Admin → Create service |
| `GET /services` | Services list, all request wizards |
| `GET /services/:id` | Service detail |
| `PUT /services/:id` | Admin → Edit service |
| `DELETE /services/:id` | Admin → Delete service |

### Document types & fields
| Endpoint | UI location |
|---|---|
| `POST /document-types` | Admin → Create document type |
| `GET /document-types` | Admin → Document types list |
| `GET /document-types/:id` | Document type detail |
| `PUT /document-types/:id` | Edit document type |
| `DELETE /document-types/:id` | Delete document type |
| `POST /document-types/:id/fields` | Form builder → Add field |
| `GET /document-types/:id/fields` | Form builder + dynamic renderer |
| `GET /document-fields/:id` | Form builder → Edit field load |
| `PUT /document-fields/:id` | Form builder → Save field |
| `DELETE /document-fields/:id` | Form builder → Delete field |
| `PUT /document-types/:id/fields/reorder` | Form builder → Drag reorder |

### Service ↔ document links
| Endpoint | UI location |
|---|---|
| `POST /services/:id/documents` | Service detail → Attach document type |
| `GET /services/:id/documents` | Service detail + customer "you'll need" list |
| `PUT /services/:serviceId/documents/:docTypeId` | Edit mandatory/order |
| `DELETE /services/:serviceId/documents/:docTypeId` | Detach |

### Pricing & taxes
| Endpoint | UI location |
|---|---|
| `POST /services/:id/pricing` | Service detail → Add pricing tier |
| `GET /services/:id/pricing` | Pricing tab + request wizard |
| `GET /service-pricing/:id` | Pricing tier detail |
| `PUT /service-pricing/:id` | Edit tier |
| `DELETE /service-pricing/:id` | Delete tier |
| `POST /taxes` | Admin → Create tax |
| `GET /taxes` | Admin → Taxes list |
| `GET /taxes/:id` | Tax detail/edit load |
| `PUT /taxes/:id` | Edit tax |
| `DELETE /taxes/:id` | Delete tax |
| `POST /service-pricing/:id/taxes` | Pricing tier → Attach tax |
| `GET /service-pricing/:id/taxes` | Pricing tier → Taxes list |
| `DELETE /service-pricing/:pricingId/taxes/:taxId` | Detach tax |

### Offers
| Endpoint | UI location |
|---|---|
| `POST /offers` | Admin → Create offer |
| `GET /offers` | Admin → Offers list |
| `GET /offers/:id` | Offer detail/edit load |
| `PUT /offers/:id` | Edit offer |
| `DELETE /offers/:id` | Delete offer |
| `POST /service-pricing/:id/offers` | Pricing tier → Attach offer |
| `GET /service-pricing/:id/offers` | Pricing tier + customer service detail |
| `DELETE /service-pricing/:pricingId/offers/:offerId` | Detach offer |
| `POST /offers/validate` | Promo code input in every checkout |

### Service requests
| Endpoint | UI location |
|---|---|
| `POST /service-requests` | Request wizard (agent + customer) |
| `GET /service-requests` | All three role request lists |
| `GET /service-requests/:id` | Request detail (all roles) |
| `PUT /service-requests/:id/status` | Admin → Status control / Complete / Reject / Cancel |
| `PUT /service-requests/:id/cancel` | Customer + Agent → Cancel (PENDING only) |
| `PUT /service-requests/:id/notes` | Admin + Agent → Notes editor |
| `GET /service-requests/:id/timeline` | Request detail → Timeline tab |

### Request documents
| Endpoint | UI location |
|---|---|
| `GET /service-requests/:id/documents` | Request detail → Documents tab |
| `GET /service-request-documents/:id` | Single document drawer |
| `PUT /service-request-documents/:id/submit` | *Submit for review* button |
| `PUT /service-request-documents/:id/review` | Admin → Approve / Reject buttons |
| `POST /service-request-documents/:id/field-values` | *Save draft* (bulk upsert) |
| `GET /service-request-documents/:id/field-values` | Draft resume on form load |
| `PUT /document-field-values/:id` | Single-field inline edit |

### Deliverables
| Endpoint | UI location |
|---|---|
| `POST /service-requests/:id/deliverables` | Admin → Upload deliverable |
| `GET /service-requests/:id/deliverables` | Deliverables tab (all roles) |
| `DELETE /service-requests/:id/deliverables/:deliverableId` | Admin → Delete deliverable |

### Uploads
| Endpoint | UI location |
|---|---|
| `POST /uploads/presign` | Uploader — direct-to-S3 path |
| `POST /uploads` | Uploader — proxy path |
| `GET /uploads/:key` | File viewer / download links |
| `DELETE /uploads/:key` | Remove attachment |

### Payments
| Endpoint | UI location |
|---|---|
| `POST /payments/calculate` | Price preview, wizard review step |
| `POST /payments/initialize` | Checkout (compat alias) |
| `POST /payments` | Checkout (canonical) |
| `POST /payments/payu/initiate` | PayU auto-submit form |
| `POST /payments/payu/verify` | `/payu-callback` page |
| `POST /payments/payu/callback` | Server-side (no UI) |
| `POST /payments/webhook` | Server-side (no UI) |
| `GET /payments` | Payments lists (all roles) |
| `GET /payments/:id` | Payment detail + status poller |
| `POST /payments/:id/verify` | *Verify with gateway* button |
| `POST /payments/:id/confirm` | *Confirm offline payment* button |
| `POST /payments/:id/refund` | Admin → Refund modal |
| `GET /refund-requests` | Admin → Refund queue |

### Commissions
| Endpoint | UI location |
|---|---|
| `POST /commission-rules` | Service detail → Add rule |
| `GET /commission-rules` | Admin → Commission rules list |
| `GET /commission-rules/:id` | Rule detail/edit load |
| `PUT /commission-rules/:id` | Edit rule |
| `DELETE /commission-rules/:id` | Delete rule |
| `GET /commissions` | Admin + Agent commission lists |
| `GET /commissions/:id` | Commission detail |
| `PUT /commissions/:id/pay` | Admin → Mark paid |
| `PUT /commissions/:id/cancel` | Admin → Cancel commission |
| `GET /commissions/monthly-summary` | Admin → Monthly payouts |
| `POST /commissions/bulk-pay` | Admin → Bulk pay selected |
| `POST /commissions/bulk-pay-monthly` | Admin → *Pay month* per agent |

### Wallet & withdrawals
| Endpoint | UI location |
|---|---|
| `GET /agent/wallet` | Agent → Wallet page |
| `POST /agent/wallet/fund-account` | Agent → Add/update fund account |
| `POST /agent/wallet/withdraw` | Agent → Withdraw modal |
| `GET /agent/wallet/withdrawals` | Agent → Withdrawal history |
| `GET /admin/wallets` | Admin → Agent wallets |
| `GET /admin/wallets/:agentId/withdrawals` | Admin → Agent withdrawal history |
| `POST /payments/payu/payout-webhook` | Server-side (no UI) |

### Dashboards & analytics
| Endpoint | UI location |
|---|---|
| `GET /dashboard/admin` | Admin dashboard |
| `GET /dashboard/agent` | Agent dashboard |
| `GET /dashboard/customer` | Customer dashboard |
| `GET /analytics/revenue` | Analytics → Revenue tab |
| `GET /analytics/services` | Analytics → Funnel tab |
| `GET /analytics/agents` | Analytics → Leaderboard tab |

### System
| Endpoint | UI location |
|---|---|
| `GET /health` | Status page / uptime widget (**SHOULD**) |

---

## 12. Reusable Component Inventory

Build these once and reuse everywhere:

| Component | Used by |
|---|---|
| `<DataTable>` | 15+ list pages — pagination, sorting, row actions, bulk-select |
| `<StatusBadge>` | Every enum in §1.6 |
| `<StatCard>` | All three dashboards, kiosk stats, wallet |
| `<FilterBar>` | Every list page — search, dropdowns, date range, clear |
| `<ConfirmDialog>` | Every destructive action |
| `<FormModal>` | All ~25 create/edit forms |
| `<DynamicFormRenderer>` | Document submission + form-builder preview |
| `<FileUploader>` | Document fields, deliverables |
| `<FileViewer>` | Images and PDFs |
| `<MoneyDisplay>` | Every amount, INR-formatted |
| `<TaxBreakdownTable>` | Payment detail, checkout, price preview |
| `<PromoCodeInput>` | Checkout, wizard |
| `<StatusTransitionControl>` | Admin request detail |
| `<Timeline>` | Request timeline |
| `<EntityPicker>` | Customer / service / kiosk / agent selection |
| `<ProgressChecklist>` | Complete-request guard, document progress |
| `<EmptyState>` | Every list and tab |
| `<PaginationControls>` | Bundled into `<DataTable>` |
| `<RoleGuard>` | Route wrapper |
| `<Chart>` | Revenue bar, funnel, donut |

---

## 13. Non-Negotiable Rules

1. **Never hard-code document fields.** Everything renders from `DocumentField` definitions.
2. **Never bypass the status state machine.** Only offer legal transitions.
3. **Never enable *Complete*** until documents approved + payment completed + deliverable uploaded.
4. **Never show a raw storage key.** Always route file access through `GET /uploads/:key`.
5. **Never mask backend errors.** They are specific and user-facing — show them.
6. **Never assume payment status.** Confirm via verify/get; treat webhooks as eventually consistent.
7. **Never render full bank account numbers.** Last 4 digits only.
8. **Always send `credentials: "include"`.**
9. **Always respect role scoping.** The backend already filters; the UI must not offer actions the role can't perform.
10. **Always surface the phone-verification prompt** — attribution (and an agent's commission) depends on it.

---

## 14. Build Order

1. **Foundation** — API client, auth flows, app shell, role routing, shared components (§12)
2. **Admin catalogue** — Services → Document Types + Form Builder → Pricing → Taxes → Offers → Commission Rules *(nothing else works until services are configured)*
3. **Users & Kiosks** — role assignment, kiosk creation *(unblocks the agent role)*
4. **Agent client management** — register client, lookup, client list
5. **Service request lifecycle** — wizard → dynamic document forms → uploads → admin review → deliverables → completion
6. **Payments** — calculate → PayU → callback → confirm/refund
7. **Commissions & wallet** — rules → commission lists → bulk payouts → wallet → withdrawals
8. **Dashboards & analytics** — all three dashboards, three analytics tabs
9. **Queues & notifications** (§10), polish, empty/error states

---

*Coverage: 131/131 backend endpoints mapped. Any UI shipped without an element from §11 leaves paid-for backend capability unreachable.*
