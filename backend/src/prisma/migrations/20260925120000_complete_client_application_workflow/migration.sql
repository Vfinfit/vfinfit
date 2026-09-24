-- Complete the client application lifecycle in one authoritative database transaction.
-- Approval creates the payable invoice from the active service price, successful
-- payment opens processing immediately, and the first final deliverable closes
-- the application for the client.

CREATE OR REPLACE FUNCTION public.portal_approve_request(p_request_id text, p_actor_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE
  item public.service_request;
  client public.customer;
  service_item public.service;
  pricing public.service_pricing;
  invoice public.billing_invoices;
  invoice_json jsonb;
  invoice_id uuid;
  amount_minor bigint;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public."user" WHERE id=p_actor_id AND role::text='ADMIN' AND status='ACTIVE') THEN
    RAISE EXCEPTION 'Administrator required';
  END IF;
  SELECT * INTO item FROM public.service_request WHERE id=p_request_id FOR UPDATE;
  IF item.id IS NULL THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF item.status::text NOT IN ('SUBMITTED','PENDING') THEN RAISE EXCEPTION 'Only an intake application can be approved'; END IF;
  IF item.approved_at IS NOT NULL THEN
    SELECT * INTO invoice FROM public.billing_invoices WHERE request_id=p_request_id ORDER BY created_at DESC LIMIT 1;
    RETURN jsonb_build_object('request',to_jsonb(item),'invoice',to_jsonb(invoice));
  END IF;

  SELECT * INTO client FROM public.customer WHERE id=item."customerId";
  SELECT * INTO service_item FROM public.service WHERE id=item."serviceId";
  SELECT * INTO pricing FROM public.service_pricing
    WHERE "serviceId"=item."serviceId" AND "isActive"=true
      AND ("validFrom" IS NULL OR "validFrom"<=now())
      AND ("validTo" IS NULL OR "validTo">=now())
    ORDER BY "createdAt" DESC LIMIT 1;
  IF pricing.id IS NULL THEN RAISE EXCEPTION 'No active price is configured for this service'; END IF;
  amount_minor := round((pricing."basePrice"::numeric) * 100)::bigint;
  IF amount_minor <= 0 THEN RAISE EXCEPTION 'The service price must be greater than zero'; END IF;

  UPDATE public.service_request SET approved_at=now(),"updatedAt"=now() WHERE id=p_request_id RETURNING * INTO item;
  INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason)
    VALUES(p_request_id,p_actor_id,item.status::text,item.status::text,'Application approved; invoice generated automatically');

  invoice_id := gen_random_uuid();
  SELECT public.portal_issue_invoice(invoice_id,p_request_id,p_actor_id,jsonb_build_object(
    'items',jsonb_build_array(jsonb_build_object('description',coalesce(service_item.name,'Professional service'),'quantity',1,'unit_minor',amount_minor)),
    'subtotal_minor',amount_minor,'discount_minor',0,'tax_minor',0,'total_minor',amount_minor,'tax_bps',0,'coupon_code',NULL
  ))::jsonb INTO invoice_json;
  SELECT * INTO item FROM public.service_request WHERE id=p_request_id;
  IF client."userId" IS NOT NULL THEN
    INSERT INTO public.portal_notifications(event_key,recipient_user_id,event_type,title,body,request_id)
    VALUES('APPLICATION_APPROVED:'||p_request_id,client."userId",'APPLICATION_APPROVED','Application approved',
      'Your application is approved. Invoice '||(invoice_json->>'number')||' is ready for payment.',p_request_id)
    ON CONFLICT DO NOTHING;
  END IF;
  IF client.email IS NOT NULL THEN
    INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload)
    VALUES('APPLICATION_APPROVED:'||p_request_id,'REQUEST_STATUS',client.email,
      jsonb_build_object('request_id',p_request_id,'status','APPROVED','service_name',service_item.name,'invoice_number',invoice_json->>'number'))
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN jsonb_build_object('request',to_jsonb(item),'invoice',invoice_json);
END $$;
REVOKE ALL ON FUNCTION public.portal_approve_request(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_approve_request(text,text) TO service_role;

CREATE OR REPLACE FUNCTION portal_private.advance_paid_application() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE application public.service_request; invoice public.billing_invoices; paid bigint;
BEGIN
  SELECT * INTO invoice FROM public.billing_invoices WHERE id=NEW.invoice_id;
  SELECT * INTO application FROM public.service_request WHERE id=invoice.request_id FOR UPDATE;
  SELECT coalesce(sum(amount_minor),0) INTO paid FROM public.billing_receipts WHERE invoice_id=invoice.id;
  IF application.approved_at IS NOT NULL AND paid>=invoice.total_minor AND application.status::text='PAYMENT_PENDING'
     AND NOT EXISTS(SELECT 1 FROM public.billing_invoices i WHERE i.request_id=application.id
       AND i.total_minor>(SELECT coalesce(sum(r.amount_minor),0) FROM public.billing_receipts r WHERE r.invoice_id=i.id)) THEN
    UPDATE public.service_request SET status='PROCESSING',review_started_at=coalesce(review_started_at,now()),status_reason='Invoice paid; processing started',"updatedAt"=now() WHERE id=application.id;
    INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason)
      VALUES(application.id,NEW.actor_id,'PAYMENT_PENDING','PROCESSING','Invoice paid in full; processing started');
  END IF;
  RETURN NEW;
END $$;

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
    IF EXISTS (SELECT 1 FROM public.customer c WHERE c.id=application."customerId" AND c."userId" IS NOT NULL) THEN
      INSERT INTO public.portal_notifications(event_key,recipient_user_id,event_type,title,body,request_id)
      SELECT 'APPLICATION_COMPLETED:'||application.id,c."userId",'APPLICATION_COMPLETED','Service completed','Your completed service document is available in the Deliverables Vault.',application.id
      FROM public.customer c WHERE c.id=application."customerId" ON CONFLICT DO NOTHING;
    END IF;
    INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload)
    SELECT 'APPLICATION_COMPLETED:'||application.id,'REQUEST_STATUS',c.email,
      jsonb_build_object('request_id',application.id,'status','COMPLETED','service_name',s.name)
    FROM public.customer c JOIN public.service s ON s.id=application."serviceId"
    WHERE c.id=application."customerId" AND c.email IS NOT NULL ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS service_deliverable_completes_application ON public.service_deliverable;
CREATE TRIGGER service_deliverable_completes_application AFTER INSERT ON public.service_deliverable
FOR EACH ROW EXECUTE FUNCTION portal_private.complete_delivered_application();
