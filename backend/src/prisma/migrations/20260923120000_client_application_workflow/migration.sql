ALTER TABLE public.service_request
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_started_at timestamptz;
ALTER TABLE public.application_history ALTER COLUMN actor_id DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.portal_approve_request(p_request_id text, p_actor_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE item public.service_request;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public."user" WHERE id=p_actor_id AND role::text='ADMIN' AND status='ACTIVE') THEN RAISE EXCEPTION 'Administrator required'; END IF;
 SELECT * INTO item FROM public.service_request WHERE id=p_request_id FOR UPDATE;
 IF item.id IS NULL THEN RAISE EXCEPTION 'Application not found'; END IF;
 IF item.status::text NOT IN ('SUBMITTED','PENDING') THEN RAISE EXCEPTION 'Only an intake application can be approved'; END IF;
 IF item.approved_at IS NULL THEN
  UPDATE public.service_request SET approved_at=now(),"updatedAt"=now() WHERE id=p_request_id RETURNING * INTO item;
  INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason)
  VALUES(p_request_id,p_actor_id,item.status::text,item.status::text,'Application approved; invoice required');
 END IF;
 RETURN to_jsonb(item);
END $$;
REVOKE ALL ON FUNCTION public.portal_approve_request(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_approve_request(text,text) TO service_role;

CREATE OR REPLACE FUNCTION portal_private.invoice_requires_approval() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE application public.service_request;
BEGIN
 SELECT * INTO application FROM public.service_request WHERE id=NEW.request_id FOR UPDATE;
 IF application.approved_at IS NULL OR application.status::text NOT IN ('SUBMITTED','PENDING') THEN
  RAISE EXCEPTION 'Approve the intake application before issuing an invoice';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS billing_invoice_approval_guard ON public.billing_invoices;
CREATE TRIGGER billing_invoice_approval_guard BEFORE INSERT ON public.billing_invoices
FOR EACH ROW EXECUTE FUNCTION portal_private.invoice_requires_approval();

CREATE OR REPLACE FUNCTION portal_private.invoice_opens_payment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE previous_status text;
BEGIN
 SELECT status::text INTO previous_status FROM public.service_request WHERE id=NEW.request_id FOR UPDATE;
 UPDATE public.service_request SET status='PAYMENT_PENDING',status_reason='Invoice issued; payment required',"updatedAt"=now() WHERE id=NEW.request_id;
 INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason)
 VALUES(NEW.request_id,NEW.actor_id,previous_status,'PAYMENT_PENDING','Invoice issued; payment required');
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS billing_invoice_opens_payment ON public.billing_invoices;
CREATE TRIGGER billing_invoice_opens_payment AFTER INSERT ON public.billing_invoices
FOR EACH ROW EXECUTE FUNCTION portal_private.invoice_opens_payment();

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
  UPDATE public.service_request SET status='IN_REVIEW',review_started_at=now(),status_reason='Invoice paid; CA review started',"updatedAt"=now() WHERE id=application.id;
  INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason)
  VALUES(application.id,NEW.actor_id,'PAYMENT_PENDING','IN_REVIEW','Invoice paid in full');
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS billing_receipt_advances_application ON public.billing_receipts;
CREATE TRIGGER billing_receipt_advances_application AFTER INSERT ON public.billing_receipts
FOR EACH ROW EXECUTE FUNCTION portal_private.advance_paid_application();

CREATE OR REPLACE FUNCTION public.portal_advance_due_reviews() RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE changed integer;
BEGIN
 WITH due AS (
  UPDATE public.service_request SET status='PROCESSING',status_reason='48 hours elapsed since CA review began',"updatedAt"=now()
  WHERE status='IN_REVIEW' AND review_started_at<=now()-interval '48 hours'
  RETURNING id
 ), logged AS (
  INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason)
  SELECT id,NULL,'IN_REVIEW','PROCESSING','48 hours elapsed since CA review began' FROM due
  RETURNING id
 ) SELECT count(*) INTO changed FROM logged;
 RETURN changed;
END $$;
REVOKE ALL ON FUNCTION public.portal_advance_due_reviews() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_advance_due_reviews() TO service_role;

CREATE EXTENSION IF NOT EXISTS pg_cron;
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='vfinfit-review-48h') THEN
  PERFORM cron.schedule('vfinfit-review-48h','* * * * *','SELECT public.portal_advance_due_reviews()');
 END IF;
END $$;

