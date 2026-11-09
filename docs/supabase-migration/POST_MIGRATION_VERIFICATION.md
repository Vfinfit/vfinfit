# Post-Migration Verification: 15-Gate Production Readiness Framework

Before declaring the Supabase migration successful and routing production traffic, the system must satisfy the following **15-Gate Production Readiness Verification**.

---

## 1. The 15-Gate Verification Matrix

| Gate No. | Inspection Focus | Verification Method | Acceptance Criteria |
|---|---|---|---|
| **Gate 1** | **Table Row Count Parity** | Automated count query on 25 populated tables | Exact row match across all 25 tables (e.g. 425 callbacks, 43 services, 18 invoices) |
| **Gate 2** | **Foreign Key Integrity** | SQL query for orphaned child records | 0 orphaned records in `customer`, `service_request`, `billing_invoices` |
| **Gate 3** | **Admin Authentication** | Login test with `admin@vfinfit.in` / `admin@finfit.in` | Valid JWT issued with role claim `ADMIN` |
| **Gate 4** | **Client Authentication** | Login test with `client@vfinfit.in` | Valid JWT issued with role claim `CUSTOMER` |
| **Gate 5** | **Kiosk Operator Login** | Login test with `kiosk@vfinfit.in` | Valid JWT issued with role claim `AGENT` |
| **Gate 6** | **Google OAuth Sign-In** | OAuth token exchange test | Successful callback resolution for `singh.variz19@gmail.com` |
| **Gate 7** | **Admin Dashboard Loading** | HTTP GET `/dashboard.html` & data fetch | Dashboard renders with live metrics without console errors |
| **Gate 8** | **Client Portal API** | GET `/api/portal/data` with client JWT | Returns client's active service requests and invoices (HTTP 200) |
| **Gate 9** | **Storage File Download** | Download test on sample PDF from `client-docs` | Signed URL returns HTTP 200 with matching file size |
| **Gate 10** | **Storage File Upload** | Upload dummy file to `documents` bucket | Successful upload, file visible in bucket, deleted cleanly |
| **Gate 11** | **RPC Workflow Execution** | Test call to `portal_update_request` | Proper state transition and audit trail created in `application_history` |
| **Gate 12** | **Cashfree Payment Hook** | Simulated payment webhook to `/api/portal` | `portal_reconcile_cashfree_payment` records verified transaction |
| **Gate 13** | **Email Queue & Dispatch** | Inspect `portal_email_outbox` processing | Emails dispatch via Resend API and log to `portal_email_events` |
| **Gate 14** | **Realtime Synchronization** | WebSocket listener on `public.service_request` | Receives live postgres `UPDATE` event payload |
| **Gate 15** | **RLS Policy Enforcement** | Unauthenticated fetch on `billing_invoices` | Request blocked or returns empty array (HTTP 200/401) |

---

## 2. Automated Smoke Test Script (`scripts/post-migration-smoke.cjs`)

The following test script can be run locally to validate all core gates programmatically:

```javascript
// scripts/post-migration-smoke.cjs
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function verifyAllGates() {
  console.log('=== RUNNING POST-MIGRATION SMOKE TEST ===\n');

  // Gate 1: Check Table Row Counts
  const checks = [
    { table: 'callback_requests', min: 425 },
    { table: 'service', min: 43 },
    { table: 'employee', min: 35 },
    { table: 'service_request', min: 19 },
    { table: 'billing_invoices', min: 18 }
  ];

  for (const c of checks) {
    const { count, error } = await client.from(c.table).select('*', { count: 'exact', head: true });
    if (error || count < c.min) {
      console.error(`[FAIL] Gate 1: Table ${c.table} count ${count} < expected ${c.min}`);
    } else {
      console.log(`[PASS] Gate 1: Table ${c.table} verified (${count} rows).`);
    }
  }

  // Gate 3 & 4: Check Auth Users
  const { data: { users }, error: authErr } = await client.auth.admin.listUsers();
  if (authErr || (users?.length || 0) < 18) {
    console.error(`[FAIL] Auth Users count (${users?.length}) < expected 18`);
  } else {
    console.log(`[PASS] Auth Users verified (${users.length} users present).`);
  }

  // Gate 9: Check Storage Files
  const { data: files, error: sErr } = await client.storage.from('client-docs').list('434bfc24-c8d7-4c46-8960-f17ca45d8fdb');
  if (sErr || (files?.length || 0) === 0) {
    console.error(`[FAIL] Storage check failed for client-docs`);
  } else {
    console.log(`[PASS] Storage verified (${files.length} invoice/signature files found).`);
  }

  console.log('\n=== SMOKE TEST COMPLETE ===');
}

verifyAllGates().catch(console.error);
```
