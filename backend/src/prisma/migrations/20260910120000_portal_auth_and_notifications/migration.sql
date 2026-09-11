-- Server-owned account setup and financial mutations. Preserve existing reads.
CREATE TABLE IF NOT EXISTS public.portal_rate_buckets(bucket_key text PRIMARY KEY,attempts integer NOT NULL,expires_at timestamptz NOT NULL);
ALTER TABLE public.portal_rate_buckets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_rate_buckets FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.portal_rate_buckets TO service_role;
CREATE OR REPLACE FUNCTION public.portal_rate_limit(bucket_key text,max_attempts integer,window_seconds integer) RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE total integer;
BEGIN
 IF max_attempts<1 OR window_seconds<1 OR window_seconds>3600 THEN RETURN false; END IF;
 DELETE FROM public.portal_rate_buckets WHERE expires_at<now()-interval '1 hour';
 INSERT INTO public.portal_rate_buckets AS b VALUES(bucket_key,1,now()+make_interval(secs=>window_seconds))
 ON CONFLICT ON CONSTRAINT portal_rate_buckets_pkey DO UPDATE SET attempts=CASE WHEN b.expires_at<=now() THEN 1 ELSE b.attempts+1 END,expires_at=CASE WHEN b.expires_at<=now() THEN now()+make_interval(secs=>window_seconds) ELSE b.expires_at END RETURNING attempts INTO total;
 RETURN total<=max_attempts;
