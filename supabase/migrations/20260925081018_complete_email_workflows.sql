-- Make every lifecycle transition produce one authoritative, contextual email.
-- Invoice issuance already tells the client that payment is required, so the
-- internal PAYMENT_PENDING status transition is intentionally not emailed.

CREATE OR REPLACE FUNCTION portal_private.queue_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  recipient_email text;
  customer_name text;
  customer_phone text;
  service_name text;
  event_name text;
  v_event_key text;
  details jsonb;
BEGIN
  IF TG_TABLE_NAME='service_request' THEN
    IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
    SELECT c.email,c.name,c.phone,s.name
      INTO recipient_email,customer_name,customer_phone,service_name
      FROM public.customer c LEFT JOIN public.service s ON s.id=NEW."serviceId"
      WHERE c.id=NEW."customerId";
    IF NEW.status::text='PAYMENT_PENDING' THEN RETURN NEW; END IF;
    event_name := CASE WHEN TG_OP='INSERT' THEN 'REQUEST_RECEIVED' ELSE 'REQUEST_STATUS' END;
    v_event_key := event_name||':'||NEW.id||':'||NEW.status::text||':'||NEW."updatedAt"::text;
    details := jsonb_build_object(
      'request_id',NEW.id,'status',NEW.status::text,
      'status_reason',coalesce(NEW.status_reason,''),
      'service_name',coalesce(service_name,'Professional service'),
      'customer_name',coalesce(customer_name,''),'phone',coalesce(customer_phone,'')
    );
  ELSIF TG_TABLE_NAME='payment' THEN
    IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW."refundAmount" IS NOT DISTINCT FROM OLD."refundAmount" THEN RETURN NEW; END IF;
    IF NEW.status::text NOT IN ('PENDING','COMPLETED','REFUNDED','PARTIALLY_REFUNDED') THEN RETURN NEW; END IF;
    SELECT c.email,c.name,c.phone,s.name
      INTO recipient_email,customer_name,customer_phone,service_name
      FROM public.customer c
      LEFT JOIN public.service_request sr ON sr.id=NEW."serviceRequestId"
      LEFT JOIN public.service s ON s.id=sr."serviceId"
      WHERE c.id=NEW."customerId";
    event_name := CASE WHEN NEW.status::text='COMPLETED' THEN 'PAYMENT_RECEIVED' WHEN NEW.status::text IN ('REFUNDED','PARTIALLY_REFUNDED') THEN 'PAYMENT_REFUNDED' ELSE 'PAYMENT_REQUESTED' END;
    v_event_key := event_name||':'||NEW.id||':'||coalesce(NEW."refundAmount",0)::text;
    details := jsonb_build_object(
      'request_id',NEW."serviceRequestId",'payment_id',NEW.id,'status',NEW.status::text,
      'amount',NEW."totalAmount",'refund',NEW."refundAmount",'currency',NEW.currency,
      'service_name',coalesce(service_name,'Professional service'),
      'customer_name',coalesce(customer_name,''),'phone',coalesce(customer_phone,'')
    );
  ELSE
    IF NEW."emailVerified" IS NOT TRUE THEN RETURN NEW; END IF;
    IF TG_OP='UPDATE' AND OLD."emailVerified" IS TRUE THEN RETURN NEW; END IF;
    recipient_email:=NEW.email; customer_name:=NEW.name; event_name:='ACCOUNT_VERIFIED'; v_event_key:='ACCOUNT_VERIFIED:'||NEW.id;
    details:=jsonb_build_object('name',coalesce(NEW.name,''),'customer_name',coalesce(NEW.name,''));
  END IF;
  IF recipient_email IS NOT NULL AND recipient_email LIKE '%@%' THEN
    INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload)
    VALUES(v_event_key,event_name,recipient_email,details) ON CONFLICT(event_key) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

-- The status trigger above owns the completion email. Keep the portal alert,
-- but remove the second explicit email that previously caused duplicates.
CREATE OR REPLACE FUNCTION portal_private.complete_delivered_application() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE application public.service_request; unpaid boolean;
BEGIN
  SELECT * INTO application FROM public.service_request WHERE id=NEW."serviceRequestId" FOR UPDATE;
  SELECT EXISTS(SELECT 1 FROM public.billing_invoices i WHERE i.request_id=application.id
    AND i.total_minor>(SELECT coalesce(sum(r.amount_minor),0) FROM public.billing_receipts r WHERE r.invoice_id=i.id)) INTO unpaid;
  IF application.status::text='PROCESSING' AND NOT unpaid THEN
    UPDATE public.service_request SET status='COMPLETED',status_reason='Final document delivered to client vault',"updatedAt"=now() WHERE id=application.id;
    INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason)
      VALUES(application.id,NEW."uploadedBy",'PROCESSING','COMPLETED','Final document delivered to client vault');
    INSERT INTO public.portal_notifications(event_key,recipient_user_id,event_type,title,body,request_id)
    SELECT 'APPLICATION_COMPLETED:'||application.id,c."userId",'APPLICATION_COMPLETED','Service completed','Your completed service document is available in the Deliverables Vault.',application.id
    FROM public.customer c WHERE c.id=application."customerId" AND c."userId" IS NOT NULL ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
