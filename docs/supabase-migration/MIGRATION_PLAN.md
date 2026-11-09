# vFINFIT Supabase Migration Plan: Personal to Company Organization

## 1. Executive Migration Method Decision Matrix

Supabase provides two distinct paths to migrate infrastructure from a personal account (`VARIZ19`) to a corporate entity (`support@vfinfit.com` / `Vfinfit`):

```mermaid
flowchart TD
    Start["Initiate Supabase Migration"] --> Decision{"Can 'support@vfinfit.com' be invited to existing Org<br/>OR can project be transferred directly?"}
    
    Decision -->|"YES (Recommended)"| MethodA["METHOD A: Direct Project Transfer<br/>• Transfer Project / Org Ownership in Dashboard<br/>• Zero Data Loss, Zero Downtime, Zero Re-auth"]
    Decision -->|"NO (New Project Required)"| MethodB["METHOD B: Full Instance Migration<br/>• Export Schema & 25 Populated Tables<br/>• Migrate 18 Auth Users with UIDs<br/>• Transfer 23 Storage Files<br/>• Update Environment Variables"]
    
    MethodA --> VerifyA["Verify Company Account Access in Dashboard"]
    MethodB --> VerifyB["Run 15-Gate Verification Checklist"]
```

### 1.1 Comparative Trade-Off Analysis

| Evaluation Criteria | Method A: Direct Project Transfer *(Preferred)* | Method B: New Project Migration |
|---|---|---|
| **Data Integrity Risk** | **0% Risk** — Database stays live, no rows exported/imported | **Moderate Risk** — Requires sequential foreign-key table export & import |
| **Production Downtime** | **0 minutes (Instant)** — Seamless backend transfer | **15 – 30 minutes** during environment cutover |
| **Auth User Passwords** | **Preserved 100%** — Bcrypt salt hashes stay intact | Requires direct SQL insertion into `auth.users` with existing hashes or user password resets |
| **Google OAuth Sessions** | **Preserved 100%** — OAuth bindings remain connected | Requires reconfiguring Google OAuth Client ID & Secret in new project |
| **Storage Files (23 Files)** | **Preserved 100%** — S3/Storage bucket URLs unchanged | Requires downloading 23 files (11.8 MB) and re-uploading with identical paths |
| **Vercel Env Changes** | **None Required** — Same URL, Anon Key, Service Key | Requires updating 7 Supabase variables across Production & Preview |
| **Frontend Re-deployment** | **Not Required** | Required (Vite build embeds `SUPABASE_URL` & `SUPABASE_ANON_KEY`) |
| **Estimated Effort** | **< 5 minutes** | **~ 45 - 60 minutes** |

---

## 2. METHOD A: Direct Ownership Transfer *(Strongly Recommended)*

If the existing Supabase project (`soxsxeubcnmkmilgkhus`) is currently owned by the personal account, transferring ownership directly to the corporate account or company organization is the safest, enterprise-standard approach.

### Step 1: Create or Confirm Company Organization in Supabase
1. Log into Supabase ([https://supabase.com](https://supabase.com)) using the corporate account (`support@vfinfit.com`).
2. Verify that an Organization exists for the company (e.g., `vFINFIT Financial Technologies` or `Vfinfit`).
3. Note the Organization Slug / ID.

### Step 2: Invite Company Account to the Existing Project Organization
1. Log into Supabase using the personal account that currently owns project `finfit-prod` (`soxsxeubcnmkmilgkhus`).
2. Navigate to: **Dashboard** → **Organization Settings** (`aparydcnkxtechmpyixi`) → **Team**.
3. Click **Invite Member**.
4. Enter the company email: `support@vfinfit.com`.
5. Assign the role: **Owner** (or **Administrator**).
6. Send the invitation.

### Step 3: Accept Invitation
1. In the mailbox for `support@vfinfit.com`, click the Supabase invitation link to accept membership.
2. The company account now has full Owner access to project `finfit-prod`.

### Step 4: Transfer Project (Optional / Dedicated Org)
1. In the personal account or from the shared organization, navigate to:
   **Project Settings** → **General** → Scroll to **Transfer Project**.
2. Select the target destination organization owned by `support@vfinfit.com`.
3. Confirm the transfer.

### Step 5: Remove Personal Account Permissions
1. Once `support@vfinfit.com` confirms full operational control, remove the personal account from the Organization Team members.

---

## 3. METHOD B: New Project Full Migration Plan

If the company organization requires an entirely isolated, clean Supabase project (new Project Ref), execute this structured 7-stage migration.

### Migration Stages Overview

```mermaid
sequenceDiagram
    participant Dev as DevOps Agent
    participant OldDB as Old Supabase (soxsxeubcnmkmilgkhus)
    participant NewDB as New Company Supabase Project
    participant Storage as Supabase Storage
    participant Vercel as Vercel Deployment

    Note over Dev, NewDB: STAGE 1: Schema & DDL Provisioning
    Dev->>NewDB: Apply Extensions (uuid-ossp, pgcrypto, pg_trgm)
    Dev->>NewDB: Apply Custom Enums (Role, ReferralSource, etc.)
    Dev->>NewDB: Apply 61 Tables, Constraints, Indexes & Triggers
    Dev->>NewDB: Apply 26 Stored Procedures (RPCs)

    Note over Dev, NewDB: STAGE 2: Auth Users Migration
    Dev->>OldDB: Extract 18 Users from auth.users (IDs, Hashes, Metadata)
    Dev->>NewDB: Load 18 Users into auth.users (Preserving UUIDs)

    Note over Dev, Storage: STAGE 3: Storage Objects Migration
    Dev->>OldDB: Download 23 files from 'client-docs' and 'documents'
    Dev->>NewDB: Create buckets & Upload 23 files to identical paths

    Note over Dev, NewDB: STAGE 4: Data Import (Topological Sequence)
    Dev->>OldDB: Extract 25 Populated Tables
    Dev->>NewDB: Insert rows in dependency order (user -> customer -> service -> ...)

    Note over Dev, Vercel: STAGE 5: Environment Switch & Verification
    Dev->>Vercel: Update SUPABASE_URL, Keys, DATABASE_URL
    Dev->>Vercel: Trigger Production Build
    Dev->>Vercel: Run 15-Gate End-to-End Verification
```

---

## 4. Rollback & Disaster Recovery Strategy

In accordance with the **Strict Safety Rules**:
1. **Never delete the old Supabase project** (`soxsxeubcnmkmilgkhus`). It must remain live and read-accessible until 100% of production workflows are validated.
2. If any gate in the verification checklist fails during Method B:
   - Revert Vercel environment variables back to `soxsxeubcnmkmilgkhus` keys immediately.
   - Re-deploy Vercel production build (`vercel --prod --scope finfit1`).
   - Zero production data loss will have occurred because the old project remained unmodified.
