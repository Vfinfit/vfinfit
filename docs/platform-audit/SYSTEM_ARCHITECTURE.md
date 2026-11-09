# vFINFIT — System Architecture & External Integration Topology

> **Document Type:** System Architecture & Integration Data Flow Map  
> **System:** vFINFIT Production Ecosystem ([https://vfinfit.com](https://vfinfit.com))  
> **Scope:** Monorepo System Topography, External Service Connections, Inbound/Outbound Protocols  
> **Verification Basis:** Static Code Analysis, Network Handlers, Route Tables, and Database Schema Migrations  

---

## 1. High-Level System Architecture Diagram

```mermaid
graph TD
    ClientUser["Clients & Walk-in Taxpayers"]
    KioskAgent["Kiosk / Field Agents"]
    AdminOps["Finfit CAs & Ops Admin"]

    subgraph CDN_Edge ["Edge & CDN Ingress Layer"]
        VercelEdge["Vercel Edge Network (Mumbai / Delhi Nodes)"]
        CF_CDN["Cloudflare cdnjs (Public Static Vendor Scripts)"]
        GFonts["Google Fonts (CDN Typography)"]
    end

    subgraph ClientApplications ["Client Application Runtimes"]
        WebPortal["React / Vite Web Application & Vanilla Portal"]
        FlutterMobile["Mr Finfit Native Flutter Mobile App"]
        CapacitorWrapper["Capacitor Android Container"]
        WACRM_UI["Next.js 16 WhatsApp CRM UI (WACRM)"]
    end

    subgraph ComputeLayer ["Serverless & Application Backend (Vercel)"]
        VercelCron["Vercel Cron Trigger (Nightly Jobs)"]
        APIGateway["Vercel Serverless API Router (/api/*)"]
        ExpressBackend["ai-agent Express Core (FinBot, Auth, Email, Billing)"]
        DeliveryWorker["delivery-worker.js (Outbox Consumer)"]
        FastifyBackend["backend/src Fastify + Prisma Engine (/api/v1/*)"]
        WACRM_API["WACRM Next.js API Routes (/api/whatsapp/*, /api/ai/*)"]
    end

    subgraph DataStorageLayer ["Primary Cloud Database & Storage (Supabase)"]
        SupabasePrimary["Supabase Primary PostgreSQL 15 (DB & RLS)"]
        SupabaseAuth["Supabase GoTrue Auth (JWT & Roles)"]
        SupabaseVault["Supabase Private Storage Buckets (KYC / Form 16)"]
        SupabaseWACRM["Supabase WACRM PostgreSQL 17 (Singapore Cluster)"]
    end

    subgraph PaymentServices ["Financial & Payment Infrastructure"]
        CashfreeAPI["Cashfree Production PG API (api.cashfree.com/pg)"]
        NPCI_UPI["NPCI UPI Intent & Dynamic QR Generator"]
        CashfreePayouts["Cashfree Payouts Engine (Agent Withdrawals)"]
    end

    subgraph MessagingNotifications ["Omnichannel Messaging & Notifications"]
        ResendEmail["Resend API (support@vfinfit.com)"]
        MetaGraph["Meta WhatsApp Cloud API (Graph API v23.0)"]
        MSG91_SMS["MSG91 DLT SMS OTP Gateway"]
        WA_AKG_Node["WA-AKG Self-Hosted Gateway (Failover)"]
    end

    subgraph AI_Intelligence ["AI Models & Document OCR Engine"]
        OpenAI_Chat["OpenAI gpt-4o-mini (FinBot Copilot)"]
        OpenAI_Vision["OpenAI Vision API (Form 16 / PAN / Aadhaar OCR)"]
        Anthropic_Claude["Anthropic Claude API (WACRM Auto-Replies)"]
        Groq_LPU["Groq Cloud LPU llama-3.3-70b (Failover LLM)"]
        Ollama_Local["Ollama Local qwen2.5:7b (Local Dev Fallback)"]
    end

    subgraph AutomationExternal ["External Services & Automation"]
        GoogleSheets["Google Apps Script (Master Leads Spreadsheet)"]
        n8n_Engine["n8n Workflow Automation Server"]
        GoogleNews["Google News RSS Feed (Tax & CBDT Headlines)"]
        GoQR_API["GoQR.me QR Server API (Mobile QR)"]
    end

    %% User Ingress
    ClientUser -->|HTTPS| VercelEdge
    KioskAgent -->|HTTPS| VercelEdge
    AdminOps -->|HTTPS| VercelEdge

    VercelEdge --> WebPortal
    VercelEdge --> APIGateway
    WebPortal -->|Static Script Requests| CF_CDN
    WebPortal -->|Font Requests| GFonts
    FlutterMobile -->|Direct Mobile API Requests| APIGateway
    FlutterMobile -->|QR Image Fetch| GoQR_API

    %% Compute Connections
    APIGateway --> ExpressBackend
    APIGateway --> DeliveryWorker
    VercelCron -->|Scheduled Webhook| APIGateway
    ExpressBackend --> SupabasePrimary
    ExpressBackend --> SupabaseAuth
    ExpressBackend --> SupabaseVault
    FastifyBackend --> SupabasePrimary

    %% WACRM Connections
    WACRM_UI --> WACRM_API
    WACRM_API --> SupabaseWACRM
    WACRM_API --> MetaGraph
    WACRM_API --> Anthropic_Claude

    %% Payments
    ExpressBackend -->|Create Order / QR| CashfreeAPI
    ExpressBackend -->|Format Intent| NPCI_UPI
    FastifyBackend -->|Agent Withdrawal| CashfreePayouts
    CashfreeAPI -.->|Webhook Signature| ExpressBackend

    %% Notifications
    DeliveryWorker -->|Dispatch Transactional Email| ResendEmail
    DeliveryWorker -->|Dispatch WhatsApp PDF/Template| MetaGraph
    ExpressBackend -->|Dispatch SMS OTP| MSG91_SMS
    DeliveryWorker -.->|Standby Failover| WA_AKG_Node
    ResendEmail -.->|Svix Webhook Delivery Events| ExpressBackend
    MetaGraph -.->|Status & Inbound Webhooks| ExpressBackend

    %% AI & Document Processing
    ExpressBackend -->|Prompt Injection + RLS Context| OpenAI_Chat
    ExpressBackend -->|Dual Image OCR Buffers| OpenAI_Vision
    ExpressBackend -.->|Failover Query| Groq_LPU
    ExpressBackend -.->|Local Dev Query| Ollama_Local

    %% Automation & Feeds
    APIGateway -->|Lead Sync Webhook| GoogleSheets
    DeliveryWorker -->|Workflow Trigger| n8n_Engine
    APIGateway -->|Fetch Compliance RSS| GoogleNews
```

> **Legend:**  
> `──►` Solid lines represent **Verified Runtime Connections** active in production.  
> `-.->` Dashed lines represent **Inbound Webhooks**, **Standby Failovers**, or **Secondary Inferred Paths**.

---

## 2. Comprehensive Subsystem Communication & Data Flows

### 2.1 Authentication & Authorization Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Taxpayer / Agent / CA
    participant Browser as Web Portal / Mobile App
    participant Edge as Vercel Edge Serverless (/api/auth)
    participant AuthCore as Identity Service (auth.js)
    participant Supabase as Supabase PostgreSQL & Auth
    participant SMS as MSG91 / Meta WhatsApp
    participant Google as Google Identity OAuth

    alt Passwordless Mobile OTP Login
        User->>Browser: Enters 10-digit mobile number
        Browser->>Edge: POST /api/auth/send-otp
        Edge->>AuthCore: Generate cryptographic 6-digit OTP
        AuthCore->>Supabase: Store hashed OTP with 5-minute expiry
        AuthCore->>SMS: Dispatch OTP via WhatsApp / SMS
        SMS-->>User: OTP delivered to handset (< 5 seconds)
        User->>Browser: Submits received OTP
        Browser->>Edge: POST /api/auth/verify-otp
        Edge->>AuthCore: Validate OTP against Supabase hash
        AuthCore->>Supabase: Query user role (ADMIN / AGENT / CUSTOMER)
        AuthCore-->>Browser: Issue HTTP-only Session Cookie & JWT
    else Google OAuth Flow (Client Only)
        User->>Browser: Clicks "Continue with Google"
        Browser->>Google: Redirect to accounts.google.com via Supabase
        Google-->>Browser: Redirect with auth code (?auth=google)
        Browser->>Edge: POST /api/auth/resolve-google
        Edge->>Supabase: Validate Google token & match existing client email
        alt Existing Client Account Found
            Supabase-->>Edge: Returns customerId & profile
            Edge-->>Browser: Session Cookie set; navigate to /client
        else No Existing Account / Role Mismatch
            Edge-->>Browser: Reject with HTTP 403 (No auto-account creation)
        end
    end
```

---

### 2.2 Payment & Invoicing Flow (Cashfree + UPI)

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Taxpayer / Client
    participant Portal as Client Portal UI
    participant Backend as Express Backend (cashfree.js)
    participant Cashfree as Cashfree Production API
    participant NPCI as NPCI UPI Protocol
    participant DB as Supabase PostgreSQL
    participant Worker as Notification Worker
    participant Meta as Meta WhatsApp Cloud API

    Customer->>Portal: Reviews approved service quote and clicks "Pay Now"
    Portal->>Backend: POST /api/cashfree/order (requestId, amount)
    Backend->>DB: Validate customer session & invoice state
    Backend->>DB: Insert billing_payment_attempts (status: CREATED)
    Backend->>Cashfree: POST /pg/orders (order_id, amount, customer_details)
    Cashfree-->>Backend: Returns payment_session_id & cf_order_id
    Backend->>NPCI: Format dynamic UPI Intent string (upi://pay?pa=...&am=...)
    Backend-->>Portal: Returns order tokens + Dynamic UPI QR data
    Customer->>Cashfree: Completes payment via UPI / NetBanking / Card
    
    par Cashfree Webhook Ingress
        Cashfree->>Backend: POST /api/cashfree/webhook (Raw Payload + x-webhook-signature)
        Backend->>Backend: Verify HMAC-SHA256 signature using CASHFREE_SECRET_KEY
        Backend->>DB: Insert billing_receipts atomically (minor units check)
        Backend->>DB: Transition service_request to 'PROCESSING'
        Backend->>DB: Queue invoice/receipt jobs in portal_delivery_outbox
    and Client Browser Redirect
        Customer->>Portal: Returns to /client?tab=customer-invoices
        Portal->>Backend: GET /api/cashfree/verify-order (orderId)
        Backend->>Cashfree: GET /pg/orders/{orderId}
        Cashfree-->>Backend: Confirms order_status: 'PAID'
        Backend-->>Portal: Displays instant payment receipt & transaction reference
    end

    Note over Worker,Meta: Asynchronous Outbox Worker Execution
    Worker->>DB: Claim pending delivery jobs (portal_claim_deliveries)
    Worker->>Backend: Generate official billing PDF buffer
    Worker->>Meta: POST /v23.0/{phone_id}/media (Upload PDF attachment)
    Meta-->>Worker: Returns uploaded media id
    Worker->>Meta: POST /v23.0/{phone_id}/messages (Template with Document attachment)
    Meta-->>Customer: WhatsApp delivers official tax invoice & payment confirmation
```

---

### 2.3 AI & Universal Document OCR Flow (OpenAI + FinBot)

```mermaid
sequenceDiagram
    autonumber
    actor Taxpayer as Taxpayer / Kiosk Operator
    participant UI as Portal Upload Interface
    participant Proxy as File Upload Proxy
    participant Storage as Supabase Private Storage Vault
    participant DocEngine as Universal Document Engine (doc_engine.js)
    participant OpenAI as OpenAI Vision API (gpt-4o-mini)
    participant DB as Supabase PostgreSQL

    Taxpayer->>UI: Selects Form 16 / PAN / Salary Slip (PDF / Image)
    UI->>Proxy: POST /api/storage/upload (file buffer, documentType)
    Proxy->>Storage: Store file in private bucket (e.g. `documents/client_uuid/...`)
    Storage-->>Proxy: Storage path confirmed
    Proxy->>DB: Insert document metadata record (status: 'PENDING_OCR')
    Proxy->>DocEngine: Trigger async processing pipeline (storagePath, schema)
    
    DocEngine->>Storage: Fetch private document buffer via signed authenticated stream
    DocEngine->>DocEngine: Stage 1-4: Format validation, rasterization & dual representation
    DocEngine->>OpenAI: POST /v1/chat/completions (Image base64 + Structured JSON Schema prompt)
    
    alt OpenAI Extraction Success
        OpenAI-->>DocEngine: Structured JSON (PAN, Gross Salary, TDS, Employer TAN)
        DocEngine->>DocEngine: Stage 5: Multi-Signal regex cross-validation
        DocEngine->>DB: Insert into document_field_value table
        DocEngine->>DB: Update document status: 'VERIFIED'
    else OpenAI Vision Error / Rate Limit (429)
        OpenAI-->>DocEngine: Error response
        DocEngine->>DocEngine: Fall back to Secondary Local Regex OCR
        DocEngine->>DB: Store partial extractions with quality flag 'low'
    end
```

---

### 2.4 Transactional Email Delivery Flow (Resend + Svix)

```mermaid
sequenceDiagram
    autonumber
    participant App as Application Event (Approval / Billing / Recovery)
    participant Outbox as PostgreSQL portal_email_outbox
    participant Cron as Vercel Scheduled Cron (notification-jobs.js)
    participant Resend as Resend API (api.resend.com)
    participant Svix as Svix Webhook Delivery (Resend Infrastructure)
    participant WebhookHandler as Express /api/email/webhook
    actor Recipient as Customer Inbox

    App->>Outbox: Insert queued email job (status: 'pending', recipient, template, payload)
    Cron->>Outbox: RPC call portal_claim_emails() (Locks batch, status -> 'sending')
    Cron->>Cron: Hydrate customer names, amounts, and generate PDF attachments
    Cron->>Resend: POST /emails (Bearer RESEND_API_KEY, Idempotency-Key: job.id)
    Resend-->>Cron: HTTP 200 { id: "re_123456789" }
    Cron->>Outbox: Update job status: 'accepted', provider_message_id: "re_123456789"
    Resend->>Recipient: Delivers email to customer mailbox
    
    par Asynchronous Webhook Feedback
        Svix->>WebhookHandler: POST /api/email/webhook (svix-id, svix-timestamp, svix-signature)
        WebhookHandler->>WebhookHandler: Verify HMAC-SHA256 signature using RESEND_WEBHOOK_SECRET
        WebhookHandler->>Outbox: RPC portal_email_event (event: 'delivered' / 'bounced')
        Outbox-->>WebhookHandler: Status confirmed
        WebhookHandler-->>Svix: HTTP 200 { received: true }
    end
```

---

### 2.5 Lead Generation & Google Sheets Integration Flow

```mermaid
sequenceDiagram
    autonumber
    actor Lead as Website Visitor
    participant Site as Public Landing Page Form
    participant API as Vercel Serverless Function (api/callback.js)
    participant MemoryCache as LRU Deduplication Cache
    participant DB as Supabase callback_requests
    participant GoogleSheets as Google Apps Script (script.google.com)
    participant Sheet as Master Operations Google Spreadsheet

    Lead->>Site: Submits "Request a Callback" form (Name, Phone, Topic, Preferred Time)
    Site->>API: POST /api/callback (JSON payload, honeypot fields, consent flag)
    API->>API: Anti-bot honeypot check & local IP rate limit check
    API->>API: Phone number sanitization (validates Indian 10-digit mobile)
    API->>MemoryCache: Check in-flight/completed requestId
    API->>DB: Durable atomic claim in callback_requests (UNIQUE canonicalId)
    
    alt Duplicate Submission in Flight
        API-->>Site: Return cached/existing receipt safely
    else Fresh Claim Confirmed
        API->>API: Formula sanitization (prefix untrusted strings starting with =, +, -, @ with apostrophe)
        API->>GoogleSheets: POST /exec (Synchronous append with 12s bounded timeout)
        GoogleSheets->>Sheet: Appends row across Columns A through G
        Sheet-->>GoogleSheets: Row append confirmed
        GoogleSheets-->>API: HTTP 200/302 { status: "SUCCESS", rowNumber: 842 }
        API->>DB: Update claim status to 'COMPLETED'
        API->>MemoryCache: Store successful response in LRU cache
        API-->>Site: HTTP 201 { success: true, message: "Your callback request has been received." }
    end
```

---

### 2.6 Deployment & Source-Control Flow

```mermaid
graph LR
    subgraph Development ["Local Engineering"]
        Dev["Engineer / Developer"]
        LocalGit["Git Local Branch"]
    end

    subgraph GitHub_VCS ["GitHub Version Control"]
        GitHubMaster["GitHub Repository (master branch)"]
        GH_Actions["GitHub Actions (CI Tests & Migration Validation)"]
    end

    subgraph Vercel_Pipeline ["Vercel CI/CD & Production Hosting"]
        VercelBuild["Vercel Build Runner (node build.js)"]
        SyncAssets["scripts/sync-assets.cjs"]
        ViteBuild["Vite Build (website/dist)"]
        VercelEdgeProduction["Production Edge Deployment (vfinfit.com)"]
    end

    Dev -->|Commit & Push| LocalGit
    LocalGit -->|Push to remote| GitHubMaster
    GitHubMaster -->|Trigger CI| GH_Actions
    GitHubMaster -->|Webhook Trigger / CLI Deploy| VercelBuild
    
    VercelBuild --> SyncAssets
    SyncAssets --> ViteBuild
    ViteBuild --> VercelEdgeProduction
```

---

## 3. Verified vs. Inferred System Connections

To ensure complete technical integrity, every connection documented in this architecture map is explicitly categorized:

| Connection / Pipeline | Services Connected | Classification | Verification Code Evidence |
|---|---|---|---|
| **Web Ingress to Serverless Backend** | Client Browser ➔ Vercel Edge ➔ Serverless API | **VERIFIED** | `vercel.json` routes, `api/index.js` routing |
| **Backend to Primary Database** | API Backend ➔ Supabase PostgreSQL 15 | **VERIFIED** | `ai-agent/server/server/store.js`, `db.js`, `schema.prisma` |
| **Backend to Supabase Auth** | Client UI ➔ Supabase GoTrue Auth | **VERIFIED** | `website/src/new-site/ClientAccess.jsx`, `auth.js` |
| **Backend to Cashfree PG** | Server API ➔ Cashfree API (`api.cashfree.com/pg`) | **VERIFIED** | `ai-agent/server/server/cashfree.js`, `payment.service.ts` |
| **Cashfree Webhook Ingress** | Cashfree PG ➔ `/api/cashfree/webhook` | **VERIFIED** | Signature validation in `cashfree.js` |
| **Transactional Email Dispatch** | Notification Worker ➔ Resend API | **VERIFIED** | `ai-agent/server/server/email.js`, `notification-jobs.js` |
| **Resend Webhook Ingress** | Resend / Svix ➔ `/api/email/webhook` | **VERIFIED** | Svix signature checking in `email-webhook.js` |
| **WhatsApp Outbound Templates** | Notification Worker ➔ Meta Graph API `v23.0` | **VERIFIED** | `ai-agent/server/server/delivery-worker.js` |
| **WhatsApp Inbound Webhook** | Meta ➔ `/api/whatsapp/webhook` | **VERIFIED** | `hub.verify_token` challenge in `index.js` |
| **SMS OTP Dispatch** | Backend ➔ MSG91 OTP API | **VERIFIED** | `backend/src/src/lib/utils/notify/sms.ts` |
| **AI Copilot Live Query** | FinBot ➔ OpenAI `gpt-4o-mini` | **VERIFIED** | `ai-agent/server/server/agent.js` |
| **Document Vision OCR** | Doc Engine ➔ OpenAI Vision API | **VERIFIED** | `ai-agent/server/server/doc_engine.js` |
| **Lead Append to Google Sheets** | Serverless Callback ➔ Google Apps Script | **VERIFIED** | `api/callback.js` |
| **Scheduled Background Automation** | Vercel Cron ➔ Serverless Endpoints | **VERIFIED** | `vercel.json` cron expressions (`tax-news`, `notification-jobs`) |
| **Static Vendor Script Delivery** | Portal HTML ➔ Cloudflare cdnjs | **VERIFIED** | CDN script tags in `dashboard.html`, `portal.html` |
| **Dynamic Mobile QR Generator** | Flutter Mobile ➔ GoQR.me API | **VERIFIED** | `customer_workspace.dart` URL formatting |
| **WACRM AI Assistance** | WhatsApp CRM ➔ Anthropic Messages API | **VERIFIED** | `finfit whatsapp/src/lib/ai/providers/anthropic.ts` |
| **Groq AI Failover** | FinBot ➔ Groq LPU API | **VERIFIED** (Standby) | Fallback chain in `agent.js` |
| **WA-AKG Messaging Gateway** | Delivery Worker ➔ WA-AKG Server | **VERIFIED** (Standby) | `wa-akg.js` execution condition |
| **AWS S3 / Bunny.net Storage** | Backend ➔ S3 / Bunny Storage | **INFERRED / STANDBY** | Clients implemented in `backend/src/`, dormant in live `.env` |
| **Cloudflare DNS Failover** | DNS Layer ➔ Cloudflare Enterprise | **INFERRED (DOCUMENTATION)** | Described in DR Runbook; no live API tokens configured |
| **Render.com 24/7 Server** | Background Gateway ➔ Render Server | **INFERRED (DOCUMENTATION)** | Documented in Board Budget proposal; runs on Vercel |

