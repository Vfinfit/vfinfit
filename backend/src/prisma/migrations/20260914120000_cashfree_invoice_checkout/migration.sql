CREATE TABLE IF NOT EXISTS public.billing_payment_attempts (
 id uuid PRIMARY KEY, order_id text NOT NULL UNIQUE, invoice_id uuid NOT NULL REFERENCES public.billing_invoices(id),
 request_id text NOT NULL REFERENCES public.service_request(id), customer_user_id text NOT NULL REFERENCES public."user"(id),
 amount_minor bigint NOT NULL CHECK(amount_minor>0), currency text NOT NULL DEFAULT 'INR' CHECK(currency='INR'),
 environment text NOT NULL CHECK(environment IN ('sandbox','production')), status text NOT NULL CHECK(status IN ('CREATED','ACTIVE','FAILED','PAID')),
 cf_order_id text, cf_payment_id text UNIQUE, bank_reference text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), paid_at timestamptz
);
CREATE INDEX IF NOT EXISTS billing_payment_attempt_invoice ON public.billing_payment_attempts(invoice_id,created_at DESC);
ALTER TABLE public.billing_payment_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.billing_payment_attempts FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.billing_payment_attempts TO service_role;

ALTER TABLE public.billing_receipts DROP CONSTRAINT IF EXISTS billing_receipts_method_check;
ALTER TABLE public.billing_receipts ADD CONSTRAINT billing_receipts_method_check CHECK(method IN ('UPI','BANK_TRANSFER','CASH','CASHFREE'));

CREATE OR REPLACE FUNCTION public.portal_reconcile_cashfree_payment(p_attempt_id uuid,p_cf_payment_id text,p_bank_reference text) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE attempt public.billing_payment_attempts; item public.billing_invoices; receipt public.billing_receipts; paid bigint;
BEGIN
 SELECT * INTO attempt FROM public.billing_payment_attempts WHERE id=p_attempt_id FOR UPDATE;
 IF attempt.id IS NULL THEN RAISE EXCEPTION 'Payment attempt not found'; END IF;
 IF attempt.status='PAID' THEN SELECT * INTO receipt FROM public.billing_receipts WHERE method='CASHFREE' AND reference=attempt.cf_payment_id; RETURN jsonb_build_object('attempt',to_jsonb(attempt),'receipt',to_jsonb(receipt)); END IF;
 IF p_cf_payment_id IS NULL OR length(p_cf_payment_id)<3 THEN RAISE EXCEPTION 'Cashfree payment reference required'; END IF;
 SELECT * INTO item FROM public.billing_invoices WHERE id=attempt.invoice_id FOR UPDATE;
 SELECT coalesce(sum(amount_minor),0) INTO paid FROM public.billing_receipts WHERE invoice_id=item.id;
 IF paid+attempt.amount_minor>item.total_minor THEN RAISE EXCEPTION 'Payment exceeds invoice balance'; END IF;
 INSERT INTO public.billing_receipts(number,invoice_id,actor_id,amount_minor,method,reference)
 VALUES('RC-'||to_char(now(),'YYYY')||'-'||lpad(nextval('public.billing_number_seq')::text,7,'0'),item.id,attempt.customer_user_id,attempt.amount_minor,'CASHFREE',p_cf_payment_id) RETURNING * INTO receipt;
 UPDATE public.billing_payment_attempts SET status='PAID',cf_payment_id=p_cf_payment_id,bank_reference=nullif(p_bank_reference,''),paid_at=now(),updated_at=now() WHERE id=attempt.id RETURNING * INTO attempt;
 IF item.customer_snapshot->>'email' IS NOT NULL THEN INSERT INTO public.portal_email_outbox(event_key,event_type,recipient,payload) VALUES('RECEIPT_ISSUED:'||receipt.id,'RECEIPT_ISSUED',item.customer_snapshot->>'email',jsonb_build_object('receipt_number',receipt.number,'invoice_number',item.number,'amount',receipt.amount_minor/100.0,'currency','INR')) ON CONFLICT DO NOTHING; END IF;
 INSERT INTO public.portal_notifications(event_key,recipient_user_id,event_type,title,body,request_id) VALUES('RECEIPT_ISSUED:'||receipt.id,attempt.customer_user_id,'RECEIPT_ISSUED','Payment received','Receipt '||receipt.number||' is ready in your portal.',attempt.request_id) ON CONFLICT DO NOTHING;
 RETURN jsonb_build_object('attempt',to_jsonb(attempt),'receipt',to_jsonb(receipt));
END $$;
REVOKE ALL ON FUNCTION public.portal_reconcile_cashfree_payment(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.portal_reconcile_cashfree_payment(uuid,text,text) TO service_role;
