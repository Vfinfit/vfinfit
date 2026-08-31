-- ── Optional Migration: Drop Retired Demo Tables & Functions ──────────
-- Note: Run this script only when explicitly confirming no legacy reporting tools consume these tables.

DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.employees CASCADE;
DROP TABLE IF EXISTS public.clients CASCADE;
DROP TABLE IF EXISTS public.requests CASCADE;
DROP TABLE IF EXISTS public.documents CASCADE;
DROP TABLE IF EXISTS public.daily_progress_report CASCADE;
DROP TABLE IF EXISTS public.audit_log_demo CASCADE;

DROP FUNCTION IF EXISTS public.current_user_role();