END $$;
REVOKE ALL ON FUNCTION public.portal_rate_limit(text,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_rate_limit(text,integer,integer) TO service_role;
ALTER TYPE public."Role" ADD VALUE IF NOT EXISTS 'EMPLOYEE';
ALTER TABLE public."user" ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','SUSPENDED','DISABLED','ARCHIVED'));
ALTER TABLE public.service_request ADD COLUMN IF NOT EXISTS "assignedToUserId" text REFERENCES public."user"(id) ON DELETE SET NULL;
ALTER TABLE public.service_request ADD COLUMN IF NOT EXISTS document_schema jsonb;
UPDATE public.service_request sr SET document_schema=coalesce((
 SELECT jsonb_agg(jsonb_build_object('serviceId',sd."serviceId",'documentTypeId',sd."documentTypeId",'mandatory',sd.mandatory,'type',to_jsonb(dt)||jsonb_build_object('fields',coalesce((SELECT jsonb_agg(to_jsonb(df)) FROM public.document_field df WHERE df."documentTypeId"=dt.id),'[]'::jsonb))))
 FROM public.service_document sd JOIN public.document_type dt ON dt.id=sd."documentTypeId" WHERE sd."serviceId"=sr."serviceId"
),'[]'::jsonb) WHERE document_schema IS NULL;
CREATE INDEX IF NOT EXISTS service_request_assignee ON public.service_request("assignedToUserId");
CREATE TABLE IF NOT EXISTS public.application_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id text NOT NULL REFERENCES public.service_request(id),
 actor_id text NOT NULL REFERENCES public."user"(id), previous_status text, new_status text NOT NULL,
 reason text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.application_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.application_history FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.application_history TO service_role;
CREATE SCHEMA IF NOT EXISTS portal_private;
REVOKE ALL ON SCHEMA portal_private FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA portal_private TO service_role;
-- Only the verified backend may look up Auth's private session table.
CREATE TABLE IF NOT EXISTS public.portal_session_revocations(user_id text PRIMARY KEY REFERENCES public."user"(id),revoked_before timestamptz NOT NULL);
ALTER TABLE public.portal_session_revocations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_session_revocations FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.portal_session_revocations TO service_role;
CREATE OR REPLACE FUNCTION portal_private.active_session(session_id uuid,user_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
 IF coalesce(current_setting('request.jwt.claims',true),'{}')::jsonb->>'role' IS DISTINCT FROM 'service_role' THEN RETURN false; END IF;
 IF auth.uid() IS NOT NULL AND auth.uid()<>user_id THEN RETURN false; END IF;
 RETURN EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=session_id AND s.user_id=user_id AND (s.not_after IS NULL OR s.not_after>now()) AND NOT EXISTS(SELECT 1 FROM public.portal_session_revocations r WHERE r.user_id=s.user_id::text AND s.created_at<=r.revoked_before));
END;
$$;
REVOKE ALL ON FUNCTION portal_private.active_session(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION portal_private.active_session(uuid,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.portal_active_session(session_id uuid,user_id uuid) RETURNS boolean
LANGUAGE sql SECURITY INVOKER SET search_path = pg_catalog AS $$
 SELECT portal_private.active_session(session_id,user_id);
$$;
REVOKE ALL ON FUNCTION public.portal_active_session(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_active_session(uuid,uuid) TO service_role;
DROP POLICY IF EXISTS "user can update own row" ON public."user";
DROP POLICY IF EXISTS "user can upsert own row" ON public."user";
DROP POLICY IF EXISTS "anyone can create a pending payment placeholder" ON public.payment;
DROP POLICY IF EXISTS "anyone can submit a service request" ON public.service_request;
DROP POLICY IF EXISTS "anyone can attach submitted documents" ON public.service_request_document;
DROP POLICY IF EXISTS "anyone can attach document field values" ON public.document_field_value;
DROP POLICY IF EXISTS "anyone can submit customer pre-registration" ON public.customer;
DROP POLICY IF EXISTS "user can claim matching unclaimed customer row" ON public.customer;
DROP POLICY IF EXISTS "agent can read all customers" ON public.customer;
DROP POLICY IF EXISTS "agent can read all payments" ON public.payment;
DROP POLICY IF EXISTS "agent can read all service requests" ON public.service_request;
DROP POLICY IF EXISTS "agent can read all service request documents" ON public.service_request_document;
DROP POLICY IF EXISTS "agent can read all document field values" ON public.document_field_value;
-- These operational tables are served through the ownership-checking backend.
-- Restrictive policies also cover grants inherited through PUBLIC.
DO $$ DECLARE table_name text; BEGIN
 FOREACH table_name IN ARRAY ARRAY['user','customer','kiosk','employee','payment','service_request','service_request_document','document_field_value','service_deliverable'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',table_name);
  EXECUTE format('DROP POLICY IF EXISTS portal_backend_only ON public.%I',table_name);
  EXECUTE format('CREATE POLICY portal_backend_only ON public.%I AS RESTRICTIVE FOR ALL TO anon,authenticated USING(false) WITH CHECK(false)',table_name);
 END LOOP;
END $$;

CREATE TABLE IF NOT EXISTS public.callback_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text, phone text NOT NULL,
 topic text NOT NULL, preferred_time text, source text, status text NOT NULL DEFAULT 'PENDING', created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.callback_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.callback_requests FROM anon, authenticated;
GRANT ALL ON public.callback_requests TO service_role;

CREATE TABLE IF NOT EXISTS public.portal_email_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_key text UNIQUE NOT NULL,
 event_type text NOT NULL, recipient text NOT NULL, payload jsonb NOT NULL DEFAULT '{}',
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','accepted','delivered','bounced','complained','failed')),
 attempts integer NOT NULL DEFAULT 0, available_at timestamptz NOT NULL DEFAULT now(),
 claimed_at timestamptz, provider_message_id text, last_error text, accepted_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portal_email_ready ON public.portal_email_outbox(status,available_at);
ALTER TABLE public.portal_email_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_email_outbox FROM anon, authenticated;
GRANT ALL ON public.portal_email_outbox TO service_role;
ALTER TABLE public.portal_email_outbox DROP CONSTRAINT IF EXISTS portal_email_outbox_status_check;
ALTER TABLE public.portal_email_outbox ADD CONSTRAINT portal_email_outbox_status_check CHECK(status IN ('pending','sending','accepted','delivered','bounced','complained','failed'));
CREATE TABLE IF NOT EXISTS public.portal_email_events (
 id text PRIMARY KEY, message_id text NOT NULL, status text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.portal_email_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_email_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.portal_email_events TO service_role;
CREATE OR REPLACE FUNCTION public.portal_email_event(event_id text,message_id text,event_status text) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog,public AS $$
DECLARE job_id uuid;
BEGIN
 IF event_status NOT IN ('delivered','bounced','complained','failed') THEN RAISE EXCEPTION 'Invalid event'; END IF;
 SELECT id INTO job_id FROM public.portal_email_outbox WHERE provider_message_id=message_id FOR UPDATE;
 IF job_id IS NULL THEN RAISE EXCEPTION 'Provider acceptance not recorded yet'; END IF;
 INSERT INTO public.portal_email_events(id,message_id,status) VALUES(event_id,message_id,event_status) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN; END IF;
 UPDATE public.portal_email_outbox SET status=event_status WHERE id=job_id
 AND (status IN ('sending','accepted') OR (status='delivered' AND event_status IN ('bounced','complained')));
END $$;
REVOKE ALL ON FUNCTION public.portal_email_event(text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_email_event(text,text,text) TO service_role;

-- Trigger function is private, fixed-path and not callable as a public RPC.
CREATE SCHEMA IF NOT EXISTS portal_private;
REVOKE ALL ON SCHEMA portal_private FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION portal_private.queue_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE recipient_email text; event_name text; key text; details jsonb;
BEGIN
 IF TG_TABLE_NAME='service_request' THEN
   IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
   SELECT c.email INTO recipient_email FROM public.customer c WHERE c.id=NEW."customerId";
   event_name := CASE WHEN TG_OP='INSERT' THEN 'REQUEST_RECEIVED' ELSE 'REQUEST_STATUS' END;
   key := event_name || ':' || NEW.id || ':' || NEW.status::text || ':' || NEW."updatedAt"::text;
   details := jsonb_build_object('request_id',NEW.id,'status',NEW.status::text);
 ELSIF TG_TABLE_NAME='payment' THEN
   IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW."refundAmount" IS NOT DISTINCT FROM OLD."refundAmount" THEN RETURN NEW; END IF;
   IF NEW.status::text NOT IN ('PENDING','COMPLETED','REFUNDED','PARTIALLY_REFUNDED') THEN RETURN NEW; END IF;
   SELECT c.email INTO recipient_email FROM public.customer c WHERE c.id=NEW."customerId";
   event_name := CASE WHEN NEW.status::text='COMPLETED' THEN 'PAYMENT_RECEIVED' WHEN NEW.status::text IN ('REFUNDED','PARTIALLY_REFUNDED') THEN 'PAYMENT_REFUNDED' ELSE 'PAYMENT_REQUESTED' END;
   key := event_name || ':' || NEW.id || ':' || coalesce(NEW."refundAmount",0)::text;
   details := jsonb_build_object('request_id',NEW."serviceRequestId",'payment_id',NEW.id,'status',NEW.status::text,'amount',NEW."totalAmount",'refund',NEW."refundAmount",'currency',NEW.currency);
 ELSE
   IF NEW."emailVerified" IS NOT TRUE THEN RETURN NEW; END IF;
   IF TG_OP='UPDATE' AND OLD."emailVerified" IS TRUE THEN RETURN NEW; END IF;
   recipient_email:=NEW.email; event_name:='ACCOUNT_VERIFIED'; key:=event_name||':'||NEW.id;
   details:=jsonb_build_object('name',NEW.name);
 END IF;
 IF recipient_email IS NOT NULL AND recipient_email LIKE '%@%' THEN
   INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload)
   VALUES(key,event_name,recipient_email,details) ON CONFLICT(event_key) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION portal_private.queue_event() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS portal_request_notification ON public.service_request;
CREATE TRIGGER portal_request_notification AFTER INSERT OR UPDATE ON public.service_request FOR EACH ROW EXECUTE FUNCTION portal_private.queue_event();
DROP TRIGGER IF EXISTS portal_payment_notification ON public.payment;
CREATE TRIGGER portal_payment_notification AFTER INSERT OR UPDATE ON public.payment FOR EACH ROW EXECUTE FUNCTION portal_private.queue_event();
DROP TRIGGER IF EXISTS portal_account_notification ON public."user";
CREATE TRIGGER portal_account_notification AFTER INSERT OR UPDATE ON public."user" FOR EACH ROW EXECUTE FUNCTION portal_private.queue_event();

CREATE OR REPLACE FUNCTION public.portal_claim_emails() RETURNS SETOF public.portal_email_outbox
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
BEGIN
 UPDATE public.portal_email_outbox SET status='failed',last_error='Delivery lease expired after final attempt'
 WHERE status='sending' AND attempts>=5 AND claimed_at<now()-interval '5 minutes';
 RETURN QUERY UPDATE public.portal_email_outbox SET status='sending',claimed_at=now(),attempts=attempts+1
 WHERE id IN (SELECT id FROM public.portal_email_outbox
 WHERE ((status='pending' AND available_at<=now()) OR (status='sending' AND claimed_at<now()-interval '5 minutes'))
 AND attempts<5 ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 10)
 RETURNING *;
END;
$$;
REVOKE ALL ON FUNCTION public.portal_claim_emails() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.portal_claim_emails() TO service_role;

CREATE OR REPLACE FUNCTION public.portal_update_request(request_id text,new_status text,actor_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE item public.service_request; previous public.service_request; actor_role text;
BEGIN
 SELECT role::text INTO actor_role FROM public."user" WHERE id=actor_id AND status='ACTIVE';
 SELECT * INTO previous FROM public.service_request WHERE id=request_id FOR UPDATE;
 IF previous.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
 IF actor_role IS NULL OR (actor_role<>'ADMIN' AND NOT (actor_role='EMPLOYEE' AND previous."assignedToUserId"=actor_id)) THEN RAISE EXCEPTION 'Authorized assignee required'; END IF;
 IF new_status NOT IN ('PENDING','IN_REVIEW','DOCUMENTS_REQUIRED','PROCESSING','COMPLETED','REJECTED','CANCELLED') THEN RAISE EXCEPTION 'Invalid status'; END IF;
 IF actor_role<>'ADMIN' AND NOT (
  (previous.status::text='PENDING' AND new_status IN ('IN_REVIEW','CANCELLED')) OR
  (previous.status::text='IN_REVIEW' AND new_status IN ('DOCUMENTS_REQUIRED','PROCESSING','REJECTED')) OR
  (previous.status::text='DOCUMENTS_REQUIRED' AND new_status IN ('IN_REVIEW','PROCESSING','CANCELLED')) OR
  (previous.status::text='PROCESSING' AND new_status IN ('DOCUMENTS_REQUIRED','COMPLETED','CANCELLED'))
 ) THEN RAISE EXCEPTION 'Invalid status transition'; END IF;
 UPDATE public.service_request SET status=new_status::public."ServiceRequestStatus","updatedAt"=now() WHERE id=request_id RETURNING * INTO item;
 INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status) VALUES(request_id,actor_id,previous.status::text,new_status);
 IF item.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
 RETURN jsonb_build_object('request',to_jsonb(item),'notification','queued');
END $$;
REVOKE ALL ON FUNCTION public.portal_update_request(text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.portal_update_request(text,text,text) TO service_role;

CREATE TABLE IF NOT EXISTS public.document_submission_history(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),document_id text NOT NULL,request_id text NOT NULL REFERENCES public.service_request(id),document_snapshot jsonb NOT NULL,field_values jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.document_submission_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.document_submission_history FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.document_submission_history TO service_role;
CREATE OR REPLACE FUNCTION public.portal_submit_document(request_id text,document_type_id text,field_values jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE doc_id text; item public.service_request; val jsonb;
BEGIN
 SELECT * INTO item FROM public.service_request WHERE id=request_id FOR UPDATE;
 IF item.id IS NULL OR item.status::text IN ('COMPLETED','CANCELLED','REJECTED') THEN RAISE EXCEPTION 'Request unavailable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(item.document_schema) d WHERE d->>'documentTypeId'=document_type_id) THEN RAISE EXCEPTION 'Document not required'; END IF;
 IF EXISTS(SELECT 1 FROM public.service_request_document WHERE "serviceRequestId"=request_id AND "documentTypeId"=document_type_id AND status::text='APPROVED') THEN RAISE EXCEPTION 'Approved document cannot be replaced'; END IF;
 SELECT id INTO doc_id FROM public.service_request_document WHERE "serviceRequestId"=request_id AND "documentTypeId"=document_type_id LIMIT 1;
 IF doc_id IS NULL THEN
   doc_id:=gen_random_uuid()::text;
   INSERT INTO public.service_request_document(id,"serviceRequestId","documentTypeId",status,"submittedAt","createdAt","updatedAt") VALUES(doc_id,request_id,document_type_id,'SUBMITTED',now(),now(),now());
 ELSE
   INSERT INTO public.document_submission_history(document_id,request_id,document_snapshot,field_values)
   SELECT doc_id,request_id,to_jsonb(d),coalesce((SELECT jsonb_agg(to_jsonb(v)) FROM public.document_field_value v WHERE v."serviceRequestDocumentId"=doc_id),'[]'::jsonb) FROM public.service_request_document d WHERE d.id=doc_id;
   UPDATE public.service_request_document SET status='SUBMITTED',"submittedAt"=now(),"updatedAt"=now(),"reviewNote"=null,"reviewedAt"=null,"reviewedBy"=null WHERE id=doc_id;
   DELETE FROM public.document_field_value WHERE "serviceRequestDocumentId"=doc_id;
 END IF;
 FOR val IN SELECT * FROM jsonb_array_elements(field_values) LOOP
   IF NOT EXISTS(SELECT 1 FROM public.document_field WHERE id=val->>'fieldId' AND "documentTypeId"=document_type_id) THEN RAISE EXCEPTION 'Invalid field'; END IF;
   INSERT INTO public.document_field_value(id,"serviceRequestDocumentId","fieldId","textValue","fileUrl","fileName","fileSize","mimeType","createdAt","updatedAt")
   VALUES(gen_random_uuid()::text,doc_id,val->>'fieldId',val->>'textValue',val->>'fileUrl',val->>'fileName',(val->>'fileSize')::integer,val->>'mimeType',now(),now());
 END LOOP;
 RETURN jsonb_build_object('document_id',doc_id);
END $$;
REVOKE ALL ON FUNCTION public.portal_submit_document(text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.portal_submit_document(text,text,jsonb) TO service_role;

-- Issued billing documents are immutable. Corrections require a new document.
CREATE SEQUENCE IF NOT EXISTS public.billing_number_seq;
CREATE TABLE IF NOT EXISTS public.billing_invoices (
 id uuid PRIMARY KEY, number text UNIQUE NOT NULL,
 request_id text NOT NULL REFERENCES public.service_request(id), customer_id text NOT NULL REFERENCES public.customer(id),
 actor_id text NOT NULL REFERENCES public."user"(id), customer_snapshot jsonb NOT NULL, items jsonb NOT NULL,
 subtotal_minor bigint NOT NULL CHECK(subtotal_minor>=0), discount_minor bigint NOT NULL CHECK(discount_minor>=0 AND discount_minor<=subtotal_minor),
 tax_minor bigint NOT NULL CHECK(tax_minor>=0), total_minor bigint NOT NULL CHECK(total_minor=subtotal_minor-discount_minor+tax_minor AND total_minor>0),
 tax_bps integer NOT NULL CHECK(tax_bps BETWEEN 0 AND 10000), currency text NOT NULL DEFAULT 'INR' CHECK(currency='INR'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS billing_invoices_request ON public.billing_invoices(request_id);
ALTER TABLE public.billing_invoices ADD COLUMN IF NOT EXISTS coupon_code text;
CREATE TABLE IF NOT EXISTS public.billing_receipts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), number text UNIQUE NOT NULL,
 invoice_id uuid NOT NULL REFERENCES public.billing_invoices(id), actor_id text NOT NULL REFERENCES public."user"(id),
 amount_minor bigint NOT NULL CHECK(amount_minor>0), method text NOT NULL CHECK(method IN ('UPI','BANK_TRANSFER','CASH')),
 reference text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(method,reference)
);
CREATE INDEX IF NOT EXISTS billing_receipts_invoice ON public.billing_receipts(invoice_id);
ALTER TABLE public.billing_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.billing_invoices,public.billing_receipts FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.billing_invoices,public.billing_receipts TO service_role;
GRANT USAGE ON SEQUENCE public.billing_number_seq TO service_role;
CREATE OR REPLACE FUNCTION portal_private.immutable_billing() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$ BEGIN RAISE EXCEPTION 'Issued billing documents cannot be changed or deleted'; END $$;
REVOKE ALL ON FUNCTION portal_private.immutable_billing() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS billing_invoice_immutable ON public.billing_invoices;
CREATE TRIGGER billing_invoice_immutable BEFORE UPDATE OR DELETE ON public.billing_invoices FOR EACH ROW EXECUTE FUNCTION portal_private.immutable_billing();
DROP TRIGGER IF EXISTS billing_receipt_immutable ON public.billing_receipts;
CREATE TRIGGER billing_receipt_immutable BEFORE UPDATE OR DELETE ON public.billing_receipts FOR EACH ROW EXECUTE FUNCTION portal_private.immutable_billing();

CREATE OR REPLACE FUNCTION public.portal_issue_invoice(invoice_id uuid,request_id text,actor_id text,details jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
#variable_conflict use_variable
DECLARE item public.billing_invoices; application public.service_request; client public.customer;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."user" u WHERE u.id=actor_id AND u.role::text='ADMIN' AND u.status='ACTIVE') THEN RAISE EXCEPTION 'Administrator required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(invoice_id::text,0));
 SELECT * INTO item FROM public.billing_invoices i WHERE i.id=invoice_id;
 IF item.id IS NOT NULL THEN
  IF item.request_id<>request_id OR item.items<>details->'items' OR item.total_minor<>(details->>'total_minor')::bigint THEN RAISE EXCEPTION 'Invoice identifier already used'; END IF;
  RETURN to_jsonb(item);
 END IF;
 SELECT * INTO application FROM public.service_request s WHERE s.id=request_id;
 IF application.id IS NULL THEN RAISE EXCEPTION 'Application not found'; END IF;
 SELECT * INTO client FROM public.customer c WHERE c.id=application."customerId";
 INSERT INTO public.billing_invoices(id,number,request_id,customer_id,actor_id,customer_snapshot,items,subtotal_minor,discount_minor,tax_minor,total_minor,tax_bps,coupon_code)
 VALUES(invoice_id,'VF-'||to_char(now(),'YYYY')||'-'||lpad(nextval('public.billing_number_seq')::text,7,'0'),request_id,client.id,actor_id,
 jsonb_build_object('name',client.name,'email',client.email,'phone',client.phone,'address',client.address,'city',client.city),
 details->'items',(details->>'subtotal_minor')::bigint,(details->>'discount_minor')::bigint,(details->>'tax_minor')::bigint,(details->>'total_minor')::bigint,(details->>'tax_bps')::integer,details->>'coupon_code') RETURNING * INTO item;
 IF client.email IS NOT NULL THEN
 INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload) VALUES('INVOICE_ISSUED:'||item.id,'INVOICE_ISSUED',client.email,jsonb_build_object('invoice_number',item.number,'amount',item.total_minor/100.0,'currency','INR')) ON CONFLICT DO NOTHING;
 END IF;
 RETURN to_jsonb(item);
END $$;
REVOKE ALL ON FUNCTION public.portal_issue_invoice(uuid,text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_issue_invoice(uuid,text,text,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.portal_reconcile_invoice(invoice_id uuid,request_id text,actor_id text,amount_minor bigint,payment_method text,payment_reference text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
#variable_conflict use_variable
DECLARE item public.billing_invoices; receipt public.billing_receipts; paid bigint;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."user" u WHERE u.id=actor_id AND u.role::text='ADMIN' AND u.status='ACTIVE') THEN RAISE EXCEPTION 'Administrator required'; END IF;
 SELECT * INTO item FROM public.billing_invoices i WHERE i.id=invoice_id AND i.request_id=request_id FOR UPDATE;
 IF item.id IS NULL THEN RAISE EXCEPTION 'Invoice not found'; END IF;
 SELECT * INTO receipt FROM public.billing_receipts r WHERE r.method=payment_method AND r.reference=payment_reference;
 IF receipt.id IS NOT NULL THEN
  IF receipt.invoice_id<>invoice_id OR receipt.amount_minor<>amount_minor THEN RAISE EXCEPTION 'Payment reference already reconciled'; END IF;
  RETURN to_jsonb(receipt);
 END IF;
 SELECT coalesce(sum(r.amount_minor),0) INTO paid FROM public.billing_receipts r WHERE r.invoice_id=invoice_id;
 IF amount_minor<=0 OR paid+amount_minor>item.total_minor THEN RAISE EXCEPTION 'Payment exceeds invoice balance'; END IF;
 INSERT INTO public.billing_receipts(number,invoice_id,actor_id,amount_minor,method,reference)
 VALUES('RC-'||to_char(now(),'YYYY')||'-'||lpad(nextval('public.billing_number_seq')::text,7,'0'),invoice_id,actor_id,amount_minor,payment_method,payment_reference) RETURNING * INTO receipt;
 IF item.customer_snapshot->>'email' IS NOT NULL THEN
 INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload) VALUES('RECEIPT_ISSUED:'||receipt.id,'RECEIPT_ISSUED',item.customer_snapshot->>'email',jsonb_build_object('receipt_number',receipt.number,'invoice_number',item.number,'amount',amount_minor/100.0,'currency','INR')) ON CONFLICT DO NOTHING;
 END IF;
 RETURN to_jsonb(receipt);
END $$;
REVOKE ALL ON FUNCTION public.portal_reconcile_invoice(uuid,text,text,bigint,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_reconcile_invoice(uuid,text,text,bigint,text,text) TO service_role;

CREATE TABLE IF NOT EXISTS public.portal_delivery_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_key text NOT NULL UNIQUE, channel text NOT NULL CHECK(channel IN ('workflow','sheet','whatsapp')),
 payload jsonb NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','accepted','failed')),
 attempts integer NOT NULL DEFAULT 0, available_at timestamptz NOT NULL DEFAULT now(), claimed_at timestamptz,
 provider_id text,last_error text,created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.portal_delivery_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_delivery_outbox FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.portal_delivery_outbox TO service_role;
CREATE INDEX IF NOT EXISTS portal_delivery_ready ON public.portal_delivery_outbox(status,available_at);
CREATE OR REPLACE FUNCTION public.portal_capture_callback(record jsonb,delivery_payload jsonb,channels jsonb) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE channel_name text; existing public.callback_requests;
BEGIN
 SELECT * INTO existing FROM public.callback_requests WHERE id=(record->>'id')::uuid FOR UPDATE;
 IF existing.id IS NOT NULL THEN
  IF existing.name IS DISTINCT FROM record->>'name' OR existing.phone IS DISTINCT FROM record->>'phone' THEN RAISE EXCEPTION 'Callback identifier already used'; END IF;
  RETURN;
 END IF;
 INSERT INTO public.callback_requests(id,name,email,phone,topic,preferred_time,source) VALUES((record->>'id')::uuid,record->>'name',record->>'email',record->>'phone',record->>'topic',record->>'preferred_time',record->>'source');
 FOR channel_name IN SELECT jsonb_array_elements_text(channels) LOOP
  INSERT INTO public.portal_delivery_outbox(event_key,channel,payload) VALUES('CALLBACK:'||(record->>'id')||':'||channel_name,channel_name,delivery_payload) ON CONFLICT DO NOTHING;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.portal_capture_callback(jsonb,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_capture_callback(jsonb,jsonb,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.portal_claim_deliveries() RETURNS SETOF public.portal_delivery_outbox
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$ BEGIN
 UPDATE public.portal_delivery_outbox SET status='failed',last_error='Final delivery lease expired' WHERE status='sending' AND attempts>=5 AND claimed_at<now()-interval '5 minutes';
 RETURN QUERY UPDATE public.portal_delivery_outbox SET status='sending',claimed_at=now(),attempts=attempts+1 WHERE id IN (
 SELECT id FROM public.portal_delivery_outbox WHERE attempts<5 AND ((status='pending' AND available_at<=now()) OR (status='sending' AND claimed_at<now()-interval '5 minutes')) ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 20) RETURNING *;
END $$;
REVOKE ALL ON FUNCTION public.portal_claim_deliveries() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_claim_deliveries() TO service_role;
CREATE TABLE IF NOT EXISTS public.public_knowledge (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,content text NOT NULL,published boolean NOT NULL DEFAULT false,updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.public_knowledge ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.public_knowledge FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.public_knowledge TO service_role;
CREATE TABLE IF NOT EXISTS public.billing_offers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),code text UNIQUE NOT NULL,discount_minor bigint NOT NULL CHECK(discount_minor>=0),active boolean NOT NULL DEFAULT true,expires_at timestamptz,updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.portal_audit_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),actor_id text NOT NULL REFERENCES public."user"(id),resource text NOT NULL,entity_id text NOT NULL,before_value jsonb,after_value jsonb,created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.billing_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_audit_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.billing_offers,public.portal_audit_events FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.billing_offers,public.portal_audit_events TO service_role;
CREATE OR REPLACE FUNCTION public.portal_change_account(actor_id text,target_id text,changes jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE before_row public."user"; after_row public."user";
BEGIN
 -- Serialize role changes so concurrent requests cannot remove the last administrator.
 PERFORM pg_advisory_xact_lock(71091101);
 IF NOT EXISTS(SELECT 1 FROM public."user" WHERE id=actor_id AND role::text='ADMIN' AND status='ACTIVE') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
 SELECT * INTO before_row FROM public."user" WHERE id=target_id FOR UPDATE;
 IF before_row.id IS NULL THEN RAISE EXCEPTION 'Account not found'; END IF;
 IF actor_id=target_id AND (changes ? 'role' OR changes ? 'status') THEN RAISE EXCEPTION 'Another administrator must change your access'; END IF;
 IF changes ? 'role' AND changes->>'role' NOT IN ('CUSTOMER','AGENT','EMPLOYEE','ADMIN') THEN RAISE EXCEPTION 'Invalid role'; END IF;
 IF changes ? 'status' AND changes->>'status' NOT IN ('ACTIVE','SUSPENDED','DISABLED','ARCHIVED') THEN RAISE EXCEPTION 'Invalid status'; END IF;
 IF before_row.role::text='ADMIN' AND before_row.status='ACTIVE' AND (coalesce(changes->>'role','ADMIN')<>'ADMIN' OR coalesce(changes->>'status','ACTIVE')<>'ACTIVE') AND NOT EXISTS(SELECT 1 FROM public."user" WHERE id<>target_id AND role::text='ADMIN' AND status='ACTIVE') THEN RAISE EXCEPTION 'At least one active administrator is required'; END IF;
 UPDATE public."user" SET name=coalesce(changes->>'name',name),phone=coalesce(changes->>'phone',phone),role=coalesce((changes->>'role')::public."Role",role),status=coalesce(changes->>'status',status),"updatedAt"=now() WHERE id=target_id RETURNING * INTO after_row;
 IF after_row.role::text='CUSTOMER' AND NOT EXISTS(SELECT 1 FROM public.customer WHERE "userId"=target_id) THEN
  INSERT INTO public.customer(id,"userId",name,email,phone,"referralSource","updatedAt") VALUES(gen_random_uuid()::text,target_id,after_row.name,after_row.email,after_row.phone,'SELF',now());
 END IF;
 IF after_row.role IS DISTINCT FROM before_row.role OR after_row.status IS DISTINCT FROM before_row.status THEN
  INSERT INTO public.portal_session_revocations(user_id,revoked_before) VALUES(target_id,now()) ON CONFLICT(user_id) DO UPDATE SET revoked_before=excluded.revoked_before;
 END IF;
 INSERT INTO public.portal_audit_events(actor_id,resource,entity_id,before_value,after_value) VALUES(actor_id,'ACCOUNT_UPDATED',target_id,to_jsonb(before_row),to_jsonb(after_row));
 RETURN jsonb_build_object('success',true);
END $$;
REVOKE ALL ON FUNCTION public.portal_change_account(text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_change_account(text,text,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.portal_complete_invitation(actor_id text,account jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE target_id text:=account->>'id';
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."user" WHERE id=actor_id AND role::text='ADMIN' AND status='ACTIVE') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
 IF account->>'role' NOT IN ('CUSTOMER','AGENT','EMPLOYEE','ADMIN') OR length(account->>'name')<2 THEN RAISE EXCEPTION 'Invalid account'; END IF;
 INSERT INTO public."user"(id,name,email,phone,role,status,"emailVerified","phoneNumberVerified","updatedAt") VALUES(target_id,account->>'name',account->>'email',account->>'phone',(account->>'role')::public."Role",'ACTIVE',false,false,now());
 IF account->>'role'='CUSTOMER' THEN
  INSERT INTO public.customer(id,"userId",name,email,phone,"referralSource","updatedAt") VALUES(gen_random_uuid()::text,target_id,account->>'name',account->>'email',account->>'phone','SELF',now());
 END IF;
 INSERT INTO public.portal_audit_events(actor_id,resource,entity_id,after_value) VALUES(actor_id,'ACCOUNT_INVITED',target_id,account);
 RETURN jsonb_build_object('success',true);
END $$;
REVOKE ALL ON FUNCTION public.portal_complete_invitation(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_complete_invitation(text,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.portal_manage_resource(resource text,payload jsonb,actor_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
#variable_conflict use_variable
DECLARE target_id text:=coalesce(nullif(payload->>'id',''),gen_random_uuid()::text); before_data jsonb; after_data jsonb;
 document jsonb; field jsonb; type_id text; field_order integer; doc_order integer:=0;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."user" u WHERE u.id=actor_id AND u.role::text='ADMIN' AND u.status='ACTIVE') THEN RAISE EXCEPTION 'Administrator required'; END IF;
 IF resource='service' THEN
  IF length(trim(payload->>'name')) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'Service name required'; END IF;
  SELECT to_jsonb(s) INTO before_data FROM public.service s WHERE id=target_id;
  INSERT INTO public.service(id,name,description,"isActive","updatedAt") VALUES(target_id,payload->>'name',left(payload->>'description',3000),coalesce((payload->>'active')::boolean,true),now())
  ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,"isActive"=EXCLUDED."isActive","updatedAt"=now() RETURNING to_jsonb(service.*) INTO after_data;
 ELSIF resource='kiosk' THEN
  IF NOT EXISTS(SELECT 1 FROM public."user" u WHERE u.id=payload->>'agentId' AND u.role::text='AGENT' AND u.status='ACTIVE') THEN RAISE EXCEPTION 'Active kiosk operator required'; END IF;
  IF coalesce(length(trim(payload->>'city')),0)<1 OR coalesce(length(trim(payload->>'address')),0)<1 THEN RAISE EXCEPTION 'Enter kiosk city and address'; END IF;
  SELECT to_jsonb(k) INTO before_data FROM public.kiosk k WHERE id=target_id;
  INSERT INTO public.kiosk(id,"agentId",city,address,latitude,longitude,"updatedAt") VALUES(target_id,payload->>'agentId',left(payload->>'city',120),left(payload->>'address',500),'','',now())
  ON CONFLICT(id) DO UPDATE SET "agentId"=EXCLUDED."agentId",city=EXCLUDED.city,address=EXCLUDED.address,"updatedAt"=now() RETURNING to_jsonb(kiosk.*) INTO after_data;
 ELSIF resource='knowledge' THEN
  IF coalesce(length(payload->>'title'),0) NOT BETWEEN 1 AND 200 OR coalesce(length(payload->>'content'),0) NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'Knowledge title and content required'; END IF;
  SELECT to_jsonb(k) INTO before_data FROM public.public_knowledge k WHERE id=target_id::uuid;
  INSERT INTO public.public_knowledge(id,title,content,published) VALUES(target_id::uuid,payload->>'title',payload->>'content',coalesce((payload->>'published')::boolean,false))
  ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,content=EXCLUDED.content,published=EXCLUDED.published,updated_at=now() RETURNING to_jsonb(public_knowledge.*) INTO after_data;
 ELSIF resource='offer' THEN
  IF coalesce(payload->>'code','') !~ '^[A-Z0-9_-]{2,30}$' THEN RAISE EXCEPTION 'Use an uppercase coupon code'; END IF;
  SELECT to_jsonb(o) INTO before_data FROM public.billing_offers o WHERE id=target_id::uuid;
  INSERT INTO public.billing_offers(id,code,discount_minor,active,expires_at) VALUES(target_id::uuid,payload->>'code',(payload->>'discount_minor')::bigint,coalesce((payload->>'active')::boolean,true),nullif(payload->>'expires_at','')::timestamptz)
  ON CONFLICT(id) DO UPDATE SET code=EXCLUDED.code,discount_minor=EXCLUDED.discount_minor,active=EXCLUDED.active,expires_at=EXCLUDED.expires_at,updated_at=now() RETURNING to_jsonb(billing_offers.*) INTO after_data;
 ELSIF resource='callback' THEN
  IF payload->>'status' NOT IN ('PENDING','CONTACTED','CLOSED') THEN RAISE EXCEPTION 'Invalid callback status'; END IF;
  SELECT to_jsonb(c) INTO before_data FROM public.callback_requests c WHERE id=target_id::uuid;
  UPDATE public.callback_requests SET status=payload->>'status' WHERE id=target_id::uuid RETURNING to_jsonb(callback_requests.*) INTO after_data;
  IF after_data IS NULL THEN RAISE EXCEPTION 'Callback not found'; END IF;
 ELSIF resource='schema' THEN
  target_id:=payload->>'serviceId';
  PERFORM 1 FROM public.service WHERE id=target_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Service not found'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(sd)),'[]'::jsonb) INTO before_data FROM public.service_document sd WHERE "serviceId"=target_id;
  DELETE FROM public.service_document WHERE "serviceId"=target_id;
  FOR document IN SELECT jsonb_array_elements(payload->'documents') LOOP
   type_id:=gen_random_uuid()::text;
   INSERT INTO public.document_type(id,name,"updatedAt") VALUES(type_id,document->>'name',now());
   field_order:=0;
   FOR field IN SELECT jsonb_array_elements(document->'fields') LOOP
    INSERT INTO public.document_field(id,"documentTypeId",name,label,"fieldType",required,"order","maxFileSizeMb","allowedMimeTypes","updatedAt")
    VALUES(gen_random_uuid()::text,type_id,'field_'||field_order,field->>'label',(field->>'fieldType')::public."FieldType",coalesce((field->>'required')::boolean,true),field_order,3,ARRAY['application/pdf','image/jpeg','image/png'],now());
    field_order:=field_order+1;
   END LOOP;
   INSERT INTO public.service_document("serviceId","documentTypeId",mandatory,"order") VALUES(target_id,type_id,true,doc_order);
   doc_order:=doc_order+1;
  END LOOP;
  after_data:=payload;
 ELSE RAISE EXCEPTION 'Unsupported resource'; END IF;
 INSERT INTO public.portal_audit_events(actor_id,resource,entity_id,before_value,after_value) VALUES(actor_id,resource,target_id,before_data,after_data);
 RETURN after_data;
END $$;
REVOKE ALL ON FUNCTION public.portal_manage_resource(text,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_manage_resource(text,jsonb,text) TO service_role;
CREATE TABLE IF NOT EXISTS public.extension_sessions (
 token_hash text PRIMARY KEY,user_id text NOT NULL REFERENCES public."user"(id),source_session_id uuid NOT NULL,
 role_at_issue text NOT NULL,expires_at timestamptz NOT NULL,created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.extension_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.extension_sessions FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.extension_sessions TO service_role;
