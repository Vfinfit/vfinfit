-- Keep admin and client application views synchronized through Supabase Realtime.
-- The guarded block is safe on projects where the table is already published.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.service_request;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END $$;

ALTER TABLE public.service_request REPLICA IDENTITY FULL;