CREATE OR REPLACE FUNCTION public.portal_update_request(p_request_id text,p_new_status text,p_actor_id text,p_reason text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE item public.service_request; previous public.service_request; actor_role text; actor_customer text; actor_kiosk text; invoice public.billing_invoices; paid bigint;
BEGIN
 SELECT role::text INTO actor_role FROM public."user" WHERE id=p_actor_id AND status='ACTIVE';
 SELECT * INTO previous FROM public.service_request WHERE id=p_request_id FOR UPDATE;
 IF previous.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
 IF coalesce(length(trim(p_reason)),0)<3 OR length(p_reason)>1000 THEN RAISE EXCEPTION 'A clear status reason is required'; END IF;
 SELECT id INTO actor_customer FROM public.customer WHERE "userId"=p_actor_id;
 SELECT id INTO actor_kiosk FROM public.kiosk WHERE "agentId"=p_actor_id;
 IF actor_role='CUSTOMER' AND NOT (previous."customerId"=actor_customer AND previous.status::text='DRAFT' AND p_new_status IN ('SUBMITTED','CANCELLED')) THEN RAISE EXCEPTION 'Customer may only submit or cancel an owned draft';
 ELSIF actor_role='AGENT' AND NOT (previous."submittedByKioskId"=actor_kiosk AND previous.status::text='DRAFT' AND p_new_status IN ('SUBMITTED','CANCELLED')) THEN RAISE EXCEPTION 'Kiosk may only submit or cancel its own draft';
 ELSIF actor_role='EMPLOYEE' AND previous."assignedToUserId"<>p_actor_id THEN RAISE EXCEPTION 'Authorized assignee required';
 ELSIF actor_role NOT IN ('ADMIN','CUSTOMER','AGENT','EMPLOYEE') THEN RAISE EXCEPTION 'Authorized actor required'; END IF;
 IF p_new_status IN ('IN_REVIEW','PROCESSING','PAYMENT_PENDING','DELIVERED','COMPLETED') AND actor_role<>'ADMIN' THEN RAISE EXCEPTION 'Administrator required for workflow changes'; END IF;
 IF p_new_status='PAYMENT_PENDING' THEN
  IF previous.approved_at IS NULL OR previous.status::text NOT IN ('SUBMITTED','PENDING') THEN RAISE EXCEPTION 'Approve the intake application first'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.billing_invoices WHERE request_id=p_request_id) THEN RAISE EXCEPTION 'Issue an invoice first'; END IF;
 ELSIF p_new_status='PROCESSING' THEN
  IF previous.status::text<>'IN_REVIEW' OR previous.review_started_at IS NULL OR previous.review_started_at>now()-interval '48 hours' THEN RAISE EXCEPTION 'CA review must run for 48 hours'; END IF;
 ELSIF p_new_status='COMPLETED' THEN
  IF previous.status::text<>'PROCESSING' THEN RAISE EXCEPTION 'Documents must be processing before completion'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.service_deliverable WHERE "serviceRequestId"=p_request_id) THEN RAISE EXCEPTION 'Upload a final deliverable first'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.billing_invoices WHERE request_id=p_request_id)
     OR EXISTS(SELECT 1 FROM public.billing_invoices i WHERE i.request_id=p_request_id AND i.total_minor>(SELECT coalesce(sum(r.amount_minor),0) FROM public.billing_receipts r WHERE r.invoice_id=i.id)) THEN RAISE EXCEPTION 'All invoices must be paid'; END IF;
 ELSIF p_new_status IN ('IN_REVIEW','DELIVERED') THEN RAISE EXCEPTION 'This status is controlled by payment or completion';
 ELSIF p_new_status NOT IN ('SUBMITTED','CANCELLED','REJECTED','DOCUMENTS_REQUIRED') THEN RAISE EXCEPTION 'Invalid status transition'; END IF;
 IF p_new_status='SUBMITTED' AND previous.status::text<>'DRAFT' THEN RAISE EXCEPTION 'Only drafts can be submitted'; END IF;
 IF p_new_status='CANCELLED' AND previous.status::text NOT IN ('DRAFT','SUBMITTED','PENDING') THEN RAISE EXCEPTION 'This application cannot be cancelled'; END IF;
 IF p_new_status='REJECTED' AND actor_role<>'ADMIN' THEN RAISE EXCEPTION 'Administrator required to reject an application'; END IF;
 IF previous.status::text IN ('COMPLETED','DELIVERED','CANCELLED','REJECTED') THEN RAISE EXCEPTION 'Application is closed'; END IF;
 UPDATE public.service_request SET status=p_new_status::public."ServiceRequestStatus",status_reason=trim(p_reason),"updatedAt"=now() WHERE id=p_request_id RETURNING * INTO item;
 INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason) VALUES(p_request_id,p_actor_id,previous.status::text,p_new_status,trim(p_reason));
 RETURN jsonb_build_object('request',to_jsonb(item),'notification','queued');
END $$;
REVOKE ALL ON FUNCTION public.portal_update_request(text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_update_request(text,text,text,text) TO service_role;
