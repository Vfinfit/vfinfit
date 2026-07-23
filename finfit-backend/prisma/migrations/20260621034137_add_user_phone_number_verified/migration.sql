-- AlterTable
-- Adds the column required by better-auth's `phoneNumber` plugin to track
-- successful OTP verification. The plugin's own `phoneNumber` field is mapped
-- onto the existing "phone" column via `schema.user.fields.phoneNumber` in
-- src/lib/utils/auth.ts, so no separate phoneNumber column is needed here —
-- only the verified-state boolean, which has no existing equivalent.
ALTER TABLE "user" ADD COLUMN "phoneNumberVerified" BOOLEAN NOT NULL DEFAULT false;
