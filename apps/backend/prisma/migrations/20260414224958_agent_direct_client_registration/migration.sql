/*
  Warnings:

  - You are about to drop the column `kioskId` on the `customer` table. All the data in the column will be lost.
  - You are about to drop the column `leadId` on the `customer` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "customer" DROP CONSTRAINT "customer_kioskId_fkey";

-- DropForeignKey
ALTER TABLE "customer" DROP CONSTRAINT "customer_leadId_fkey";

-- DropIndex
DROP INDEX "customer_leadId_key";

-- AlterTable
ALTER TABLE "customer" DROP COLUMN "kioskId",
DROP COLUMN "leadId",
ADD COLUMN     "email" TEXT,
ADD COLUMN     "name" TEXT,
ADD COLUMN     "phone" TEXT,
ALTER COLUMN "userId" DROP NOT NULL;
