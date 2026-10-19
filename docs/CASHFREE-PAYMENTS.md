# vFINFIT Cashfree Payment Architecture & Engineering Specification

**Document Version:** 2.0.0  
**Effective Date:** October 19, 2026  
**Status:** **AUTHORITATIVE SPECIFICATION — CASHFREE ONLY**  
*(PayU has been completely deprecated and eradicated from all active runtime paths)*

---

## 1. End-to-End Payment Flow Architecture

```
                                  vFINFIT CASHFREE ARCHITECTURE
                                  
   Client Portal                  Backend Server                     Cashfree Gateway                PostgreSQL DB
   ─────────────                  ──────────────                     ────────────────                ─────────────
         │                               │                                   │                             │
         │  1. Request Order Creation    │                                   │                             │
         ├──────────────────────────────►│                                   │                             │
         │                               │  2. Read & Validate Invoice       │                             │
         │                               ├────────────────────────────────────────────────────────────────►│
         │                               │◄────────────────────────────────────────────────────────────────┤
         │                               │     (Server calculates authoritative amount in paise)           │
         │                               │                                   │                             │
         │                               │  3. POST /pg/orders (Idempotent)  │                             │
         │                               ├──────────────────────────────────►│                             │
         │                               │◄──────────────────────────────────┤                             │
         │                               │     (Returns payment_session_id)  │                             │
         │  4. Return Session ID         │                                   │                             │
         │◄──────────────────────────────┤                                   │                             │
         │                               │                                   │                             │
         │  5. Open Cashfree Checkout    │                                   │                             │
         ├──────────────────────────────────────────────────────────────────►│                             │
         │  6. Customer Completes UPI/Card/Netbanking Payment                │                             │
         │◄──────────────────────────────────────────────────────────────────┤                             │
         │                               │                                   │                             │
         │                               │  7. Server-to-Server Webhook      │                             │
         │                               │◄──────────────────────────────────┤                             │
         │                               │     (Headers: x-webhook-timestamp,│                             │
         │                               │               x-webhook-signature)│                             │
         │                               │                                   │                             │
         │                               │  8. HMAC-SHA256 Signature Check   │                             │
         │                               │     (Rejects invalid/replayed)    │                             │
         │                               │                                   │                             │
         │                               │  9. Verify via GET /orders/{id}   │                             │
         │                               ├──────────────────────────────────►│                             │
         │                               │◄──────────────────────────────────┤                             │
         │                               │                                   │                             │
         │                               │  10. Atomic DB Transaction        │                             │
         │                               ├────────────────────────────────────────────────────────────────►│
         │                               │      - Row Lock (SELECT FOR UPDATE)                             │
         │                               │      - Assert Valid State Transition                            │
         │                               │      - Finalize Payment Record                                  │
         │                               │      - Reconcile Invoice (Status: PAID)                         │
         │                               │      - Generate Exactly-Once Receipt                            │
         │                               │      - Commit Persistent Outbox Event                           │
         │                               │◄────────────────────────────────────────────────────────────────┤
         │                               │                                   │                             │
         │  11. Realtime Sync & Refresh  │                                   │                             │
         │◄──────────────────────────────┤                                   │                             │
         │      (Portal converges on DB truth: Displays Receipt & Processing Status)                       │
```

---

## 2. Server-Authoritative Amount Calculation

Under no circumstances does the frontend dictate payment amount, currency, or pricing.
The server executes the following sequence:

1. **Invoice Ownership & Payable Check:**
   - Verify that the invoice exists and belongs to the authenticated customer or authorized kiosk request.
   - Assert that the service request status is `PAYMENT_PENDING` and invoice status is `ISSUED`.
2. **Authoritative Ledger Calculation:**
   - Retrieve all settled receipts tied to the invoice.
   - Compute `remaining_balance_minor = invoice.total_minor - sum(receipts.amount_minor)`.
   - If `remaining_balance_minor <= 0`, reject payment initialization with `409 Conflict` (Already Paid).
3. **Cashfree Order Creation:**
   - Convert `remaining_balance_minor` (paise) to decimal INR (`remaining_balance_minor / 100`).
   - Pass client UUID as `x-idempotency-key` in headers to prevent duplicate order generation.

---

## 3. Webhook Security & Idempotency Protocol

### Signature Verification
Cashfree sends webhooks with `x-webhook-timestamp` and `x-webhook-signature`.
The backend validates signatures using standard HMAC-SHA256:

$$\text{Signature} = \text{Base64}\left(\text{HMAC-SHA256}\left(\text{Secret}, \text{timestamp} + \text{rawBody}\right)\right)$$

- **Timing-Safe Comparison:** Comparison uses `crypto.timingSafeEqual` to defeat timing attacks.
- **Replay Protection:** Webhooks with timestamps skewed by more than 300 seconds (5 minutes) are immediately rejected with `401 Unauthorized`.
- **Fail-Closed Configuration:** If `CASHFREE_SECRET_KEY` is undefined or empty, the webhook handler halts execution with `500 Configuration Error` and never processes payments.

### Deduplication and Row-Level Locking
To handle duplicate webhook deliveries or browser callbacks arriving concurrently:
1. `SELECT id FROM payment WHERE id = $paymentId FOR UPDATE` acquires an exclusive row lock.
2. Checks terminal states (`COMPLETED`, `REFUNDED`, `FAILED`). If already terminal, the callback returns success idempotently without re-executing business logic.
3. Database unique constraint on `billing_receipts (reference)` guarantees that even under race conditions, exactly one receipt row is committed.

---

## 4. Refund Architecture

All refunds are handled through Cashfree's direct refund API or server-managed administrative actions:
- **Authorization:** Only authenticated `ADMIN` users can trigger refund processing.
- **Amount Boundary Validation:** Refund amount cannot exceed `payment.totalAmount - previously_refunded_amount`.
- **State Transition:** Status updates atomically to `PARTIALLY_REFUNDED` or `REFUNDED`.
- **Ledger Reversal:** Commission allocated to kiosk agent wallets is automatically clawed back or recorded as an administrative ledger adjustment.
- **Audit Logging:** An immutable record is written to `portal_audit_events`.
