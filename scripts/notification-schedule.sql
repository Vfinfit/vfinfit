-- Apply after the API and outbox migration are live. Credentials are supplied
-- separately to Vault; this file intentionally contains no secrets.
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('vfinfit-notification-dispatch','*/2 * * * *',$job$
 SELECT net.http_post(
  url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='vfinfit_notification_url'),
  headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||(SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='vfinfit_cron_secret')),
  body := '{}'::jsonb,
  timeout_milliseconds := 10000
 ) WHERE EXISTS(SELECT 1 FROM public.portal_email_outbox WHERE status IN ('pending','sending'))
    OR EXISTS(SELECT 1 FROM public.portal_delivery_outbox WHERE status IN ('pending','sending'));
$job$);
