-- Supabase's Database Webhooks UI feature is broken on this project — its
-- own "Create webhook" flow fails with:
--   ERROR: 3F000: schema "supabase_functions" does not exist
-- That internal schema is normally auto-provisioned by the platform when
-- webhooks are first used; on this project it never was, and there's no
-- dashboard action to fix it (a platform-side gap, not a config mistake).
--
-- pg_net (the extension Database Webhooks itself is built on) IS installed,
-- so this replicates the exact same behavior — an async fire-and-forget
-- HTTP POST on new auth.users rows — with a plain trigger instead of relying
-- on the broken UI wrapper. This is what makes the backend's
-- /api/v1/auth/webhook handler (apps/backend/src/modules/auth/index.ts)
-- actually get called, syncing new signups into the Prisma `user` table and
-- auto-provisioning their Customer record.

create or replace function public.notify_new_user_webhook()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform net.http_post(
    url := 'https://finfit-gamma.vercel.app/api/v1/auth/webhook',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      -- Must match SUPABASE_WEBHOOK_SECRET in the backend's Vercel env vars.
      'x-webhook-secret', '8f3a1c9e6b2d4f7a0e5c8b1d3f6a9e2c'
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', 'users',
      'schema', 'auth',
      'record', to_jsonb(new)
    )
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_new_user_webhook on auth.users;
create trigger trg_notify_new_user_webhook
after insert on auth.users
for each row execute function public.notify_new_user_webhook();
