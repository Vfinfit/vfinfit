CREATE OR REPLACE FUNCTION public.portal_update_client_profile(
  actor_user_id text,
  display_name text,
  phone_number text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  clean_name text := btrim(display_name);
  clean_phone text := nullif(btrim(phone_number), '');
  account public."user";
  client public.customer;
BEGIN
  IF length(clean_name) < 2 OR length(clean_name) > 120 THEN
    RAISE EXCEPTION 'Name must be between 2 and 120 characters';
  END IF;
  IF clean_phone IS NOT NULL AND (length(clean_phone) > 25 OR clean_phone !~ '^[0-9+() -]{7,25}$') THEN
    RAISE EXCEPTION 'Enter a valid phone number';
  END IF;

  SELECT * INTO account FROM public."user"
    WHERE id = actor_user_id AND role::text = 'CUSTOMER' AND status = 'ACTIVE'
    FOR UPDATE;
  IF account.id IS NULL THEN RAISE EXCEPTION 'Active customer account required'; END IF;

  UPDATE public."user"
    SET name = clean_name, phone = clean_phone, "updatedAt" = now()
    WHERE id = actor_user_id
    RETURNING * INTO account;
  UPDATE public.customer
    SET name = clean_name, phone = clean_phone, "updatedAt" = now()
    WHERE "userId" = actor_user_id
    RETURNING * INTO client;
  IF client.id IS NULL THEN RAISE EXCEPTION 'Customer profile not found'; END IF;

  RETURN jsonb_build_object(
    'success', true,
    'user', jsonb_build_object('id', account.id, 'name', account.name, 'email', account.email, 'phone', account.phone, 'role', account.role),
    'customer', to_jsonb(client)
  );
END $$;

REVOKE ALL ON FUNCTION public.portal_update_client_profile(text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.portal_update_client_profile(text,text,text) TO service_role;
