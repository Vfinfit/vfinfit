-- ── Migration: Harden RLS Policies & Revoke Public RPC Execution ──────────

-- 1. CRITICAL 10 FIX: Replace WITH CHECK (true) policies on submission tables
-- service_request: Customer can insert request if customerId is linked to auth.uid()
DROP POLICY IF EXISTS sr_insert ON public.service_requests;
DROP POLICY IF EXISTS "anyone can insert service_request" ON public.service_request;
CREATE POLICY "authenticated customer insert service_request" ON public.service_request
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND (
      EXISTS (
        SELECT 1 FROM public.customer c
        WHERE c.id = service_request."customerId"
        AND c."userId" = (auth.uid())::text
      )
      OR public.app_user_role() IN ('ADMIN', 'AGENT')
    )
  );

-- service_request_document: Customer or Staff can insert document for request they own
DROP POLICY IF EXISTS "anyone can insert service_request_document" ON public.service_request_document;
CREATE POLICY "customer or staff insert service_request_document" ON public.service_request_document
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND (
      EXISTS (
        SELECT 1 FROM public.service_request sr
        JOIN public.customer c ON c.id = sr."customerId"
        WHERE sr.id = service_request_document."serviceRequestId"
        AND c."userId" = (auth.uid())::text
      )
      OR public.app_user_role() IN ('ADMIN', 'AGENT')
    )
  );

-- document_field_value: Customer or Staff can insert field values for their documents
DROP POLICY IF EXISTS "anyone can insert document_field_value" ON public.document_field_value;
CREATE POLICY "customer or staff insert document_field_value" ON public.document_field_value
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND (
      EXISTS (
        SELECT 1 FROM public.service_request_document srd
        JOIN public.service_request sr ON sr.id = srd."serviceRequestId"
        JOIN public.customer c ON c.id = sr."customerId"
        WHERE srd.id = document_field_value."serviceRequestDocumentId"
        AND c."userId" = (auth.uid())::text
      )
      OR public.app_user_role() IN ('ADMIN', 'AGENT')
    )
  );

-- 2. HIGH 11 FIX: Add RLS policies for browser-queried tables
-- kiosk table: Allow AGENT to update own row (e.g. login geolocation), ADMIN full access, AGENT read access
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

-- lead table: ADMIN full access, AGENT select access
DROP POLICY IF EXISTS "admin full access lead" ON public.lead;
CREATE POLICY "admin full access lead" ON public.lead
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

DROP POLICY IF EXISTS "agent read lead" ON public.lead;
CREATE POLICY "agent read lead" ON public.lead
  FOR SELECT USING (public.app_user_role() = 'AGENT');

-- commission table: ADMIN full access, AGENT read own commissions
DROP POLICY IF EXISTS "admin full access commission" ON public.commission;
CREATE POLICY "admin full access commission" ON public.commission
  FOR ALL USING (public.app_user_role() = 'ADMIN')
  WITH CHECK (public.app_user_role() = 'ADMIN');

-- 3. MEDIUM 13 FIX: Revoke public execution of trigger & helper functions
REVOKE EXECUTE ON FUNCTION public.enforce_client_role_immutable() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_new_user_webhook() FROM anon, authenticated;
