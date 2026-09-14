-- Complete the non-payment VFinFit workflow. This migration is additive except
-- for replacing the request-transition RPC with its reason-aware signature.

ALTER TYPE public."ServiceRequestStatus" ADD VALUE IF NOT EXISTS 'DRAFT';
ALTER TYPE public."ServiceRequestStatus" ADD VALUE IF NOT EXISTS 'SUBMITTED';
ALTER TYPE public."ServiceRequestStatus" ADD VALUE IF NOT EXISTS 'PAYMENT_PENDING';
ALTER TYPE public."ServiceRequestStatus" ADD VALUE IF NOT EXISTS 'DELIVERED';

ALTER TABLE public.service_request ADD COLUMN IF NOT EXISTS status_reason text;
ALTER TABLE public.document_field_value ADD COLUMN IF NOT EXISTS scan_status text NOT NULL DEFAULT 'signature_validated';
ALTER TABLE public.service_deliverable ADD COLUMN IF NOT EXISTS scan_status text NOT NULL DEFAULT 'signature_validated';

CREATE TABLE IF NOT EXISTS public.portal_pending_registrations (
  auth_user_id text PRIMARY KEY,
  email text NOT NULL,
  name text NOT NULL,
  phone text,
  management_token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portal_pending_registration_email ON public.portal_pending_registrations(lower(email));
ALTER TABLE public.portal_pending_registrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_pending_registrations FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.portal_pending_registrations TO service_role;

CREATE TABLE IF NOT EXISTS public.portal_account_reconciliation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id text NOT NULL,
  email text NOT NULL,
  reason text NOT NULL,
  candidate_customer_ids text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','RESOLVED','REJECTED')),
  resolved_by text REFERENCES public."user"(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS portal_one_pending_reconciliation ON public.portal_account_reconciliation(auth_user_id) WHERE status='PENDING';
ALTER TABLE public.portal_account_reconciliation ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_account_reconciliation FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.portal_account_reconciliation TO service_role;

CREATE TABLE IF NOT EXISTS public.employee_profiles (
  user_id text PRIMARY KEY REFERENCES public."user"(id) ON DELETE CASCADE,
  team text NOT NULL,
  skills text[] NOT NULL DEFAULT '{}',
  permissions jsonb NOT NULL DEFAULT '{"reviewDocuments":true,"updateStatus":true,"deliverDocuments":true}'::jsonb,
  assignment_rules jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.employee_profiles(user_id,team)
SELECT id,'Operations' FROM public."user" WHERE role::text='EMPLOYEE'
ON CONFLICT(user_id) DO NOTHING;
ALTER TABLE public.employee_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.employee_profiles FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.employee_profiles TO service_role;

CREATE TABLE IF NOT EXISTS public.portal_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL UNIQUE,
  recipient_user_id text NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  request_id text REFERENCES public.service_request(id) ON DELETE CASCADE,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portal_notifications_recipient ON public.portal_notifications(recipient_user_id,created_at DESC);
ALTER TABLE public.portal_notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_notifications FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.portal_notifications TO service_role;

CREATE OR REPLACE FUNCTION public.portal_complete_client_registration(p_auth_user_id text,p_verified_email text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE pending public.portal_pending_registrations; matched public.customer; match_count integer; safe_phone text; candidate_ids text[];
BEGIN
 SELECT * INTO pending FROM public.portal_pending_registrations p WHERE p.auth_user_id=p_auth_user_id AND p.consumed_at IS NULL FOR UPDATE;
 IF pending.auth_user_id IS NULL OR pending.expires_at<now() OR lower(trim(pending.email))<>lower(trim(p_verified_email)) THEN RAISE EXCEPTION 'Verified registration is unavailable'; END IF;
 IF EXISTS(SELECT 1 FROM public."user" u WHERE lower(u.email)=lower(trim(p_verified_email)) AND u.id<>p_auth_user_id) THEN
  candidate_ids:=ARRAY(SELECT c.id FROM public.customer c WHERE lower(trim(c.email))=lower(trim(p_verified_email)));
  INSERT INTO public.portal_account_reconciliation(auth_user_id,email,reason,candidate_customer_ids) VALUES(p_auth_user_id,lower(trim(p_verified_email)),'Application account already uses the verified email',candidate_ids) ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('status','RECONCILIATION_REQUIRED');
 END IF;
 SELECT count(*),ARRAY(SELECT c.id FROM public.customer c WHERE lower(trim(c.email))=lower(trim(p_verified_email))) INTO match_count,candidate_ids FROM public.customer c WHERE lower(trim(c.email))=lower(trim(p_verified_email));
 IF match_count>1 OR EXISTS(SELECT 1 FROM public.customer c WHERE lower(trim(c.email))=lower(trim(p_verified_email)) AND c."userId" IS NOT NULL AND c."userId"<>p_auth_user_id) THEN
  INSERT INTO public.portal_account_reconciliation(auth_user_id,email,reason,candidate_customer_ids) VALUES(p_auth_user_id,lower(trim(p_verified_email)),'Multiple or conflicting client records match the verified email',candidate_ids) ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('status','RECONCILIATION_REQUIRED');
 END IF;
 safe_phone:=nullif(trim(pending.phone),'');
 IF safe_phone IS NOT NULL AND EXISTS(SELECT 1 FROM public."user" u WHERE u.phone=safe_phone AND u.id<>p_auth_user_id) THEN safe_phone:=NULL; END IF;
 INSERT INTO public."user"(id,name,email,phone,role,status,"emailVerified","phoneNumberVerified","updatedAt")
 VALUES(p_auth_user_id,pending.name,lower(trim(p_verified_email)),safe_phone,'CUSTOMER','ACTIVE',true,false,now())
 ON CONFLICT(id) DO UPDATE SET email=EXCLUDED.email,"emailVerified"=true,"updatedAt"=now();
 IF match_count=1 THEN
  SELECT * INTO matched FROM public.customer c WHERE lower(trim(c.email))=lower(trim(p_verified_email)) FOR UPDATE;
  UPDATE public.customer SET "userId"=p_auth_user_id,name=coalesce(name,pending.name),phone=coalesce(phone,pending.phone),"updatedAt"=now() WHERE id=matched.id;
 ELSE
  INSERT INTO public.customer(id,"userId",name,email,phone,"referralSource","updatedAt") VALUES(gen_random_uuid()::text,p_auth_user_id,pending.name,lower(trim(p_verified_email)),pending.phone,'SELF',now()) RETURNING * INTO matched;
 END IF;
 UPDATE public.portal_pending_registrations SET consumed_at=now(),updated_at=now() WHERE auth_user_id=p_auth_user_id;
 RETURN jsonb_build_object('status','COMPLETED','customer_id',coalesce(matched.id,(SELECT c.id FROM public.customer c WHERE c."userId"=p_auth_user_id LIMIT 1)));
END $$;
REVOKE ALL ON FUNCTION public.portal_complete_client_registration(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_complete_client_registration(text,text) TO service_role;

DROP FUNCTION IF EXISTS public.portal_update_request(text,text,text);
CREATE OR REPLACE FUNCTION public.portal_update_request(p_request_id text,p_new_status text,p_actor_id text,p_reason text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE item public.service_request; previous public.service_request; actor_role text; actor_customer text; actor_kiosk text;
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
 ELSIF actor_role NOT IN ('ADMIN','CUSTOMER','AGENT','EMPLOYEE') THEN RAISE EXCEPTION 'Authorized actor required';
 END IF;
 IF p_new_status NOT IN ('DRAFT','SUBMITTED','PENDING','IN_REVIEW','DOCUMENTS_REQUIRED','PROCESSING','PAYMENT_PENDING','COMPLETED','DELIVERED','REJECTED','CANCELLED') THEN RAISE EXCEPTION 'Invalid status'; END IF;
 IF actor_role<>'ADMIN' AND NOT (
  (previous.status::text='DRAFT' AND p_new_status IN ('SUBMITTED','CANCELLED')) OR
  (previous.status::text IN ('SUBMITTED','PENDING') AND p_new_status IN ('IN_REVIEW','CANCELLED')) OR
  (previous.status::text='IN_REVIEW' AND p_new_status IN ('DOCUMENTS_REQUIRED','PROCESSING','PAYMENT_PENDING','REJECTED','CANCELLED')) OR
  (previous.status::text='DOCUMENTS_REQUIRED' AND p_new_status IN ('IN_REVIEW','PROCESSING','CANCELLED')) OR
  (previous.status::text='PROCESSING' AND p_new_status IN ('DOCUMENTS_REQUIRED','PAYMENT_PENDING','COMPLETED','CANCELLED')) OR
  (previous.status::text='PAYMENT_PENDING' AND p_new_status IN ('PROCESSING','COMPLETED','CANCELLED')) OR
  (previous.status::text='COMPLETED' AND p_new_status='DELIVERED')
 ) THEN RAISE EXCEPTION 'Invalid status transition'; END IF;
 UPDATE public.service_request SET status=p_new_status::public."ServiceRequestStatus",status_reason=trim(p_reason),"updatedAt"=now() WHERE id=p_request_id RETURNING * INTO item;
 INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason) VALUES(p_request_id,p_actor_id,previous.status::text,p_new_status,trim(p_reason));
 RETURN jsonb_build_object('request',to_jsonb(item),'notification','queued');
END $$;
REVOKE ALL ON FUNCTION public.portal_update_request(text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_update_request(text,text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION portal_private.queue_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE recipient_email text; recipient_user text; event_name text; event_key_value text; details jsonb; title_value text; body_value text;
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
 ELSIF TG_TABLE_NAME='payment' THEN
   IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW."refundAmount" IS NOT DISTINCT FROM OLD."refundAmount" THEN RETURN NEW; END IF;
   IF NEW.status::text NOT IN ('PENDING','COMPLETED','REFUNDED','PARTIALLY_REFUNDED') THEN RETURN NEW; END IF;
   SELECT c.email,c."userId" INTO recipient_email,recipient_user FROM public.customer c WHERE c.id=NEW."customerId";
   event_name:=CASE WHEN NEW.status::text='COMPLETED' THEN 'PAYMENT_RECEIVED' WHEN NEW.status::text IN ('REFUNDED','PARTIALLY_REFUNDED') THEN 'PAYMENT_REFUNDED' ELSE 'PAYMENT_REQUESTED' END;
   event_key_value:=event_name||':'||NEW.id||':'||coalesce(NEW."refundAmount",0)::text;
   details:=jsonb_build_object('request_id',NEW."serviceRequestId",'payment_id',NEW.id,'status',NEW.status::text,'amount',NEW."totalAmount",'refund',NEW."refundAmount",'currency',NEW.currency);
   title_value:='Payment update';body_value:='Your payment record is now '||replace(NEW.status::text,'_',' ');
 ELSE
   IF NEW."emailVerified" IS NOT TRUE OR (TG_OP='UPDATE' AND OLD."emailVerified" IS TRUE) THEN RETURN NEW; END IF;
   recipient_email:=NEW.email;recipient_user:=NEW.id;event_name:='ACCOUNT_VERIFIED';event_key_value:=event_name||':'||NEW.id;
   details:=jsonb_build_object('name',NEW.name);title_value:='Account verified';body_value:='Your VFinFit account is ready.';
 END IF;
 IF recipient_email IS NOT NULL AND recipient_email LIKE '%@%' THEN INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload) VALUES(event_key_value,event_name,recipient_email,details) ON CONFLICT(event_key) DO NOTHING; END IF;
 IF recipient_user IS NOT NULL THEN INSERT INTO public.portal_notifications(event_key,recipient_user_id,event_type,title,body,request_id) VALUES(event_key_value,recipient_user,event_name,title_value,body_value,CASE WHEN TG_TABLE_NAME='service_request' THEN NEW.id WHEN TG_TABLE_NAME='payment' THEN NEW."serviceRequestId" ELSE NULL END) ON CONFLICT(event_key) DO NOTHING; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION portal_private.queue_event() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.portal_resolve_reconciliation(p_reconciliation_id uuid,p_customer_id text,p_actor_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE rec public.portal_account_reconciliation; pending public.portal_pending_registrations;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."user" WHERE id=p_actor_id AND role::text='ADMIN' AND status='ACTIVE') THEN RAISE EXCEPTION 'Administrator required'; END IF;
 SELECT * INTO rec FROM public.portal_account_reconciliation WHERE id=p_reconciliation_id AND status='PENDING' FOR UPDATE;
 IF rec.id IS NULL OR NOT p_customer_id=ANY(rec.candidate_customer_ids) THEN RAISE EXCEPTION 'Reconciliation record or customer is invalid'; END IF;
 SELECT * INTO pending FROM public.portal_pending_registrations WHERE auth_user_id=rec.auth_user_id FOR UPDATE;
 IF pending.auth_user_id IS NULL THEN RAISE EXCEPTION 'Pending registration unavailable'; END IF;
 IF EXISTS(SELECT 1 FROM public.customer WHERE "userId"=rec.auth_user_id AND id<>p_customer_id) THEN RAISE EXCEPTION 'Identity already linked to another customer'; END IF;
 INSERT INTO public."user"(id,name,email,phone,role,status,"emailVerified","phoneNumberVerified","updatedAt") VALUES(rec.auth_user_id,pending.name,rec.email,nullif(pending.phone,''),'CUSTOMER','ACTIVE',true,false,now()) ON CONFLICT(id) DO UPDATE SET email=EXCLUDED.email,"emailVerified"=true,"updatedAt"=now();
 UPDATE public.customer SET "userId"=rec.auth_user_id,"updatedAt"=now() WHERE id=p_customer_id AND "userId" IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Selected customer is already linked'; END IF;
 UPDATE public.portal_pending_registrations SET consumed_at=now(),updated_at=now() WHERE auth_user_id=rec.auth_user_id;
 UPDATE public.portal_account_reconciliation SET status='RESOLVED',resolved_by=p_actor_id,resolved_at=now() WHERE id=rec.id;
 INSERT INTO public.portal_audit_events(actor_id,resource,entity_id,after_value) VALUES(p_actor_id,'ACCOUNT_RECONCILED',rec.auth_user_id,jsonb_build_object('customer_id',p_customer_id,'email',rec.email));
 RETURN jsonb_build_object('success',true);
END $$;
REVOKE ALL ON FUNCTION public.portal_resolve_reconciliation(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_resolve_reconciliation(uuid,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.portal_create_request(
  p_request_id text,p_service_id text,p_customer_id text,p_actor_id text,p_notes text,p_submit boolean
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE actor_role text; actor_customer text; actor_kiosk text; existing public.service_request; created public.service_request; schema_snapshot jsonb; initial_status text;
BEGIN
 SELECT role::text INTO actor_role FROM public."user" WHERE id=p_actor_id AND status='ACTIVE';
 IF actor_role NOT IN ('ADMIN','CUSTOMER','AGENT') THEN RAISE EXCEPTION 'Authorized account required'; END IF;
 SELECT id INTO actor_customer FROM public.customer WHERE "userId"=p_actor_id;
 SELECT id INTO actor_kiosk FROM public.kiosk WHERE "agentId"=p_actor_id;
 IF actor_role='CUSTOMER' AND actor_customer IS DISTINCT FROM p_customer_id THEN RAISE EXCEPTION 'Client ownership required'; END IF;
 IF actor_role='AGENT' AND (actor_kiosk IS NULL OR NOT EXISTS(SELECT 1 FROM public.customer WHERE id=p_customer_id AND "referredByKioskId"=actor_kiosk)) THEN RAISE EXCEPTION 'Assigned kiosk customer required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.service WHERE id=p_service_id AND "isActive"=true) THEN RAISE EXCEPTION 'Active service required'; END IF;
 SELECT * INTO existing FROM public.service_request WHERE id=p_request_id;
 IF existing.id IS NOT NULL THEN
  IF existing."serviceId"<>p_service_id OR existing."customerId"<>p_customer_id THEN RAISE EXCEPTION 'Request identifier already used'; END IF;
  RETURN jsonb_build_object('request',to_jsonb(existing),'created',false);
 END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('serviceId',sd."serviceId",'documentTypeId',sd."documentTypeId",'mandatory',sd.mandatory,'type',to_jsonb(dt)||jsonb_build_object('fields',coalesce((SELECT jsonb_agg(to_jsonb(df) ORDER BY df."order") FROM public.document_field df WHERE df."documentTypeId"=dt.id),'[]'::jsonb))) ORDER BY sd."order"),'[]'::jsonb)
 INTO schema_snapshot FROM public.service_document sd JOIN public.document_type dt ON dt.id=sd."documentTypeId" WHERE sd."serviceId"=p_service_id;
 initial_status:=CASE WHEN p_submit THEN 'SUBMITTED' ELSE 'DRAFT' END;
 INSERT INTO public.service_request(id,"serviceId","customerId",notes,status,status_reason,document_schema,"submittedByKioskId","createdAt","updatedAt")
 VALUES(p_request_id,p_service_id,p_customer_id,left(coalesce(p_notes,''),3000),initial_status::public."ServiceRequestStatus",CASE WHEN p_submit THEN 'Application submitted' ELSE 'Draft saved' END,schema_snapshot,CASE WHEN actor_role='AGENT' THEN actor_kiosk ELSE NULL END,now(),now()) RETURNING * INTO created;
 INSERT INTO public.application_history(request_id,actor_id,previous_status,new_status,reason) VALUES(created.id,p_actor_id,NULL,initial_status,created.status_reason);
 RETURN jsonb_build_object('request',to_jsonb(created),'created',true);
END $$;
REVOKE ALL ON FUNCTION public.portal_create_request(text,text,text,text,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_create_request(text,text,text,text,text,boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.portal_manage_service(p_payload jsonb,p_actor_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE target_id text:=coalesce(nullif(p_payload->>'id',''),gen_random_uuid()::text); before_data jsonb; after_data jsonb; price numeric; active_price numeric;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."user" WHERE id=p_actor_id AND role::text='ADMIN' AND status='ACTIVE') THEN RAISE EXCEPTION 'Administrator required'; END IF;
 IF coalesce(length(trim(p_payload->>'name')),0) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'Service name required'; END IF;
 IF coalesce(length(p_payload->>'description'),0)>3000 OR coalesce(length(p_payload->>'category'),0)>80 THEN RAISE EXCEPTION 'Service details are too long'; END IF;
 IF coalesce(p_payload->>'displayOrder','0') !~ '^-?[0-9]{1,6}$' THEN RAISE EXCEPTION 'Invalid display order'; END IF;
 IF nullif(p_payload->>'basePrice','') IS NOT NULL AND p_payload->>'basePrice' !~ '^[0-9]{1,9}([.][0-9]{1,2})?$' THEN RAISE EXCEPTION 'Invalid service price'; END IF;
 SELECT to_jsonb(s) INTO before_data FROM public.service s WHERE id=target_id;
 INSERT INTO public.service(id,name,description,"isActive",category,"displayOrder","updatedAt")
 VALUES(target_id,trim(p_payload->>'name'),left(p_payload->>'description',3000),coalesce((p_payload->>'active')::boolean,true),nullif(trim(p_payload->>'category'),''),coalesce((p_payload->>'displayOrder')::integer,0),now())
 ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,"isActive"=EXCLUDED."isActive",category=EXCLUDED.category,"displayOrder"=EXCLUDED."displayOrder","updatedAt"=now() RETURNING to_jsonb(service.*) INTO after_data;
 IF nullif(p_payload->>'basePrice','') IS NOT NULL THEN
  price:=(p_payload->>'basePrice')::numeric;
  SELECT "basePrice" INTO active_price FROM public.service_pricing WHERE "serviceId"=target_id AND "isActive"=true ORDER BY "createdAt" DESC LIMIT 1;
  IF active_price IS DISTINCT FROM price THEN
   UPDATE public.service_pricing SET "isActive"=false,"validTo"=now(),"updatedAt"=now() WHERE "serviceId"=target_id AND "isActive"=true;
   INSERT INTO public.service_pricing(id,"serviceId","basePrice",currency,label,"isActive","validFrom","createdAt","updatedAt") VALUES(gen_random_uuid()::text,target_id,price,'INR','Standard',true,now(),now(),now());
  END IF;
 END IF;
 INSERT INTO public.portal_audit_events(actor_id,resource,entity_id,before_value,after_value) VALUES(p_actor_id,'service',target_id,before_data,after_data||jsonb_build_object('basePrice',price));
 RETURN after_data||jsonb_build_object('basePrice',price);
END $$;
REVOKE ALL ON FUNCTION public.portal_manage_service(jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_manage_service(jsonb,text) TO service_role;

CREATE OR REPLACE FUNCTION public.portal_update_employee_profile(p_user_id text,p_profile jsonb,p_actor_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE updated public.employee_profiles;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."user" WHERE id=p_actor_id AND role::text='ADMIN' AND status='ACTIVE') THEN RAISE EXCEPTION 'Administrator required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public."user" WHERE id=p_user_id AND role::text='EMPLOYEE') THEN RAISE EXCEPTION 'Employee account required'; END IF;
 IF coalesce(length(trim(p_profile->>'team')),0) NOT BETWEEN 2 AND 120 THEN RAISE EXCEPTION 'Employee team required'; END IF;
 INSERT INTO public.employee_profiles(user_id,team,skills,permissions,assignment_rules,active)
 VALUES(p_user_id,trim(p_profile->>'team'),coalesce(ARRAY(SELECT jsonb_array_elements_text(p_profile->'skills')),'{}'),coalesce(p_profile->'permissions','{}'::jsonb),coalesce(p_profile->'assignmentRules','{}'::jsonb),coalesce((p_profile->>'active')::boolean,true))
 ON CONFLICT(user_id) DO UPDATE SET team=EXCLUDED.team,skills=EXCLUDED.skills,permissions=EXCLUDED.permissions,assignment_rules=EXCLUDED.assignment_rules,active=EXCLUDED.active,updated_at=now() RETURNING * INTO updated;
 INSERT INTO public.portal_audit_events(actor_id,resource,entity_id,after_value) VALUES(p_actor_id,'employee_profile',p_user_id,to_jsonb(updated));
 RETURN to_jsonb(updated);
END $$;
REVOKE ALL ON FUNCTION public.portal_update_employee_profile(text,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_update_employee_profile(text,jsonb,text) TO service_role;

CREATE OR REPLACE FUNCTION public.portal_submit_document(request_id text,document_type_id text,field_values jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE doc_id text; item public.service_request; val jsonb;
BEGIN
 SELECT * INTO item FROM public.service_request WHERE id=request_id FOR UPDATE;
 IF item.id IS NULL OR item.status::text IN ('COMPLETED','DELIVERED','CANCELLED','REJECTED') THEN RAISE EXCEPTION 'Request unavailable'; END IF;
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
  INSERT INTO public.document_field_value(id,"serviceRequestDocumentId","fieldId","textValue","fileUrl","fileName","fileSize","mimeType",scan_status,"createdAt","updatedAt")
  VALUES(gen_random_uuid()::text,doc_id,val->>'fieldId',val->>'textValue',val->>'fileUrl',val->>'fileName',(val->>'fileSize')::integer,val->>'mimeType',coalesce(val->>'scanStatus','signature_validated'),now(),now());
 END LOOP;
 RETURN jsonb_build_object('document_id',doc_id);
END $$;
REVOKE ALL ON FUNCTION public.portal_submit_document(text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_submit_document(text,text,jsonb) TO service_role;
