# Authentication Migration Guide: GoTrue, User Accounts & OAuth

## 1. Critical Authentication Principles

In Supabase, user authentication is managed by **GoTrue** in the protected `auth` schema (`auth.users`, `auth.identities`, `auth.sessions`, `auth.mfa_factors`), completely decoupled from the application `public."user"` table.

> [!CAUTION]
> Simply copying rows into `public."user"` or `public.customer` does **NOT** migrate user logins.
> Furthermore, each user's `id` UUID in `auth.users` **MUST BE IDENTICAL** to their existing UUID, because foreign keys across `public.customer."userId"` and session lookups strictly depend on matching UUIDs.

---

## 2. Complete Inventory of Active Auth Accounts (18 Users)

| User ID | Email Address | Assigned Role | Auth Provider | Email Confirmed |
|---|---|---|---|---|
| `5b49370c-3763-443a-a4eb-b5ac622d7b50` | `admin@finfit.in` | `ADMIN` | Email | Yes |
| `64b6cba2-3916-451f-808f-6414bdb82219` | `admin@vfinfit.in` | `ADMIN` | Email | Yes |
| `518c3791-ca12-4e7e-880a-06d4338c5153` | `singh.variz19@gmail.com` | `ADMIN` | Google / Email | Yes |
| `7f1ec647-0c74-416f-8703-03b3ff3678b0` | `singh.variz31@gmail.com` | `ADMIN` / `CUSTOMER` | Email | Yes |
| `c5e5f454-617e-4d30-a07c-b500fb91cd44` | `kiosk@vfinfit.in` | `AGENT` (Kiosk) | Email | Yes |
| `627618e4-97e1-41a9-989e-9a2955a3c1aa` | `client@vfinfit.in` | `CUSTOMER` | Email | Yes |
| `8d9a9de7-6d89-4e33-a33b-b2d5b9f7b62a` | `rohit.verma@vfinfit.in` | `CUSTOMER` | Email | Yes |
| `07afc37f-c588-4719-adff-fdffa43e1f0b` | `priya.nair@vfinfit.in` | `CUSTOMER` | Email | Yes |
| `c08dabe0-208c-4f54-8cff-2fee4ee77e84` | `aravind.sharma@vfinfit.in` | `CUSTOMER` | Email | Yes |
| `b810bbda-bd7f-4533-a480-e23d3b771cf3` | `tanishkasingh3122@gmail.com` | `CUSTOMER` | Email | Yes |
| `8aa7d96a-bd30-4e61-b3f8-ee2b3d19023d` | `viraj.jamnal@gmail.com` | `CUSTOMER` | Email | Yes |
| `3d37cd46-3d8a-49da-968c-2320a2e014d9` | `arnav231213@gmail.com` | `CUSTOMER` | Google / Email | Yes |
| `85553787-bcde-4f53-8a95-12661e1e4b45` | `ease.automation.ai@gmail.com` | `CUSTOMER` | Email | Yes |
| `450245a6-4b53-4b89-9d11-7746211f3898` | `24bcs10978@gmail.com` | `CUSTOMER` | Email | Yes |
| `7ae75672-5baf-4ffa-a589-bd14acb8a488` | `singh.vari31@gmail.com` | `CUSTOMER` | Email | Yes |
| `4a9c9d4b-e5e8-4f97-bb8e-73c8f47437ca` | `browser-client-mvgcbkra@vfinfit.invalid` | `CUSTOMER` | Email | Yes |
| `51c829aa-dcae-4b94-a1a9-bfa415cc3010` | `petalslittle00@gmail.com` | `CUSTOMER` | Email | No |
| `edfefa6c-3342-4bfc-b1c8-c2720afbd311` | `vfinfit_workflow_test_...` | `CUSTOMER` | Email | No |

---

## 3. Migration Method Comparison for Auth

### Strategy A: Direct SQL Dump & Restore into `auth.users` *(Preserves All Existing Passwords)*
Because Supabase GoTrue stores standard bcrypt password hashes in `auth.users.encrypted_password`, connecting to the target database directly via SQL allows inserting rows with their existing password hashes and identities:

```sql
-- Direct SQL Migration to target auth.users (Executed via Session Pooler port 5432)
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  '5b49370c-3763-443a-a4eb-b5ac622d7b50',
  'authenticated',
  'authenticated',
  'admin@finfit.in',
  '$2a$10$...[EXISTING_BCRYPT_HASH]...',
  '2026-07-20 21:09:33+00',
  '{"provider":"email","providers":["email"],"role":"ADMIN"}',
  '{"full_name":"VFinFit Admin","name":"VFinFit Admin","role":"ADMIN"}',
  now(),
  now()
);
```

### Strategy B: Admin API Provisioning + Magic Links / Resets
If direct SQL access to the `auth` schema is unavailable in the new project:
1. Provision accounts using the Supabase Admin API (`supabase.auth.admin.createUser`) specifying the exact `id` UUID and metadata.
2. Generate Magic Links or Password Reset links for users:
   ```javascript
   const { data } = await admin.auth.admin.generateLink({
     type: 'magiclink',
     email: user.email
   });
   ```

---

## 4. Google OAuth Configuration Migration

For Google Sign-In (`singh.variz19@gmail.com` and `arnav231213@gmail.com`):
1. In the **Google Cloud Console** (Credentials → OAuth 2.0 Client IDs):
   - Add the new Supabase Auth redirect URI:
     `https://<NEW_PROJECT_REF>.supabase.co/auth/v1/callback`
2. In the **New Supabase Dashboard**:
   - Navigate to **Authentication** → **Providers** → **Google**.
   - Enable Google.
   - Enter your `Client ID` and `Client Secret`.
   - Save configuration.

---

## 5. Auth URL Configuration

In the New Supabase Project Dashboard:
- **Site URL**: `https://www.vfinfit.com`
- **Redirect URLs**:
  - `https://www.vfinfit.com/**`
  - `https://vfinfit.com/**`
  - `http://localhost:3000/**`
  - `http://localhost:5173/**`
