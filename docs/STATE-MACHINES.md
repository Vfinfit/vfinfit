# vFINFIT Authoritative Business State Machines

**Document Version:** 1.0.0  
**Scope:** Formal Transition Specifications & Validation Rules  

---

## 1. Service Request State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Client creates draft
    DRAFT --> SUBMITTED : Client submits
    SUBMITTED --> PENDING : Backend queues for review
    PENDING --> IN_REVIEW : Admin begins review
    PENDING --> REJECTED : Admin rejects with reason
    PENDING --> CANCELLED : Client/Agent cancels
    
    IN_REVIEW --> DOCUMENTS_REQUIRED : Admin requests more docs
    DOCUMENTS_REQUIRED --> IN_REVIEW : Client uploads new docs
    IN_REVIEW --> PAYMENT_PENDING : Application approved & invoice ready
    IN_REVIEW --> REJECTED : Admin rejects with reason
    
    PAYMENT_PENDING --> PROCESSING : Payment verified & completed
    PAYMENT_PENDING --> CANCELLED : Cancelled before payment
    
    PROCESSING --> COMPLETED : Deliverable uploaded & approved
    PROCESSING --> CANCELLED : Cancelled (Manual refund required)
    
    COMPLETED --> DELIVERED : Final delivery acknowledged
    DELIVERED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

### Transition Invariants
- `COMPLETED` requires:
  1. 100% of required documents in `APPROVED` status.
  2. At least one payment in `COMPLETED` status.
  3. At least one deliverable uploaded by staff (`serviceDeliverableCount > 0`).
- `REJECTED` requires:
  - Non-empty `reason` string explaining why the application was denied.
  - If payment was already completed, an explicit `refundAmount` must be provided.
- `CANCELLED` requires:
  - If payment was completed, explicit `refundAmount` recorded for clawback.

---

## 2. Payment State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING : Payment record created
    PENDING --> PROCESSING : Customer redirected to gateway
    PROCESSING --> COMPLETED : Server-side hash verification succeeds
    PROCESSING --> FAILED : Gateway reports failure or hash mismatch
    PENDING --> FAILED : Timeout / Expired checkout
    COMPLETED --> PARTIALLY_REFUNDED : Admin records partial manual refund
    COMPLETED --> REFUNDED : Admin records full refund
    PARTIALLY_REFUNDED --> REFUNDED : Remainder refunded
    FAILED --> [*]
    REFUNDED --> [*]
```

### Transition Invariants
- `COMPLETED` is terminal regarding gateway updates. Replayed webhooks or duplicate callbacks MUST NOT re-execute commission or receipt generation.
- Concurrency protection: All state mutations execute under PostgreSQL row-level locks (`SELECT ... FOR UPDATE`).
- Amount protection: Final payment amount MUST equal `baseAmount + taxAmount - discountAmount`. Client input is never used to override this equation.

---

## 3. Notification Outbox State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING : Event created in transaction
    PENDING --> SENDING : Worker claims job (atomic lock)
    SENDING --> ACCEPTED : Provider returns message ID
    SENDING --> PENDING : Transient failure (attempts < 5, backoff set)
    SENDING --> FAILED : Non-retryable error or attempts >= 5
    ACCEPTED --> DELIVERED : Webhook confirms recipient delivery
    ACCEPTED --> BOUNCED : Webhook confirms bounce / drop
    FAILED --> [*]
    DELIVERED --> [*]
    BOUNCED --> [*]
```

### Transition Invariants
- No Fake Success: Status advances to `ACCEPTED` ONLY when the external provider HTTP response returns status 200/201 and an explicit `message_id`.
- Re-try Backoff: `available_at = now() + min(3600s, 60s * 2^attempts)`.
