-- Server-owned account setup and financial mutations. Preserve existing reads.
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
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','accepted','failed')),
 attempts integer NOT NULL DEFAULT 0, available_at timestamptz NOT NULL DEFAULT now(),
 claimed_at timestamptz, provider_message_id text, last_error text, accepted_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portal_email_ready ON public.portal_email_outbox(status,available_at);
ALTER TABLE public.portal_email_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_email_outbox FROM anon, authenticated;
GRANT ALL ON public.portal_email_outbox TO service_role;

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
LANGUAGE sql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
 UPDATE public.portal_email_outbox SET status='sending',claimed_at=now(),attempts=attempts+1
 WHERE id IN (SELECT id FROM public.portal_email_outbox
 WHERE ((status='pending' AND available_at<=now()) OR (status='sending' AND claimed_at<now()-interval '5 minutes'))
 AND attempts<5 ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 10)
 RETURNING *;
$$;
REVOKE ALL ON FUNCTION public.portal_claim_emails() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.portal_claim_emails() TO service_role;

CREATE OR REPLACE FUNCTION public.portal_update_request(request_id text,new_status text,actor_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE item public.service_request;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."user" WHERE id=actor_id AND role::text='ADMIN') THEN RAISE EXCEPTION 'Administrator required'; END IF;
 IF new_status NOT IN ('PENDING','IN_REVIEW','DOCUMENTS_REQUIRED','PROCESSING','COMPLETED','REJECTED','CANCELLED') THEN RAISE EXCEPTION 'Invalid status'; END IF;
 UPDATE public.service_request SET status=new_status::public."ServiceRequestStatus","updatedAt"=now() WHERE id=request_id RETURNING * INTO item;
 IF item.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
 RETURN jsonb_build_object('request',to_jsonb(item),'notification','queued');
END $$;
REVOKE ALL ON FUNCTION public.portal_update_request(text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.portal_update_request(text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.portal_submit_document(request_id text,document_type_id text,field_values jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE doc_id text; item public.service_request; val jsonb;
BEGIN
 SELECT * INTO item FROM public.service_request WHERE id=request_id FOR UPDATE;
 IF item.id IS NULL OR item.status::text IN ('COMPLETED','CANCELLED','REJECTED') THEN RAISE EXCEPTION 'Request unavailable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.service_document WHERE "serviceId"=item."serviceId" AND "documentTypeId"=document_type_id) THEN RAISE EXCEPTION 'Document not required'; END IF;
 IF EXISTS(SELECT 1 FROM public.service_request_document WHERE "serviceRequestId"=request_id AND "documentTypeId"=document_type_id AND status::text='APPROVED') THEN RAISE EXCEPTION 'Approved document cannot be replaced'; END IF;
 SELECT id INTO doc_id FROM public.service_request_document WHERE "serviceRequestId"=request_id AND "documentTypeId"=document_type_id LIMIT 1;
 IF doc_id IS NULL THEN
   doc_id:=gen_random_uuid()::text;
   INSERT INTO public.service_request_document(id,"serviceRequestId","documentTypeId",status,"submittedAt","createdAt","updatedAt") VALUES(doc_id,request_id,document_type_id,'SUBMITTED',now(),now(),now());
 ELSE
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
