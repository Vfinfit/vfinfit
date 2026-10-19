# vFINFIT Authoritative Data Flow Specifications

**Document Version:** 1.0.0  
**Scope:** Core Business Cycles & Transactional State Transitions  

---

## 1. Client Registration & Onboarding Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Frontend
    participant AuthAPI as Auth Service
    participant Supabase as Supabase Auth
    participant DB as PostgreSQL (Prisma)
    participant Outbox as Durable Outbox
    participant Resend as Resend Email API

    Client->>Frontend: Submit Registration (Name, Email, Phone, Password)
    Frontend->>AuthAPI: POST /api/auth/register
    AuthAPI->>Supabase: Create Auth User (unverified)
    alt Supabase Creation Fails
        AuthAPI-->>Frontend: Return error (400/409)
    else Supabase Creation Succeeds
        AuthAPI->>DB: Upsert User & Pending Registration Record
        AuthAPI->>Outbox: Enqueue ACCOUNT_VERIFICATION email
        Outbox->>Resend: Dispatch Verification Email
        alt Verification Email Dispatch Fails
            AuthAPI->>Supabase: Rollback (Delete unverified Auth user)
            AuthAPI->>DB: Rollback (Delete Pending Registration)
            AuthAPI-->>Frontend: 503 "Verification delivery failed"
        else Verification Email Dispatched
            AuthAPI-->>Frontend: 200 "Verification code sent"
        end
    end
```

---

## 2. Service Request & Administrative Review Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Client
    actor Admin
    participant Fastify as Fastify API
    participant DB as PostgreSQL
    participant Outbox as Outbox Queue
    participant Worker as Notification Worker

    Client->>Fastify: POST /api/v1/service-requests (serviceId, docs)
    Fastify->>DB: BEGIN TRANSACTION
    Fastify->>DB: Insert ServiceRequest (status: PENDING)
    Fastify->>DB: Insert ServiceRequestDocument records
    Fastify->>DB: Create Audit Log entry
    Fastify->>DB: COMMIT TRANSACTION
    Fastify-->>Client: 201 Created

    Admin->>Fastify: PUT /api/v1/service-requests/:id/status (status: IN_REVIEW / APPROVED / REJECTED)
    Fastify->>DB: BEGIN TRANSACTION
    Fastify->>DB: Validate transition via ALLOWED_TRANSITIONS
    Fastify->>DB: Update ServiceRequest (status, notes/reason)
    Fastify->>DB: Insert into portal_email_outbox (REQUEST_STATUS event)
    Fastify->>DB: Insert Audit Log entry
    Fastify->>DB: COMMIT TRANSACTION
    Fastify-->>Admin: 200 OK

    Worker->>DB: Claim pending outbox jobs
    Worker->>Client: Send real email & WhatsApp update with status & notes
```

---

## 3. Invoice Generation, Payment & Receipt Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    actor Client
    participant Billing as Billing Engine
    participant Gateway as PayU Gateway
    participant DB as PostgreSQL
    participant Outbox as Durable Outbox

    Admin->>Billing: Generate Invoice (ServiceRequest, Pricing)
    Billing->>DB: Calculate server-authoritative totals (Base + GST - Offer)
    Billing->>DB: Insert Invoice with unique invoice number
    Billing->>Outbox: Enqueue INVOICE_ISSUED email with PDF attachment
    Billing-->>Admin: 200 OK

    Client->>Gateway: Initiate Checkout
    Gateway->>DB: Resolve payment row, generate SHA512 hash
    Client->>Gateway: Complete Payment on PayU
    Gateway->>DB: Callback with reverse SHA512 hash
    DB->>DB: BEGIN TRANSACTION (SELECT payment FOR UPDATE)
    alt Payment Already COMPLETED
        DB-->>Gateway: Idempotent return (already processed)
    else Payment Pending
        DB->>DB: Mark payment COMPLETED, paidAt = now()
        DB->>DB: Advance ServiceRequest to PROCESSING
        DB->>DB: Generate unique Receipt number & persist
        DB->>DB: Accrue agent commission & update wallet
        DB->>DB: Insert into portal_email_outbox (RECEIPT_ISSUED)
        DB->>DB: COMMIT TRANSACTION
    end
    Outbox->>Client: Dispatch Receipt PDF via Resend & WhatsApp
```
