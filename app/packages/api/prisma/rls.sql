-- FinFit RLS Policies
-- Defense-in-depth: even if API is bypassed, DB enforces role from `users` table,
-- NEVER from JWT claims (which are client-writable).

-- Helper: get the stored role for the current Supabase auth user
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT role::text FROM public.users
  WHERE supabase_auth_id = auth.uid()::text
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: get the user id for the current Supabase auth user
CREATE OR REPLACE FUNCTION public.get_user_id()
RETURNS TEXT AS $$
  SELECT id FROM public.users
  WHERE supabase_auth_id = auth.uid()::text
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ═══════════════════════════════════════════════
-- USERS table
-- ═══════════════════════════════════════════════
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Admin sees all, others see themselves
CREATE POLICY users_select ON public.users FOR SELECT USING (
  public.get_user_role() = 'ADMIN'
  OR id = public.get_user_id()
);

-- CRITICAL: Only service_role (backend) can INSERT/UPDATE/DELETE users.
-- This prevents any client from writing their own role.
CREATE POLICY users_insert ON public.users FOR INSERT
  WITH CHECK (false); -- blocked; use service_role bypass

CREATE POLICY users_update ON public.users FOR UPDATE USING (false);
CREATE POLICY users_delete ON public.users FOR DELETE USING (false);

-- ═══════════════════════════════════════════════
-- TASKS table
-- ═══════════════════════════════════════════════
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Admin sees all tasks, agent sees only assigned tasks
CREATE POLICY tasks_select ON public.tasks FOR SELECT USING (
  public.get_user_role() = 'ADMIN'
  OR assigned_to_id = public.get_user_id()
);

CREATE POLICY tasks_insert ON public.tasks FOR INSERT
  WITH CHECK (public.get_user_role() = 'ADMIN');

CREATE POLICY tasks_update ON public.tasks FOR UPDATE USING (
  public.get_user_role() = 'ADMIN'
  OR assigned_to_id = public.get_user_id()
);

CREATE POLICY tasks_delete ON public.tasks FOR DELETE USING (
  public.get_user_role() = 'ADMIN'
);

-- ═══════════════════════════════════════════════
-- CUSTOMERS table
-- ═══════════════════════════════════════════════
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Admin/Agent see all; customer sees own
CREATE POLICY customers_select ON public.customers FOR SELECT USING (
  public.get_user_role() IN ('ADMIN', 'AGENT')
  OR user_id = public.get_user_id()
);

CREATE POLICY customers_modify ON public.customers FOR ALL USING (
  public.get_user_role() IN ('ADMIN', 'AGENT')
);

-- ═══════════════════════════════════════════════
-- INVOICES table
-- ═══════════════════════════════════════════════
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY invoices_select ON public.invoices FOR SELECT USING (
  public.get_user_role() IN ('ADMIN', 'AGENT')
  OR customer_id IN (
    SELECT id FROM public.customers WHERE user_id = public.get_user_id()
  )
);

CREATE POLICY invoices_modify ON public.invoices FOR ALL USING (
  public.get_user_role() IN ('ADMIN', 'AGENT')
);

-- ═══════════════════════════════════════════════
-- DOCUMENTS table
-- ═══════════════════════════════════════════════
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY documents_select ON public.documents FOR SELECT USING (
  public.get_user_role() IN ('ADMIN', 'AGENT')
  OR customer_id IN (
    SELECT id FROM public.customers WHERE user_id = public.get_user_id()
  )
);

-- Customers can upload (insert), admin/agent can do anything
CREATE POLICY documents_insert ON public.documents FOR INSERT
  WITH CHECK (
    public.get_user_role() IN ('ADMIN', 'AGENT')
    OR customer_id IN (
      SELECT id FROM public.customers WHERE user_id = public.get_user_id()
    )
  );

CREATE POLICY documents_update ON public.documents FOR UPDATE USING (
  public.get_user_role() IN ('ADMIN', 'AGENT')
);

-- ═══════════════════════════════════════════════
-- NOTIFICATIONS table
-- ═══════════════════════════════════════════════
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY notifications_select ON public.notifications FOR SELECT USING (
  user_id = public.get_user_id()
);

CREATE POLICY notifications_update ON public.notifications FOR UPDATE USING (
  user_id = public.get_user_id()
);

-- ═══════════════════════════════════════════════
-- SERVICE_REQUESTS table
-- ═══════════════════════════════════════════════
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY sr_select ON public.service_requests FOR SELECT USING (
  public.get_user_role() IN ('ADMIN', 'AGENT')
  OR customer_id IN (
    SELECT id FROM public.customers WHERE user_id = public.get_user_id()
  )
);

CREATE POLICY sr_insert ON public.service_requests FOR INSERT
  WITH CHECK (true); -- public submissions allowed (creates pending customer stub via API)

CREATE POLICY sr_update ON public.service_requests FOR UPDATE USING (
  public.get_user_role() IN ('ADMIN', 'AGENT')
);

-- ═══════════════════════════════════════════════
-- AUDIT_LOGS table: append-only, admin-read-only
-- ═══════════════════════════════════════════════
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_select ON public.audit_logs FOR SELECT USING (
  public.get_user_role() = 'ADMIN'
);

-- Insert only via service_role (backend)
CREATE POLICY audit_insert ON public.audit_logs FOR INSERT WITH CHECK (false);
CREATE POLICY audit_update ON public.audit_logs FOR UPDATE USING (false);
CREATE POLICY audit_delete ON public.audit_logs FOR DELETE USING (false);
