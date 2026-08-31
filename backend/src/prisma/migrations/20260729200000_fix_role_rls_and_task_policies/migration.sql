-- Two problems found while wiring up the mobile app's task screen:
--
-- 1. Every existing "admin full access" / "agent can read all X" RLS policy
--    (on user/customer/payment/service_request) checks
--    auth.jwt() -> 'app_metadata' ->> 'role'. Nothing in this codebase has
--    ever set app_metadata.role (confirmed empty on real accounts) — these
--    policies have silently never matched anyone. Any direct client-side
--    Supabase query gated by them returns an empty result set (not an
--    error), which is why the mobile app can see fewer rows than the web
--    dashboard for the same admin/agent: web mostly reads through the
--    backend API (Prisma, no RLS involved) while mobile queries Supabase
--    directly for some screens.
--
--    Fix: a SECURITY DEFINER helper (public.app_user_role() — named to avoid
--    colliding with a pre-existing, unrelated public.current_user_role()
--    left over from a retired profiles/employees/clients/ceo-role demo
--    schema; that schema and its policies are untouched here) reads the real
--    role from public."user" (the single source of truth — see
--    auth-middleware.ts / user.service.ts) and every policy is rewritten to
--    use it instead of the dead JWT claim. SECURITY DEFINER is required here,
--    not optional — a plain subquery against public."user" from a policy
--    defined ON public."user" itself would recurse into RLS evaluation again.
--
-- 2. "user can update own row" / "user can upsert own row" only ever
--    checked ownership (id = auth.uid()), not which columns changed. Any
--    signed-in user could call supabase.from("user").update({role:"ADMIN"})
--    directly (bypassing the app entirely) and self-promote. A trigger now
--    blocks role changes/role-on-insert for anon/authenticated requests —
--    the backend's admin endpoints (Prisma, a different DB role) are
--    unaffected.

create or replace function public.app_user_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role::text from public."user" where id = (auth.uid())::text
$$;

-- ── Role-escalation guard on public."user" ──────────────────────────────
create or replace function public.enforce_client_role_immutable()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() in ('authenticated', 'anon') then
    if TG_OP = 'INSERT' then
      new.role := 'CUSTOMER';
    elsif TG_OP = 'UPDATE' and new.role is distinct from old.role then
      raise exception 'role cannot be changed via the client; use the admin API';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_client_role_immutable on public."user";
create trigger trg_enforce_client_role_immutable
before insert or update on public."user"
for each row execute function public.enforce_client_role_immutable();

-- ── Rewrite existing admin/agent policies to use the real role ──────────
drop policy if exists "admin full access user" on public."user";
create policy "admin full access user" on public."user" for all
  using (public.app_user_role() = 'ADMIN')
  with check (public.app_user_role() = 'ADMIN');

drop policy if exists "admin full access customer" on public."customer";
create policy "admin full access customer" on public."customer" for all
  using (public.app_user_role() = 'ADMIN')
  with check (public.app_user_role() = 'ADMIN');

drop policy if exists "agent can read all customers" on public."customer";
create policy "agent can read all customers" on public."customer" for select
  using (public.app_user_role() = 'AGENT');

drop policy if exists "admin full access payment" on public."payment";
create policy "admin full access payment" on public."payment" for all
  using (public.app_user_role() = 'ADMIN')
  with check (public.app_user_role() = 'ADMIN');

drop policy if exists "agent can read all payments" on public."payment";
create policy "agent can read all payments" on public."payment" for select
  using (public.app_user_role() = 'AGENT');

drop policy if exists "admin full access service_request" on public."service_request";
create policy "admin full access service_request" on public."service_request" for all
  using (public.app_user_role() = 'ADMIN')
  with check (public.app_user_role() = 'ADMIN');

drop policy if exists "agent can read all service requests" on public."service_request";
create policy "agent can read all service requests" on public."service_request" for select
  using (public.app_user_role() = 'AGENT');

-- ── task table policies ──────────────────────────────────────────────────
-- Table existed with RLS enabled and zero policies, so every read/write was
-- silently denied. "employee reads own tasks" / "employee updates own task
-- status" (agent-scoped SELECT/UPDATE) already existed by the time this
-- migration ran — only the ADMIN full-access policy was actually missing.
drop policy if exists "admin full access task" on public."task";
create policy "admin full access task" on public."task" for all
  using (public.app_user_role() = 'ADMIN')
  with check (public.app_user_role() = 'ADMIN');
