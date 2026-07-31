-- ── Migration: Harden RLS Policies & Revoke Public RPC Execution ──────────
--
-- Supersedes two earlier drafts of this file, both of which were unsafe to
-- apply:
--
--   1. The first draft dropped policies by guessed names ("anyone can insert
--      service_request" etc.) that do not exist, and referenced a
--      public.service_requests relation that does not exist either. It would
--      have aborted on its first statement; had that line been removed, the
--      permissive WITH CHECK (true) policies would have survived alongside
--      the new restrictive ones. Permissive policies for the same command are
--      OR'd, so `true` would still have won — a silent no-op.
--
--   2. The second draft fixed the names but referenced public.offer.active.
--      That column is "isActive" (Prisma camelCase), so the migration aborted
--      and rolled back. It also required auth.uid() IS NOT NULL on every new
--      INSERT policy, which would have killed public client intake: the
--      "Apply Now" form (apps/web/index.html:761-816) writes customer,
--      service_request, payment, service_request_document and
--      document_field_value rows as anon, before any account exists.
--
-- The gap the WITH CHECK (true) policies actually left is not that anon can
-- insert — public submission is a deliberate product requirement. It is that
-- nothing constrained the *parent* ids, so anyone holding the anon key could
-- attach documents and field values to another customer's filing. These
-- policies keep anonymous submission working and constrain the parent chain
-- instead: the customer row a submission hangs off must be unclaimed
-- (userId IS NULL — a fresh pre-registration, later linked by
-- linkPendingCustomers) or already owned by the caller.
--
-- Walking that chain requires SECURITY DEFINER. anon has no SELECT policy on
-- customer or service_request, and RLS applies to subqueries inside policy
-- expressions too — a plain EXISTS would evaluate to false and deny every
-- submission. The helpers live in a `private` schema rather than `public` so
-- PostgREST does not expose them at /rest/v1/rpc/, which would otherwise hand
-- anon an oracle for probing whether a given customer UUID is still
-- unclaimed.

-- ── Helper schema ─────────────────────────────────────────────────────────
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO anon, authenticated;

CREATE OR REPLACE FUNCTION private.customer_writable(cid text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.customer c
    WHERE c.id = cid
      AND (c."userId" IS NULL OR c."userId" = (auth.uid())::text)
  )
$$;

CREATE OR REPLACE FUNCTION private.service_request_writable(srid text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.service_request sr
    JOIN public.customer c ON c.id = sr."customerId"
    WHERE sr.id = srid
      AND (c."userId" IS NULL OR c."userId" = (auth.uid())::text)
  )
$$;

CREATE OR REPLACE FUNCTION private.request_document_writable(srdid text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.service_request_document srd
    JOIN public.service_request sr ON sr.id = srd."serviceRequestId"
    JOIN public.customer c ON c.id = sr."customerId"
    WHERE srd.id = srdid
      AND (c."userId" IS NULL OR c."userId" = (auth.uid())::text)
  )
$$;

REVOKE EXECUTE ON FUNCTION private.customer_writable(text)         FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION private.service_request_writable(text)  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION private.request_document_writable(text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION private.customer_writable(text)         TO anon, authenticated;
GRANT  EXECUTE ON FUNCTION private.service_request_writable(text)  TO anon, authenticated;
GRANT  EXECUTE ON FUNCTION private.request_document_writable(text) TO anon, authenticated;

-- ── 1. Replace the WITH CHECK (true) submission policies ──────────────────
-- app_user_role() returns NULL for anon, so the staff branch evaluates to
-- NULL and the OR falls back to the chain check. Staff keep unrestricted
-- insert (the admin "Generate Invoice" flow in api.js:940-962 creates
-- service_request + payment rows for arbitrary customers).

DROP POLICY IF EXISTS "anyone can submit a service request" ON public.service_request;
DROP POLICY IF EXISTS "authenticated customer insert service_request" ON public.service_request;
DROP POLICY IF EXISTS "submit service_request for own or unclaimed customer" ON public.service_request;
CREATE POLICY "submit service_request for own or unclaimed customer" ON public.service_request
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    private.customer_writable(service_request."customerId")
    OR public.app_user_role() IN ('ADMIN', 'AGENT')
  );

DROP POLICY IF EXISTS "anyone can attach submitted documents" ON public.service_request_document;
DROP POLICY IF EXISTS "customer or staff insert service_request_document" ON public.service_request_document;
DROP POLICY IF EXISTS "attach document to own or unclaimed request" ON public.service_request_document;
CREATE POLICY "attach document to own or unclaimed request" ON public.service_request_document
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    private.service_request_writable(service_request_document."serviceRequestId")
    OR public.app_user_role() IN ('ADMIN', 'AGENT')
  );

DROP POLICY IF EXISTS "anyone can attach document field values" ON public.document_field_value;
DROP POLICY IF EXISTS "customer or staff insert document_field_value" ON public.document_field_value;
DROP POLICY IF EXISTS "attach field value to own or unclaimed document" ON public.document_field_value;
CREATE POLICY "attach field value to own or unclaimed document" ON public.document_field_value
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    private.request_document_writable(document_field_value."serviceRequestDocumentId")
    OR public.app_user_role() IN ('ADMIN', 'AGENT')
  );

