CREATE OR REPLACE FUNCTION public.portal_active_session(
  session_id uuid,
  user_id uuid,
  issued_at timestamptz DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  claims jsonb := coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb;
BEGIN
  IF claims->>'role' IS DISTINCT FROM 'service_role' THEN
    RETURN false;
  END IF;

  IF session_id IS NULL OR user_id IS NULL OR issued_at IS NULL THEN
    RETURN false;
  END IF;

  RETURN NOT EXISTS (
    SELECT 1
    FROM public.portal_session_revocations revocation
    WHERE revocation.user_id = user_id::text
      AND issued_at <= revocation.revoked_before
  );
END;
$$;

REVOKE ALL ON FUNCTION public.portal_active_session(uuid, uuid, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.portal_active_session(uuid, uuid, timestamptz) TO service_role;
