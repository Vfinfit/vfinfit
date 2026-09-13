DROP TRIGGER IF EXISTS trg_notify_new_user_webhook ON auth.users;
DROP FUNCTION IF EXISTS public.notify_new_user_webhook();
