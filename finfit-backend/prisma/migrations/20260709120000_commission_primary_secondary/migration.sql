-- Commission rules: split single type/value into primary (home kiosk) and
-- optional secondary (submitting kiosk, when different from home) tiers.
-- Existing rules keep their configured rate as the primary tier.
ALTER TABLE "commission_rule" RENAME COLUMN "type" TO "primaryType";
ALTER TABLE "commission_rule" RENAME COLUMN "value" TO "primaryValue";
ALTER TABLE "commission_rule" ADD COLUMN "secondaryType" "CommissionType";
ALTER TABLE "commission_rule" ADD COLUMN "secondaryValue" DECIMAL(10,2);

-- Commission: a service request can now earn up to two commission rows
-- (PRIMARY + SECONDARY) instead of exactly one.
CREATE TYPE "CommissionRole" AS ENUM ('PRIMARY', 'SECONDARY');
ALTER TABLE "commission" ADD COLUMN "role" "CommissionRole" NOT NULL DEFAULT 'PRIMARY';
DROP INDEX "commission_serviceRequestId_key";
CREATE UNIQUE INDEX "commission_serviceRequestId_role_key" ON "commission"("serviceRequestId", "role");
