# Environment Variable Migration Guide

This document identifies all Supabase-related environment variables across the vFINFIT architecture and details the exact procedure for updating them on Vercel and local environments during migration.

> [!IMPORTANT]
> In compliance with strict security guardrails, actual secret values are not displayed in this documentation. Refer to your target Supabase Dashboard (**Project Settings** → **API** & **Database**) for target credentials.

---

## 1. Supabase Environment Variables Inventory

| Variable Name | Required Scope | Consumption Layer | Security Classification |
|---|---|---|---|
| `SUPABASE_URL` | Production, Preview, Local | Frontend (`website`), API (`api/*`), Backend (`backend/*`), Mobile (`apps/*`) | Public API Endpoint |
| `SUPABASE_ANON_KEY` | Production, Preview, Local | Frontend client-side JS (`supabaseAuth.js`, `dashboard.html`, `portal.html`) | Public / Browser Key (RLS Enforced) |
| `SUPABASE_SECRET_KEY` | Production, Preview, Local | Backend Server (`ai-agent/server`), Cashfree Webhook Handler | **Sensitive Secret** (Bypasses RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview, Local | Serverless APIs (`api/*`), Admin portal, background crons | **Sensitive Secret** (Bypasses RLS) |
| `SUPABASE_SERVICE_KEY` | Production, Preview, Local | Legacy scripts, Prisma admin seeds, DB maintenance | **Sensitive Secret** (Bypasses RLS) |
| `DATABASE_URL` | Production, Preview, Local | Transaction connection pooler (Port 6543) used by Prisma client | **Sensitive Connection String** |
| `DIRECT_URL` | Production, Preview, Local | Session connection pooler (Port 5432) used by Prisma migrations | **Sensitive Connection String** |

---

## 2. Where Variables Are Consumed in the Codebase

1. **Frontend Static Assets (`website/src/services/supabaseAuth.js`, `website/dist/js/supabase-auth.js`)**:
   - `SUPABASE_URL` and `SUPABASE_ANON_KEY` are read during Vite bundling (`npm run build`).
   - When switching to a new Supabase project, a fresh Vercel build (`vercel --prod`) is mandatory to embed the new public keys into the client bundle.

2. **Serverless APIs (`api/portal.js`, `api/tax-news.js`, `api/notification-jobs.js`)**:
   - Reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` via `process.env`.
   - Changes in Vercel project environment settings take effect immediately upon the subsequent deployment.

3. **Backend & Prisma Services (`backend/src/src/lib/config/env.ts`, `prisma.config.ts`)**:
   - Connects to PostgreSQL via `DATABASE_URL` (runtime pooler) and `DIRECT_URL` (migration pooler).

---

## 3. Updating Vercel Environment Variables (`finfit1/finfit`)

To update the variables on the new corporate Vercel project using the Vercel CLI:

```bash
# 1. Update SUPABASE_URL
npx vercel env rm SUPABASE_URL production,preview --scope finfit1 --yes
echo "https://<NEW_PROJECT_REF>.supabase.co" | npx vercel env add SUPABASE_URL production,preview --scope finfit1 --yes

# 2. Update SUPABASE_ANON_KEY
npx vercel env rm SUPABASE_ANON_KEY production,preview --scope finfit1 --yes
echo "<NEW_ANON_KEY>" | npx vercel env add SUPABASE_ANON_KEY production,preview --scope finfit1 --yes

# 3. Update SUPABASE_SERVICE_ROLE_KEY & SUPABASE_SECRET_KEY
npx vercel env rm SUPABASE_SERVICE_ROLE_KEY production,preview --scope finfit1 --yes
echo "<NEW_SERVICE_ROLE_KEY>" | npx vercel env add SUPABASE_SERVICE_ROLE_KEY production,preview --scope finfit1 --yes

npx vercel env rm SUPABASE_SECRET_KEY production,preview --scope finfit1 --yes
echo "<NEW_SERVICE_ROLE_KEY>" | npx vercel env add SUPABASE_SECRET_KEY production,preview --scope finfit1 --yes

# 4. Update DATABASE_URL & DIRECT_URL
npx vercel env rm DATABASE_URL production,preview --scope finfit1 --yes
echo "<NEW_POOLED_CONNECTION_STRING_PORT_6543>" | npx vercel env add DATABASE_URL production,preview --scope finfit1 --yes

npx vercel env rm DIRECT_URL production,preview --scope finfit1 --yes
echo "<NEW_SESSION_CONNECTION_STRING_PORT_5432>" | npx vercel env add DIRECT_URL production,preview --scope finfit1 --yes
```

---

## 4. Local Environment Synchronization

Update the local `.env` file in the workspace root:

```ini
SUPABASE_URL="https://<NEW_PROJECT_REF>.supabase.co"
SUPABASE_ANON_KEY="<NEW_ANON_KEY>"
SUPABASE_SECRET_KEY="<NEW_SERVICE_ROLE_KEY>"
SUPABASE_SERVICE_ROLE_KEY="<NEW_SERVICE_ROLE_KEY>"
SUPABASE_SERVICE_KEY="<NEW_SERVICE_ROLE_KEY>"
DATABASE_URL="postgres://postgres.<NEW_PROJECT_REF>:[PASSWORD]@<NEW_POOLER_HOST>:6543/postgres?sslmode=require&supa=base-pooler.x"
DIRECT_URL="postgres://postgres.<NEW_PROJECT_REF>:[PASSWORD]@<NEW_POOLER_HOST>:5432/postgres?sslmode=require"
```
