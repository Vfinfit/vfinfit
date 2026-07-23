-- CreateEnum
CREATE TYPE "WalletTransactionType" AS ENUM ('CREDIT_COMMISSION', 'DEBIT_WITHDRAWAL', 'DEBIT_REFUND_CLAWBACK', 'CREDIT_WITHDRAWAL_REVERSAL', 'ADJUSTMENT');

-- CreateTable
CREATE TABLE "payment_dispute" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "gatewayDisputeId" TEXT,
    "status" TEXT,
    "amount" DECIMAL(12,2),
    "rawPayload" JSONB,
    "notifiedAdminAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "resolutionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_dispute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_transaction" (
    "id" TEXT NOT NULL,
    "agentWalletId" TEXT NOT NULL,
    "type" "WalletTransactionType" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "balanceAfter" DECIMAL(12,2) NOT NULL,
    "commissionId" TEXT,
    "withdrawalRequestId" TEXT,
    "paymentId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_transaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actorRole" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "payment_dispute_paymentId_idx" ON "payment_dispute"("paymentId");

-- CreateIndex
CREATE INDEX "wallet_transaction_agentWalletId_idx" ON "wallet_transaction"("agentWalletId");

-- CreateIndex
CREATE INDEX "wallet_transaction_type_idx" ON "wallet_transaction"("type");

-- CreateIndex
CREATE INDEX "audit_log_entity_entityId_idx" ON "audit_log"("entity", "entityId");

-- CreateIndex
CREATE INDEX "audit_log_actorId_idx" ON "audit_log"("actorId");

-- CreateIndex
CREATE INDEX "audit_log_action_idx" ON "audit_log"("action");

-- CreateIndex (non-partial; for general lookups by request/status)
CREATE INDEX "payment_serviceRequestId_status_idx" ON "payment"("serviceRequestId", "status");

-- CreateIndex
CREATE INDEX "payment_gatewayOrderId_idx" ON "payment"("gatewayOrderId");

-- CreateIndex
CREATE INDEX "payment_gatewayPaymentId_idx" ON "payment"("gatewayPaymentId");

-- AddForeignKey
ALTER TABLE "payment_dispute" ADD CONSTRAINT "payment_dispute_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transaction" ADD CONSTRAINT "wallet_transaction_agentWalletId_fkey" FOREIGN KEY ("agentWalletId") REFERENCES "agent_wallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Partial unique index: at most one non-terminal (PENDING/PROCESSING) payment
-- per service request. Not expressible in Prisma's schema DSL (no partial-index
-- syntax), so it's added here by hand. See master plan page 06 "B5" and page 08.
-- NOTE: if any existing serviceRequestId already has >1 non-terminal payment row,
-- this CREATE UNIQUE INDEX will fail — reconcile duplicates before applying (the
-- deploy runbook must run a duplicate-check query first; see Wave 3).
CREATE UNIQUE INDEX "payment_one_active_per_service_request"
    ON "payment"("serviceRequestId")
    WHERE "status" IN ('PENDING', 'PROCESSING');
