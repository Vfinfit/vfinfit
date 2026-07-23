/*
  Warnings:

  - You are about to drop the column `razorpayContactId` on the `agent_wallet` table. All the data in the column will be lost.
  - You are about to drop the column `razorpayFundAccountId` on the `agent_wallet` table. All the data in the column will be lost.
  - You are about to drop the column `razorpayFundAccountId` on the `withdrawal_request` table. All the data in the column will be lost.
  - You are about to drop the column `razorpayPayoutId` on the `withdrawal_request` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "agent_wallet" DROP COLUMN "razorpayContactId",
DROP COLUMN "razorpayFundAccountId",
ADD COLUMN     "payuAccountNumber" TEXT,
ADD COLUMN     "payuBeneficiaryName" TEXT,
ADD COLUMN     "payuIfsc" TEXT,
ADD COLUMN     "payuVpa" TEXT;

-- AlterTable
ALTER TABLE "withdrawal_request" DROP COLUMN "razorpayFundAccountId",
DROP COLUMN "razorpayPayoutId",
ADD COLUMN     "payuTransferId" TEXT;
