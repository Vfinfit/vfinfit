-- Resend can report delivery before the worker stores its provider message ID.
-- Persist the event immediately, return success to the provider, and reconcile
-- it when the acceptance update reaches the outbox row.
CREATE OR REPLACE FUNCTION public.portal_email_event(event_id text,message_id text,event_status text) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog,public AS $$
DECLARE job_id uuid;
BEGIN
  IF event_status NOT IN ('delivered','bounced','complained','failed') THEN RAISE EXCEPTION 'Invalid event'; END IF;
  INSERT INTO public.portal_email_events(id,message_id,status)
  VALUES(event_id,message_id,event_status)
  ON CONFLICT(id) DO NOTHING;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT id INTO job_id FROM public.portal_email_outbox WHERE provider_message_id=message_id FOR UPDATE;
  IF job_id IS NULL THEN RETURN; END IF;
  UPDATE public.portal_email_outbox SET status=event_status WHERE id=job_id
  AND (status IN ('sending','accepted') OR (status='delivered' AND event_status IN ('bounced','complained')));
END $$;
REVOKE ALL ON FUNCTION public.portal_email_event(text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_email_event(text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION portal_private.reconcile_email_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE event_status text;
BEGIN
  IF NEW.provider_message_id IS NULL OR NEW.provider_message_id IS NOT DISTINCT FROM OLD.provider_message_id THEN RETURN NEW; END IF;
  SELECT status INTO event_status
  FROM public.portal_email_events
  WHERE message_id=NEW.provider_message_id
  ORDER BY created_at DESC
  LIMIT 1;
  IF event_status IS NOT NULL AND
     (NEW.status IN ('sending','accepted') OR (NEW.status='delivered' AND event_status IN ('bounced','complained'))) THEN
    NEW.status:=event_status;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION portal_private.reconcile_email_event() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION portal_private.reconcile_email_event() TO service_role;

DROP TRIGGER IF EXISTS portal_reconcile_early_email_event ON public.portal_email_outbox;
CREATE TRIGGER portal_reconcile_early_email_event
BEFORE UPDATE OF provider_message_id ON public.portal_email_outbox
FOR EACH ROW EXECUTE FUNCTION portal_private.reconcile_email_event();
