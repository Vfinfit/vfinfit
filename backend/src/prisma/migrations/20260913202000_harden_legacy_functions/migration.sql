-- Keep legacy RLS helpers callable without giving browser roles SECURITY DEFINER access.
CREATE OR REPLACE FUNCTION public.app_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  SELECT NULLIF(auth.jwt() -> 'app_metadata' ->> 'role', '');
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  SELECT CASE upper(NULLIF(auth.jwt() -> 'app_metadata' ->> 'role', ''))
    WHEN 'ADMIN' THEN 'ceo'::public.user_role
    WHEN 'EMPLOYEE' THEN 'employee'::public.user_role
    WHEN 'AGENT' THEN 'employee'::public.user_role
    WHEN 'CUSTOMER' THEN 'client'::public.user_role
    ELSE NULL::public.user_role
  END;
$$;

REVOKE ALL ON FUNCTION public.app_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.app_user_role() TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;

ALTER FUNCTION public.enforce_client_role_immutable() SET search_path = pg_catalog, public;
ALTER FUNCTION public.handle_user_employee_sync() SET search_path = pg_catalog, public;
ALTER FUNCTION public.handle_task_assignment_notification() SET search_path = pg_catalog, public;

REVOKE ALL ON FUNCTION public.enforce_client_role_immutable() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_user_employee_sync() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_task_assignment_notification() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_client_role_immutable() TO service_role;
GRANT EXECUTE ON FUNCTION public.handle_user_employee_sync() TO service_role;
GRANT EXECUTE ON FUNCTION public.handle_task_assignment_notification() TO service_role;