-- payment carried the same defect in a milder form: the existing policy
-- checked status = 'PENDING' but never constrained customerId, so anon could
-- attach a payment row to another customer's filing. Same chain check.
DROP POLICY IF EXISTS "anyone can create a pending payment placeholder" ON public.payment;
DROP POLICY IF EXISTS "create pending payment for own or unclaimed customer" ON public.payment;
CREATE POLICY "create pending payment for own or unclaimed customer" ON public.payment
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'PENDING'::"PaymentStatus"
    AND (
      private.customer_writable(payment."customerId")
      OR public.app_user_role() IN ('ADMIN', 'AGENT')
    )
  );

-- ── 2. Convert the last two dead app_metadata policies ────────────────────
-- The 2026-07-29 migration converted user/customer/payment/service_request to
-- app_user_role() but missed these two, so admin reads on both have been
-- silently returning empty from the browser.

DROP POLICY IF EXISTS "admin full access service_request_document" ON public.service_request_document;
CREATE POLICY "admin full access service_request_document" ON public.service_request_document
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

DROP POLICY IF EXISTS "admin full access document_field_value" ON public.document_field_value;
CREATE POLICY "admin full access document_field_value" ON public.document_field_value
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

-- ── 3. Policies for the remaining browser-queried tables ──────────────────
-- kiosk, lead, commission and offer were RLS-on with zero policies, i.e.
-- silent deny-all. Every client query against them returned an empty set with
-- no error — which is why captureAgentLoginLocation (index.html:1145) has
-- never once written an agent's login coordinates.
--
-- The other 17 policy-less tables (account, agent_wallet, audit_log,
-- commission_rule, invoices, payment_dispute, service_deliverable,
-- service_document, service_pricing, service_pricing_offer,
-- service_pricing_tax, session, tax, verification, wallet_transaction,
-- withdrawal_request, collab_requests) are never queried from the browser —
-- they are reached only through the backend API, where Prisma bypasses RLS.
-- Deny-all is the correct posture there; leaving them alone is deliberate.

DROP POLICY IF EXISTS "admin full access kiosk" ON public.kiosk;
CREATE POLICY "admin full access kiosk" ON public.kiosk
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

DROP POLICY IF EXISTS "agent read kiosk" ON public.kiosk;
CREATE POLICY "agent read kiosk" ON public.kiosk
  FOR SELECT USING (public.app_user_role() = 'AGENT');

DROP POLICY IF EXISTS "agent update own kiosk" ON public.kiosk;
CREATE POLICY "agent update own kiosk" ON public.kiosk
  FOR UPDATE USING (
    public.app_user_role() = 'AGENT' AND "agentId" = (auth.uid())::text
  )
  WITH CHECK (
    public.app_user_role() = 'AGENT' AND "agentId" = (auth.uid())::text
  );

DROP POLICY IF EXISTS "admin full access lead" ON public.lead;
CREATE POLICY "admin full access lead" ON public.lead
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

DROP POLICY IF EXISTS "agent read lead" ON public.lead;
CREATE POLICY "agent read lead" ON public.lead
  FOR SELECT USING (public.app_user_role() = 'AGENT');

DROP POLICY IF EXISTS "admin full access commission" ON public.commission;
CREATE POLICY "admin full access commission" ON public.commission
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

DROP POLICY IF EXISTS "agent read own commission" ON public.commission;
CREATE POLICY "agent read own commission" ON public.commission
  FOR SELECT USING (
    public.app_user_role() = 'AGENT' AND "agentId" = (auth.uid())::text
  );

DROP POLICY IF EXISTS "admin full access offer" ON public.offer;
CREATE POLICY "admin full access offer" ON public.offer
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

-- service and document_type each had only a `USING (true)` SELECT policy, so
-- the admin catalogue screens could read them but every write was denied —
-- silently, because api.js swallowed the error and substituted mock rows.
-- Reads stay public (the marketplace lists services to anonymous visitors);
-- writes are ADMIN-only.
DROP POLICY IF EXISTS "admin full access service" ON public.service;
CREATE POLICY "admin full access service" ON public.service
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

DROP POLICY IF EXISTS "admin full access document_type" ON public.document_type;
CREATE POLICY "admin full access document_type" ON public.document_type
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

-- Column is "isActive", not "active" — the earlier draft aborted here.
DROP POLICY IF EXISTS "everyone read active offer" ON public.offer;
CREATE POLICY "everyone read active offer" ON public.offer
  FOR SELECT USING (
    "isActive" = true OR public.app_user_role() IN ('ADMIN', 'AGENT')
  );

-- ── 4. Revoke public execution of the trigger functions ───────────────────
-- Neither is exploitable today — PostgreSQL refuses to invoke a
-- `returns trigger` function directly ("trigger functions can only be called
-- as triggers") — but neither has any business on the public API surface.
-- Revoking EXECUTE does not affect trigger firing, which is not privilege
-- checked per row. app_user_role() is deliberately left granted: policy
-- expressions evaluate as the calling role and would otherwise fail closed
-- for every user.

REVOKE EXECUTE ON FUNCTION public.enforce_client_role_immutable() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_new_user_webhook() FROM anon, authenticated;
