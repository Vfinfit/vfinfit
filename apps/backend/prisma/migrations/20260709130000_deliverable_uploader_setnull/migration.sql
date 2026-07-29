-- Deleting a User account shouldn't be blocked just because they once uploaded
-- a deliverable — make the reference nullable and clear it on delete instead.
ALTER TABLE "service_deliverable" ALTER COLUMN "uploadedBy" DROP NOT NULL;
ALTER TABLE "service_deliverable" DROP CONSTRAINT "service_deliverable_uploadedBy_fkey";
ALTER TABLE "service_deliverable" ADD CONSTRAINT "service_deliverable_uploadedBy_fkey" FOREIGN KEY ("uploadedBy") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
