-- Run only inside BEGIN / ROLLBACK after the pending migration.
DO $$
DECLARE u text:=gen_random_uuid()::text; c text:=gen_random_uuid()::text; s text:=gen_random_uuid()::text; r text:=gen_random_uuid()::text;
 i uuid:=gen_random_uuid(); invited text:=gen_random_uuid()::text; invoice jsonb; receipt jsonb; repeated jsonb; denied boolean:=false;
BEGIN
 INSERT INTO public."user"(id,name,email,role,"emailVerified","phoneNumberVerified","updatedAt",status) VALUES(u,'Rollback test','rollback-'||u||'@example.test','ADMIN',false,false,now(),'ACTIVE');
 INSERT INTO public.customer(id,"userId",name,email,"referralSource","updatedAt") VALUES(c,u,'Rollback customer','rollback-'||u||'@example.test','SELF',now());
 PERFORM public.portal_complete_invitation(u,jsonb_build_object('id',invited,'name','Invited test','email','invite-'||invited||'@example.test','role','CUSTOMER'));
 IF NOT EXISTS(SELECT 1 FROM public.customer WHERE "userId"=invited) THEN RAISE EXCEPTION 'Invited customer profile missing'; END IF;
 PERFORM public.portal_change_account(u,invited,'{"status":"DISABLED"}'::jsonb);
 IF NOT EXISTS(SELECT 1 FROM public.portal_session_revocations WHERE user_id=invited) THEN RAISE EXCEPTION 'Disabled sessions not revoked'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.portal_audit_events WHERE entity_id=invited AND resource='ACCOUNT_UPDATED') THEN RAISE EXCEPTION 'Account audit missing'; END IF;
 BEGIN PERFORM public.portal_change_account(u,u,'{"status":"DISABLED"}'::jsonb); EXCEPTION WHEN raise_exception THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Administrator could disable self'; END IF;
 denied:=false;
 INSERT INTO public.service(id,name,"updatedAt") VALUES(s,'Rollback service',now());
 INSERT INTO public.service_request(id,"customerId","serviceId","updatedAt",document_schema) VALUES(r,c,s,now(),'[]'::jsonb);
 PERFORM public.portal_manage_resource('schema',jsonb_build_object('serviceId',s,'documents',jsonb_build_array(jsonb_build_object('name','Identity proof','fields',jsonb_build_array(jsonb_build_object('label','File','fieldType','FILE','required',true))))),u);
 IF (SELECT document_schema FROM public.service_request WHERE id=r)<>'[]'::jsonb THEN RAISE EXCEPTION 'Existing document requirements changed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.service_document WHERE "serviceId"=s) THEN RAISE EXCEPTION 'New document requirements were not saved'; END IF;
 invoice:=public.portal_issue_invoice(i,r,u,'{"items":[{"description":"Test","quantity":1,"unit_minor":10000}],"subtotal_minor":10000,"discount_minor":0,"tax_minor":0,"total_minor":10000,"tax_bps":0}'::jsonb);
 IF invoice->>'id'<>i::text THEN RAISE EXCEPTION 'Invoice persistence failed'; END IF;
 receipt:=public.portal_reconcile_invoice(i,r,u,4000,'UPI','test-'||i);
 repeated:=public.portal_reconcile_invoice(i,r,u,4000,'UPI','test-'||i);
 IF receipt->>'id'<>repeated->>'id' THEN RAISE EXCEPTION 'Reconciliation is not idempotent'; END IF;
 BEGIN PERFORM public.portal_reconcile_invoice(i,r,u,7000,'UPI','overpay-'||i); EXCEPTION WHEN raise_exception THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Overpayment was accepted'; END IF;
 denied:=false;
 BEGIN UPDATE public.billing_invoices SET total_minor=1 WHERE id=i; EXCEPTION WHEN raise_exception THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Issued invoice was mutable'; END IF;
 IF (SELECT count(*) FROM public.billing_receipts WHERE invoice_id=i)<>1 THEN RAISE EXCEPTION 'Duplicate receipt was created'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.portal_email_outbox WHERE event_key='INVOICE_ISSUED:'||i) THEN RAISE EXCEPTION 'Invoice email not queued'; END IF;
END $$;
