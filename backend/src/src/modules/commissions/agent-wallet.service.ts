import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { audit } from "@/lib/utils/audit"
import type { Ctx } from "@/lib/framework/ctx"
import { timingSafeEqual } from "crypto"

const PAYU_PAYOUT_BASE_URL = process.env.PAYU_PAYOUT_BASE_URL ?? "https://uatoneapi.payu.in"

// Constant-time string comparison to avoid leaking the secret via response-timing.
function timingSafeEqualStrings(a: string, b: string): boolean {
    const bufA = Buffer.from(a)
    const bufB = Buffer.from(b)
    if (bufA.length !== bufB.length) {
        // Still do a constant-time compare against a same-length buffer so the
        // length mismatch itself doesn't introduce an earlier short-circuit.
        timingSafeEqual(bufA, bufA)
        return false
    }
    return timingSafeEqual(bufA, bufB)
}

async function getPayuPayoutToken(): Promise<string> {
    const res = await fetch(`${PAYU_PAYOUT_BASE_URL}/payout/oauth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            grant_type: "client_credentials",
            client_id: process.env.PAYU_PAYOUT_CLIENT_ID ?? "",
            client_secret: process.env.PAYU_PAYOUT_CLIENT_SECRET ?? "",
        })
    })
    const data = await res.json() as any
    if (!res.ok || !data.access_token) throw new Error(data.error_description ?? "Failed to get PayU payout token")
    return data.access_token
}

@Service()
export class AgentWalletService {

    // GET /agent/wallet — Agent views their wallet balance
    @Route("get", "/agent/wallet")
    async getWallet(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            let wallet = await db.agentWallet.findUnique({ where: { agentId: user.id } })

            if (!wallet) {
                // No wallet row yet — bootstrap balance from existing approved commissions
                const commAgg = await db.commission.aggregate({
                    where: { agentId: user.id, status: { in: ["APPROVED", "PAID"] } },
                    _sum: { amount: true }
                })
                const earned = Number(commAgg._sum.amount ?? 0)
                wallet = await db.agentWallet.create({
                    data: { agentId: user.id, balance: earned, totalEarned: earned, totalWithdrawn: 0 }
                })
            }

            return ok(c, wallet)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // POST /agent/wallet/fund-account — Agent registers bank account or UPI for PayU payouts
    // Body (bank): { name, accountNumber, ifsc }
    // Body (UPI):  { name, vpa }
    @Route("post", "/agent/wallet/fund-account")
    async registerFundAccount(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT")
            const body = await c.req.json()
            const { name, accountNumber, ifsc, vpa } = body

            if (!name) return fail(c, "name is required", 400)
            if (!vpa && (!accountNumber || !ifsc)) return fail(c, "Provide either vpa (UPI) or accountNumber + ifsc (bank)", 400)

            const wallet = await db.agentWallet.upsert({
                where: { agentId: user.id },
                update: {
                    payuBeneficiaryName: name,
                    payuAccountNumber: accountNumber ?? null,
                    payuIfsc: ifsc ?? null,
                    payuVpa: vpa ?? null,
                },
                create: {
                    agentId: user.id,
                    payuBeneficiaryName: name,
                    payuAccountNumber: accountNumber ?? null,
                    payuIfsc: ifsc ?? null,
                    payuVpa: vpa ?? null,
                }
            })

            return ok(c, { registered: true, wallet })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // POST /agent/wallet/withdraw — Agent initiates a withdrawal via PayU Payout
    // Body: { amount }
    // Ledger-correct debit (B2/B4 "wallet ledger" requirement): the amount is validated against the
    // current balance, debited, and a PENDING WithdrawalRequest + DEBIT_WITHDRAWAL WalletTransaction
    // are written atomically. The PayU payout-initiation call below is best-effort — if it fails we
    // still keep the ledger debit + PENDING record (consistent with "hold the funds while a transfer
    // is in flight"); payoutWebhook() is the source of truth that later resolves PENDING/PROCESSING
    // to COMPLETED or re-credits on FAILED.
    @Route("post", "/agent/wallet/withdraw")
    async withdraw(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT")
            const body = await c.req.json()
            const amount = parseFloat(body.amount)

            if (!amount || amount <= 0) return fail(c, "amount must be a positive number", 400)

            const wallet = await db.agentWallet.findUnique({ where: { agentId: user.id } })
            if (!wallet) return fail(c, "No wallet found — no commissions earned yet", 400)
            if (!wallet.payuBeneficiaryName || (!wallet.payuAccountNumber && !wallet.payuVpa)) {
                return fail(c, "Register a fund account first via POST /agent/wallet/fund-account", 400)
            }
            if (Number(wallet.balance) < amount) return fail(c, "Insufficient wallet balance", 400)

            const merchantReferenceId = `FINFIT_WD_${user.id.replace(/-/g, "").slice(0, 12)}_${Date.now()}`

            // Best-effort PayU payout initiation — failures here do not block recording the
            // withdrawal request; payoutWebhook (or a manual ops reconciliation) resolves it later.
            let payuRefId: string = merchantReferenceId
            try {
                const accessToken = await getPayuPayoutToken()
                const transferPayload: Record<string, any> = {
                    merchantReferenceId,
                    amount,
                    beneficiaryName: wallet.payuBeneficiaryName,
                    narration: "FinFit Commission Payout",
                }
                if (wallet.payuVpa) {
                    transferPayload.paymentType = "UPI"
                    transferPayload.beneficiaryVPA = wallet.payuVpa
                } else {
                    transferPayload.paymentType = "IMPS"
                    transferPayload.beneficiaryAccountNumber = wallet.payuAccountNumber
                    transferPayload.beneficiaryIFSC = wallet.payuIfsc
                }

                const payoutRes = await fetch(`${PAYU_PAYOUT_BASE_URL}/payout/v2/payment`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
                    body: JSON.stringify(transferPayload)
                })
                const payout = await payoutRes.json() as any
                if (payoutRes.ok) payuRefId = payout.payuRefId ?? merchantReferenceId
                else console.error("[PayU Withdraw] payout-initiation call failed (non-blocking):", payout)
            } catch (e) {
                console.error("[PayU Withdraw] payout-initiation call threw (non-blocking):", e)
            }

            const withdrawal = await db.$transaction(async (tx) => {
                const updatedWallet = await tx.agentWallet.update({
                    where: { agentId: user.id },
                    data: { balance: { decrement: amount } }
                })
                const wr = await tx.withdrawalRequest.create({
                    data: {
                        agentWalletId: wallet.id,
                        amount,
                        currency: "INR",
                        status: "PENDING",
                        payuTransferId: merchantReferenceId,
                    }
                })
                await tx.walletTransaction.create({
                    data: {
                        agentWalletId: wallet.id,
                        type: "DEBIT_WITHDRAWAL",
                        amount,
                        balanceAfter: updatedWallet.balance,
                        withdrawalRequestId: wr.id,
                    }
                })
                await audit(tx, {
                    actorId: user.id, actorRole: user.role,
                    action: "WITHDRAWAL_REQUESTED",
                    entity: "WithdrawalRequest", entityId: wr.id,
                    before: { balance: wallet.balance },
                    after: { status: wr.status, amount: wr.amount, balance: updatedWallet.balance },
                    metadata: { merchantReferenceId, payuRefId },
                })
                return wr
            })

            return ok(c, { withdrawal, payuRefId }, 201)
        } catch (e: any) {
            if (isAuthError(e)) return e.response
            console.error("[PayU Withdraw Error]:", e)
            return fail(c, e.message ?? "Internal server error", 500)
        }
    }

    // GET /agent/wallet/withdrawals — Agent views withdrawal history
    @Route("get", "/agent/wallet/withdrawals")
    async listWithdrawals(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT")
            const { skip, limit, page } = parsePagination(c)

            const wallet = await db.agentWallet.findUnique({ where: { agentId: user.id } })
            if (!wallet) return ok(c, paginatedResponse([], 0, { page, limit, skip }))

            const [withdrawals, total] = await Promise.all([
                db.withdrawalRequest.findMany({ where: { agentWalletId: wallet.id }, skip, take: limit, orderBy: { createdAt: "desc" } }),
                db.withdrawalRequest.count({ where: { agentWalletId: wallet.id } })
            ])
            return ok(c, paginatedResponse(withdrawals, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // GET /admin/wallets — Admin views all agent wallets
    @Route("get", "/admin/wallets")
    async adminListWallets(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const { skip, limit, page } = parsePagination(c)

            const [wallets, total] = await Promise.all([
                db.agentWallet.findMany({
                    skip,
                    take: limit,
                    orderBy: { totalEarned: "desc" },
                    include: {
                        agent: { select: { id: true, name: true, email: true } },
                        _count: { select: { withdrawals: true } },
                    },
                }),
                db.agentWallet.count(),
            ])

            return ok(c, paginatedResponse(wallets, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // GET /admin/wallets/:agentId/withdrawals — Admin views an agent's withdrawal history
    @Route("get", "/admin/wallets/:agentId/withdrawals")
    async adminListWithdrawals(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const agentId = c.req.param("agentId")
            const { skip, limit, page } = parsePagination(c)

            const wallet = await db.agentWallet.findUnique({ where: { agentId } })
            if (!wallet) return ok(c, paginatedResponse([], 0, { page, limit, skip }))

            const [withdrawals, total] = await Promise.all([
                db.withdrawalRequest.findMany({ where: { agentWalletId: wallet.id }, skip, take: limit, orderBy: { createdAt: "desc" } }),
                db.withdrawalRequest.count({ where: { agentWalletId: wallet.id } }),
            ])
            return ok(c, paginatedResponse(withdrawals, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // POST /payments/payu/payout-webhook — PayU payout status webhook
    // PayU calls this async when a payout completes or fails. Resolves the WithdrawalRequest via
    // merchantReferenceId (stored as payuTransferId at request time). Idempotent: a row lock +
    // re-fetch-and-check-status guard inside the transaction means repeated webhook deliveries for
    // an already-terminal (COMPLETED/FAILED) request are a clean no-op (PayU may retry webhooks).
    //
    // SECURITY: PayU's actual payout-webhook signing/HMAC scheme is not documented anywhere in
    // this codebase and could not be verified against live PayU docs/sandbox in this environment.
    // Rather than skip verification entirely (the previous state) or fabricate a fake signature
    // check that doesn't actually verify anything, this endpoint requires a SHARED SECRET that WE
    // control: configure PayU's payout webhook URL (in the PayU merchant dashboard) to include
    // `?secret=<PAYU_PAYOUT_WEBHOOK_SECRET>` as a query parameter, and set that same value in
    // PAYU_PAYOUT_WEBHOOK_SECRET. This is a stopgap, not PayU's native signature — replace with
    // real signature verification once PayU's actual scheme is confirmed. If the env var isn't
    // set, the endpoint fails closed (rejects every request) rather than silently accepting
    // anything, so this can't regress to "no protection at all" by a missing config.
    @Route("post", "/payments/payu/payout-webhook")
    async payoutWebhook(c: Ctx) {
        try {
            const expectedSecret = process.env.PAYU_PAYOUT_WEBHOOK_SECRET
            if (!expectedSecret) {
                console.error("[payout-webhook] PAYU_PAYOUT_WEBHOOK_SECRET is not configured — rejecting all requests (fail-closed)")
                return fail(c, "Webhook not configured", 500)
            }
            const providedSecret = c.req.query("secret")
            if (!providedSecret || !timingSafeEqualStrings(providedSecret, expectedSecret)) {
                console.warn("[payout-webhook] rejected: missing or invalid shared secret")
                return fail(c, "Unauthorized", 401)
            }

            const event = await c.req.json() as any
            const eventType: string = event?.event ?? ""
            // merchantReferenceId is what we stored as payuTransferId
            const merchantReferenceId: string | undefined = event?.merchantReferenceId

            if (!merchantReferenceId) return ok(c, { received: true })

            const withdrawal = await db.withdrawalRequest.findFirst({
                where: { payuTransferId: merchantReferenceId }
            })
            if (!withdrawal) return ok(c, { received: true })

            if (eventType === "TRANSFER_SUCCESS") {
                await db.$transaction(async (tx) => {
                    await tx.$executeRaw`SELECT id FROM "withdrawal_request" WHERE id = ${withdrawal.id} FOR UPDATE`
                    const fresh = await tx.withdrawalRequest.findUnique({ where: { id: withdrawal.id } })
                    if (!fresh || fresh.status === "COMPLETED" || fresh.status === "FAILED") return // idempotent no-op

                    await tx.withdrawalRequest.update({
                        where: { id: fresh.id },
                        data: { status: "COMPLETED", processedAt: new Date() }
                    })
                    await tx.agentWallet.update({
                        where: { id: fresh.agentWalletId },
                        data: { totalWithdrawn: { increment: fresh.amount } }
                    })
                    await audit(tx, {
                        action: "WITHDRAWAL_COMPLETED",
                        entity: "WithdrawalRequest", entityId: fresh.id,
                        before: { status: fresh.status },
                        after: { status: "COMPLETED" },
                        metadata: { merchantReferenceId },
                    })
                })
            } else if (eventType === "TRANSFER_FAILED" || eventType === "TRANSFER_REVERSED") {
                const reason = event?.msg ?? "Transfer failed"
                await db.$transaction(async (tx) => {
                    await tx.$executeRaw`SELECT id FROM "withdrawal_request" WHERE id = ${withdrawal.id} FOR UPDATE`
                    const fresh = await tx.withdrawalRequest.findUnique({ where: { id: withdrawal.id } })
                    if (!fresh || fresh.status === "COMPLETED" || fresh.status === "FAILED") return // idempotent no-op

                    await tx.withdrawalRequest.update({
                        where: { id: fresh.id },
                        data: { status: "FAILED", failureReason: reason, processedAt: new Date() }
                    })
                    // Re-credit the wallet since the original withdraw() call already debited it.
                    const updatedWallet = await tx.agentWallet.update({
                        where: { id: fresh.agentWalletId },
                        data: { balance: { increment: fresh.amount } }
                    })
                    await tx.walletTransaction.create({
                        data: {
                            agentWalletId: fresh.agentWalletId,
                            type: "CREDIT_WITHDRAWAL_REVERSAL",
                            amount: fresh.amount,
                            balanceAfter: updatedWallet.balance,
                            withdrawalRequestId: fresh.id,
                            note: reason,
                        }
                    })
                    await audit(tx, {
                        action: "WITHDRAWAL_FAILED",
                        entity: "WithdrawalRequest", entityId: fresh.id,
                        before: { status: fresh.status },
                        after: { status: "FAILED", reason },
                        metadata: { merchantReferenceId },
                    })
                })
            }

            return ok(c, { received: true })
        } catch {
            return fail(c, "Webhook processing failed", 500)
        }
    }
}
