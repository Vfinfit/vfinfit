-- Internal staff task assignment (admin -> agent). The mobile admin "Assign
-- Task" screen (apps/mobile/app/(admin)/tasks.tsx) already queried this
-- table directly via Supabase before it existed — this migration is what
-- makes that screen actually work instead of silently erroring/empty.
CREATE TYPE "TaskStatus" AS ENUM ('todo', 'in_progress', 'done');

CREATE TABLE "task" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'todo',
    "assignedToUserId" TEXT NOT NULL,
    "assignedByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "task_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "task_assignedToUserId_idx" ON "task"("assignedToUserId");
CREATE INDEX "task_assignedByUserId_idx" ON "task"("assignedByUserId");

ALTER TABLE "task" ADD CONSTRAINT "task_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "task" ADD CONSTRAINT "task_assignedByUserId_fkey" FOREIGN KEY ("assignedByUserId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RLS: mobile reads/writes this table directly via the Supabase client
-- (anon key + user JWT), same pattern as "customer"/"service_request"/
-- "payment". Mirror whatever policy shape those tables use in the Supabase
-- dashboard (not tracked in this repo's migrations) — at minimum:
--   - ADMIN: full read/write
--   - AGENT: read/update rows where assignedToUserId = auth.uid()
-- ENABLE ROW LEVEL SECURITY and the policies themselves must be added in
-- the Supabase dashboard/SQL editor; this migration only creates the table.
ALTER TABLE "task" ENABLE ROW LEVEL SECURITY;
