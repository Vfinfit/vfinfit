-- A polymorphic trigger record cannot safely reference a column that is absent
-- from one of its target tables, even inside a CASE branch. Resolve the request
-- reference inside each table-specific branch.
CREATE OR REPLACE FUNCTION portal_private.queue_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE
  recipient_email text;
  recipient_user text;
  event_name text;
  event_key_value text;
  details jsonb;
  title_value text;
  body_value text;
  request_reference text;
BEGIN
  IF TG_TABLE_NAME='service_request' THEN
    IF TG_OP='INSERT' AND NEW.status::text='DRAFT' THEN RETURN NEW; END IF;
    IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
    SELECT c.email,c."userId" INTO recipient_email,recipient_user FROM public.customer c WHERE c.id=NEW."customerId";
    event_name:=CASE WHEN TG_OP='INSERT' OR NEW.status::text='SUBMITTED' THEN 'REQUEST_RECEIVED' ELSE 'REQUEST_STATUS' END;
    event_key_value:=event_name||':'||NEW.id||':'||NEW.status::text||':'||NEW."updatedAt"::text;
    details:=jsonb_build_object('request_id',NEW.id,'status',NEW.status::text,'reason',NEW.status_reason);
    title_value:=CASE WHEN event_name='REQUEST_RECEIVED' THEN 'Application submitted' ELSE 'Application updated' END;
    body_value:='Application '||NEW.id||' is now '||replace(NEW.status::text,'_',' ')||CASE WHEN NEW.status_reason IS NOT NULL THEN ': '||NEW.status_reason ELSE '' END;
    request_reference:=NEW.id;
  ELSIF TG_TABLE_NAME='payment' THEN
    IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW."refundAmount" IS NOT DISTINCT FROM OLD."refundAmount" THEN RETURN NEW; END IF;
    IF NEW.status::text NOT IN ('PENDING','COMPLETED','REFUNDED','PARTIALLY_REFUNDED') THEN RETURN NEW; END IF;
    SELECT c.email,c."userId" INTO recipient_email,recipient_user FROM public.customer c WHERE c.id=NEW."customerId";
    event_name:=CASE WHEN NEW.status::text='COMPLETED' THEN 'PAYMENT_RECEIVED' WHEN NEW.status::text IN ('REFUNDED','PARTIALLY_REFUNDED') THEN 'PAYMENT_REFUNDED' ELSE 'PAYMENT_REQUESTED' END;
    event_key_value:=event_name||':'||NEW.id||':'||coalesce(NEW."refundAmount",0)::text;
    details:=jsonb_build_object('request_id',NEW."serviceRequestId",'payment_id',NEW.id,'status',NEW.status::text,'amount',NEW."totalAmount",'refund',NEW."refundAmount",'currency',NEW.currency);
    title_value:='Payment update';
    body_value:='Your payment record is now '||replace(NEW.status::text,'_',' ');
    request_reference:=NEW."serviceRequestId";
  ELSE
    IF NEW."emailVerified" IS NOT TRUE OR (TG_OP='UPDATE' AND OLD."emailVerified" IS TRUE) THEN RETURN NEW; END IF;
    recipient_email:=NEW.email;
    recipient_user:=NEW.id;
    event_name:='ACCOUNT_VERIFIED';
    event_key_value:=event_name||':'||NEW.id;
    details:=jsonb_build_object('name',NEW.name);
    title_value:='Account verified';
    body_value:='Your VFinFit account is ready.';
    request_reference:=NULL;
  END IF;
  IF recipient_email IS NOT NULL AND recipient_email LIKE '%@%' THEN
    INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload)
    VALUES(event_key_value,event_name,recipient_email,details)
    ON CONFLICT(event_key) DO NOTHING;
  END IF;
  IF recipient_user IS NOT NULL THEN
    INSERT INTO public.portal_notifications(event_key,recipient_user_id,event_type,title,body,request_id)
    VALUES(event_key_value,recipient_user,event_name,title_value,body_value,request_reference)
    ON CONFLICT(event_key) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION portal_private.queue_event() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION portal_private.queue_event() TO service_role;
