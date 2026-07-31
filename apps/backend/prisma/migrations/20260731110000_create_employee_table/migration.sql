-- Create Employee Table
CREATE TABLE IF NOT EXISTS "public"."employee" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "auth_id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "profile_image" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "joining_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_assigned" TIMESTAMP(3),

    CONSTRAINT "employee_pkey" PRIMARY KEY ("id")
);

-- Create Indexes for Employee
CREATE UNIQUE INDEX IF NOT EXISTS "employee_email_key" ON "public"."employee"("email");
CREATE INDEX IF NOT EXISTS "employee_auth_id_idx" ON "public"."employee"("auth_id");

-- Create Notification Table
CREATE TABLE IF NOT EXISTS "public"."notification" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'TASK_ASSIGNED',
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "employee_id" TEXT,
    "user_id" TEXT,
    "task_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_pkey" PRIMARY KEY ("id")
);

-- Indexes for Notification
CREATE INDEX IF NOT EXISTS "notification_employee_id_idx" ON "public"."notification"("employee_id");
CREATE INDEX IF NOT EXISTS "notification_user_id_idx" ON "public"."notification"("user_id");
CREATE INDEX IF NOT EXISTS "notification_task_id_idx" ON "public"."notification"("task_id");

-- Add assigned_employee_id to task table
ALTER TABLE "public"."task" ADD COLUMN IF NOT EXISTS "assigned_employee_id" TEXT;
CREATE INDEX IF NOT EXISTS "task_assigned_employee_id_idx" ON "public"."task"("assigned_employee_id");

-- Add Foreign Keys
ALTER TABLE "public"."task" DROP CONSTRAINT IF EXISTS "task_assigned_employee_id_fkey";
ALTER TABLE "public"."task" ADD CONSTRAINT "task_assigned_employee_id_fkey" FOREIGN KEY ("assigned_employee_id") REFERENCES "public"."employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public"."notification" DROP CONSTRAINT IF EXISTS "notification_employee_id_fkey";
ALTER TABLE "public"."notification" ADD CONSTRAINT "notification_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "public"."employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."notification" DROP CONSTRAINT IF EXISTS "notification_task_id_fkey";
ALTER TABLE "public"."notification" ADD CONSTRAINT "notification_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Enable Row Level Security
ALTER TABLE "public"."employee" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."notification" ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE "public"."employee" TO "service_role";
GRANT SELECT ON TABLE "public"."employee" TO "authenticated";

GRANT ALL ON TABLE "public"."notification" TO "service_role";
GRANT SELECT, UPDATE ON TABLE "public"."notification" TO "authenticated";

-- Seed Employee Table from existing User Table rows
INSERT INTO "public"."employee" (
    "id",
    "auth_id",
    "full_name",
    "email",
    "phone",
    "department",
    "designation",
    "profile_image",
    "active",
    "joining_date",
    "created_at",
    "updated_at",
    "last_assigned"
)
SELECT
    gen_random_uuid()::text AS "id",
    u."id" AS "auth_id",
    u."name" AS "full_name",
    u."email" AS "email",
    u."phone" AS "phone",
    CASE
        WHEN u."role" = 'ADMIN' THEN 'Executive'
        WHEN u."role" = 'AGENT' THEN 'Operations'
        ELSE 'General'
    END AS "department",
    CASE
        WHEN u."role" = 'ADMIN' THEN 'Administrator'
        WHEN u."role" = 'AGENT' THEN 'Kiosk Agent'
        ELSE 'Staff'
    END AS "designation",
    u."image" AS "profile_image",
    true AS "active",
    u."createdAt" AS "joining_date",
    u."createdAt" AS "created_at",
    u."updatedAt" AS "updated_at",
    NULL AS "last_assigned"
FROM "public"."user" u
ON CONFLICT ("email") DO UPDATE SET
    "auth_id" = EXCLUDED."auth_id",
    "full_name" = EXCLUDED."full_name",
    "phone" = EXCLUDED."phone",
    "profile_image" = EXCLUDED."profile_image",
    "updated_at" = CURRENT_TIMESTAMP;

-- Trigger Function: Auto-sync new/updated users into employee table
CREATE OR REPLACE FUNCTION public.handle_user_employee_sync()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.employee (
        id, auth_id, full_name, email, phone, department, designation, profile_image, active, joining_date, created_at, updated_at, last_assigned
    )
    VALUES (
        gen_random_uuid()::text,
        NEW."id",
        NEW."name",
        NEW."email",
        NEW."phone",
        CASE WHEN NEW."role" = 'ADMIN' THEN 'Executive' WHEN NEW."role" = 'AGENT' THEN 'Operations' ELSE 'General' END,
        CASE WHEN NEW."role" = 'ADMIN' THEN 'Administrator' WHEN NEW."role" = 'AGENT' THEN 'Kiosk Agent' ELSE 'Staff' END,
        NEW."image",
        true,
        NEW."createdAt",
        NEW."createdAt",
        NEW."updatedAt",
        NULL
    )
    ON CONFLICT (email) DO UPDATE SET
        auth_id = EXCLUDED.auth_id,
        full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        profile_image = EXCLUDED.profile_image,
        updated_at = CURRENT_TIMESTAMP;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_sync_user_to_employee ON public.user;
CREATE TRIGGER trg_sync_user_to_employee
AFTER INSERT OR UPDATE OF name, email, phone, role, image ON public.user
FOR EACH ROW
EXECUTE FUNCTION public.handle_user_employee_sync();

-- Trigger Function: Auto-update employee.last_assigned and insert notification on task assignment
CREATE OR REPLACE FUNCTION public.handle_task_assignment_notification()
RETURNS TRIGGER AS $$
BEGIN
    -- Case 1: Assigned directly via assigned_employee_id
    IF NEW.assigned_employee_id IS NOT NULL THEN
        UPDATE public.employee
        SET last_assigned = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.assigned_employee_id;

        INSERT INTO public.notification (id, title, message, type, is_read, employee_id, user_id, task_id, created_at, updated_at)
        VALUES (
            gen_random_uuid()::text,
            'New Task Assigned: ' || NEW.title,
            COALESCE(NEW.description, 'A new task has been assigned by CEO/Admin.'),
            'TASK_ASSIGNED',
            false,
            NEW.assigned_employee_id,
            NEW."assignedToUserId",
            NEW.id,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        );
    -- Case 2: Assigned via assignedToUserId (matches employee.auth_id or user.id)
    ELSIF NEW."assignedToUserId" IS NOT NULL THEN
        UPDATE public.employee
        SET last_assigned = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE auth_id = NEW."assignedToUserId";

        INSERT INTO public.notification (id, title, message, type, is_read, employee_id, user_id, task_id, created_at, updated_at)
        SELECT
            gen_random_uuid()::text,
            'New Task Assigned: ' || NEW.title,
            COALESCE(NEW.description, 'A new task has been assigned by CEO/Admin.'),
            'TASK_ASSIGNED',
            false,
            e.id,
            NEW."assignedToUserId",
            NEW.id,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        FROM public.employee e
        WHERE e.auth_id = NEW."assignedToUserId"
        LIMIT 1;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_task_assignment_notification ON public.task;
CREATE TRIGGER trg_task_assignment_notification
AFTER INSERT OR UPDATE ON public.task
FOR EACH ROW
EXECUTE FUNCTION public.handle_task_assignment_notification();
