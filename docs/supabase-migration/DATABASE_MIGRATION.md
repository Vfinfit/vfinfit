# Database Migration Guide: PostgreSQL Schema, Data & Functions

This document specifies the step-by-step technical execution for migrating the PostgreSQL database from the old Supabase instance (`soxsxeubcnmkmilgkhus`) to a new company-owned Supabase project.

---

## 1. Prerequisites & Target Project Setup

1. **Target Region**: Ensure the new project is created in **AWS `ap-south-1` (Mumbai, India)** to maintain low latency for Indian banking integrations (Cashfree, ICICI UPI).
2. **PostgreSQL Version**: PostgreSQL 15.x or 16.x (compatible with Supabase PostgREST 12+).
3. **Extensions**: Run the following SQL in the target Supabase SQL Editor:

```sql
-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pg_trgm" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA extensions;
```

---

## 2. Custom ENUM Types Setup

Execute the ENUM definitions in `public` before table creation:

```sql
DO $$ BEGIN
    CREATE TYPE "Role" AS ENUM ('EMPLOYEE', 'CUSTOMER', 'AGENT', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "ReferralSource" AS ENUM ('SELF', 'AGENT');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "LeadStatus" AS ENUM ('PENDING', 'CLAIMED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "FieldType" AS ENUM ('TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'PHONE', 'EMAIL', 'SELECT', 'RADIO', 'CHECKBOX', 'PHOTO', 'FILE');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "ServiceRequestStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'PENDING', 'IN_REVIEW', 'DOCUMENTS_REQUIRED', 'PROCESSING', 'PAYMENT_PENDING', 'COMPLETED', 'DELIVERED', 'REJECTED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "CommissionType" AS ENUM ('PERCENTAGE', 'FLAT');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE "CommissionStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN null; END $$;
```

---

## 3. Schema DDL Execution

The complete database schema is version-controlled in the repository under:
`backend/src/prisma/migrations/`

To apply the complete schema cleanly to the target database:

### Option A: Using Prisma Direct Connection
```bash
# Set DIRECT_URL to target company database session pooler (port 5432)
cd backend/src
npx prisma migrate deploy
```

### Option B: Using Supabase CLI Migrations
```bash
npx supabase link --project-ref <NEW_PROJECT_REF>
npx supabase db push
```

---

## 4. Data Migration: Strict Topological Sequence (25 Tables)

To avoid foreign key constraint violations, production records must be imported in strict dependency order:

```mermaid
flowchart TD
    Tier1["Tier 1: Master Catalogs (No Foreign Keys)<br/>• service (43 rows)<br/>• tax (10 rows)<br/>• document_type (12 rows)<br/>• document_field (12 rows)<br/>• offer (10 rows)<br/>• commission_rule (1 row)<br/>• kiosk (1 row)"]
    
    Tier2["Tier 2: Pricing & Core Users<br/>• service_pricing (43 rows)<br/>• user (15 rows)<br/>• employee (35 rows)"]
    
    Tier3["Tier 3: Customer Profiles<br/>• customer (12 rows - FK to user)"]
    
    Tier4["Tier 4: Service Requests & Deliverables<br/>• service_request (19 rows - FK to customer, service)<br/>• service_deliverable (1 row)"]
    
    Tier5["Tier 5: Billing & Invoices<br/>• billing_invoices (18 rows - FK to customer, service_request)<br/>• billing_receipts (6 rows)<br/>• billing_payment_attempts (18 rows)"]
    
    Tier6["Tier 6: Inbound Leads & Collaboration<br/>• callback_requests (425 rows)<br/>• collab_requests (11 rows)<br/>• portal_pending_registrations (6 rows)"]
    
    Tier7["Tier 7: History & Outbox Queues<br/>• application_history (37 rows)<br/>• portal_notifications (40 rows)<br/>• portal_email_outbox (61 rows)<br/>• portal_email_events (123 rows)<br/>• portal_delivery_outbox (6 rows)<br/>• portal_rate_buckets (1 row)"]

    Tier1 --> Tier2 --> Tier3 --> Tier4 --> Tier5 --> Tier6 --> Tier7
```

### Automated Data Migration Script (`migrate_tables.cjs`)

The following Node.js script extracts rows from the source Supabase project and inserts them into the target Supabase project via the service role client in the exact required topological sequence:

```javascript
// scratch/migrate_tables.cjs
const { createClient } = require('@supabase/supabase-js');

const sourceClient = createClient(process.env.OLD_SUPABASE_URL, process.env.OLD_SUPABASE_SERVICE_KEY);
const targetClient = createClient(process.env.NEW_SUPABASE_URL, process.env.NEW_SUPABASE_SERVICE_KEY);

const TABLES_IN_ORDER = [
  // Tier 1
  'service', 'tax', 'document_type', 'document_field', 'offer', 'commission_rule', 'kiosk',
  // Tier 2
  'service_pricing', 'user', 'employee',
  // Tier 3
  'customer',
  // Tier 4
  'service_request', 'service_deliverable',
  // Tier 5
  'billing_invoices', 'billing_receipts', 'billing_payment_attempts',
  // Tier 6
  'callback_requests', 'collab_requests', 'portal_pending_registrations',
  // Tier 7
  'application_history', 'portal_notifications', 'portal_email_outbox',
  'portal_email_events', 'portal_delivery_outbox', 'portal_rate_buckets'
];

async function migrate() {
  for (const table of TABLES_IN_ORDER) {
    console.log(`Migrating table: ${table}...`);
    const { data: rows, error: readErr } = await sourceClient.from(table).select('*');
    if (readErr) throw new Error(`Failed reading ${table}: ${readErr.message}`);
    
    if (rows && rows.length > 0) {
      const { error: writeErr } = await targetClient.from(table).upsert(rows);
      if (writeErr) throw new Error(`Failed inserting into ${table}: ${writeErr.message}`);
      console.log(`✓ Table ${table}: Migrated ${rows.length} rows.`);
    } else {
      console.log(`- Table ${table}: 0 rows.`);
    }
  }
  console.log('ALL TABLES MIGRATED SUCCESSFULLY!');
}

migrate().catch(console.error);
```

---

## 5. Stored Procedures (RPC Functions) & Realtime Publication

After table creation and data import, apply the 26 RPC functions (including `portal_active_session`, `portal_update_request`, `portal_issue_invoice`, `portal_reconcile_cashfree_payment`).

### Realtime Enablement
Enable PostgreSQL replication for `service_request`:

```sql
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.service_request;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;

ALTER TABLE public.service_request REPLICA IDENTITY FULL;
```
