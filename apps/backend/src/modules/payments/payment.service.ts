import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { assertOwnership, resolveAgentKiosk, resolveOwnCustomer } from "@/lib/utils/ownership"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { audit } from "@/lib/utils/audit"
import type { Ctx } from "@/lib/framework/ctx"
import type { Prisma } from "../../../prisma/generated/prisma"
import crypto from "crypto"

// ── PayU helpers ─────────────────────────────────────────────────────────────

export function payuInitHash(key: string, txnid: string, amount: string, productinfo: string, firstname: string, email: string, udf1: string, salt: string): string {
    // SHA512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||salt)
    const fields = [key, txnid, amount, productinfo, firstname, email, udf1, "", "", "", "", "", "", "", "", "", salt]
    return crypto.createHash("sha512").update(fields.join("|")).digest("hex")
}

export function payuResponseHash(salt: string, status: string, udf1: string, email: string, firstname: string, productinfo: string, amount: string, txnid: string, key: string): string {
    // SHA512(salt|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
    const fields = [salt, status, "", "", "", "", "", "", "", "", "", udf1, email, firstname, productinfo, amount, txnid, key]
    return crypto.createHash("sha512").update(fields.join("|")).digest("hex")
}

export function payuVerifyHash(key: string, txnid: string, salt: string): string {
    // SHA512(key|verify_payment|txnid|salt)
    return crypto.createHash("sha512").update(`${key}|verify_payment|${txnid}|${salt}`).digest("hex")
}

// SECURITY/CORRECTNESS CAVEAT: PayU's refund ("cancel_refund_transaction") hash
// field order is NOT documented anywhere in this codebase, and there's no live
// sandbox access in this environment to verify it empirically. This mirrors the
// `verify_payment` pattern (SHA512(key|command|var1|salt)) which IS confirmed
// correct elsewhere in this file. Per PayU's published merchant postservice docs
// the refund command also uses var1=mihpayid in the same key|command|var1|salt
// shape, so this is implemented as a best-effort match — but it has NOT been
// validated against PayU's live refund API. Verify this exact hash field order
// (and whether a var2 amount field is required in the hash) against PayU's
// current refund API docs / sandbox before relying on this in production.
export function payuRefundHash(key: string, txnid: string, salt: string): string {
    // Best-effort: SHA512(key|cancel_refund_transaction|var1|salt) — var1 = mihpayid
    return crypto.createHash("sha512").update(`${key}|cancel_refund_transaction|${txnid}|${salt}`).digest("hex")
}

// Helper: calculate totals from pricing tier
export async function calculateAmounts(pricingId: string, offerId?: string) {
    const pricing = await db.servicePricing.findUnique({
        where: { id: pricingId },
        include: { applicableTaxes: { include: { tax: true } }, applicableOffers: true }
    })
    if (!pricing) return null

    const base = Number(pricing.basePrice)

    // Taxes
    let taxAmount = 0
    const taxBreakdown: { taxId: string; name: string; rate: number; amount: number }[] = []
    for (const pt of pricing.applicableTaxes) {
        const taxAmt = (base * Number(pt.tax.rate)) / 100
        taxAmount += taxAmt
        taxBreakdown.push({ taxId: pt.tax.id, name: pt.tax.name, rate: Number(pt.tax.rate), amount: taxAmt })
    }

    // Offer/discount — validate offer belongs to this pricing tier
    let discountAmount = 0
    let validatedOfferId: string | undefined
    if (offerId) {
        const belongsToTier = pricing.applicableOffers.some(ao => ao.offerId === offerId)
        if (belongsToTier) {
            const offer = await db.offer.findUnique({ where: { id: offerId } })
            if (offer && offer.isActive && offer.validFrom <= new Date() && offer.validTo >= new Date()) {
                const subtotal = base + taxAmount
                if (offer.discountType === "PERCENTAGE") {
                    discountAmount = (subtotal * Number(offer.discountValue)) / 100
                    if (offer.maxDiscount) discountAmount = Math.min(discountAmount, Number(offer.maxDiscount))
                } else {
                    discountAmount = Number(offer.discountValue)
                }
                validatedOfferId = offerId
            }
        }
    }

    const total = Math.max(0, base + taxAmount - discountAmount)
    return { baseAmount: base, taxAmount, discountAmount, totalAmount: total, currency: pricing.currency, taxBreakdown, offerId: validatedOfferId }
}

// Creates one Commission row (PRIMARY or SECONDARY) for a service request and
// credits the earning agent's wallet — shared by finalizePayment for both tiers.
async function creditCommission(
    tx: Prisma.TransactionClient,
    args: {
        role: "PRIMARY" | "SECONDARY"
        agentId: string
        type: "PERCENTAGE" | "FLAT"
        value: number
        baseAmt: number
        ruleId: string
        payment: any
    },
): Promise<void> {
    const { role, agentId, type, value, baseAmt, ruleId, payment } = args
    const commissionAmount = type === "PERCENTAGE" ? (baseAmt * value) / 100 : value
    if (commissionAmount <= 0) return

    let created = true
    try {
        await tx.commission.create({
            data: {
                agentId, customerId: payment.customerId, serviceRequestId: payment.serviceRequest.id,
                role, commissionRuleId: ruleId, amount: commissionAmount, currency: payment.currency,
                status: "APPROVED", approvedAt: new Date()
            }
        })
    } catch (e: any) {
        // Unique-constraint violation on [serviceRequestId, role] means a concurrent
        // finalize call already allocated this commission — fine, don't abort the
        // payment status update over it. Any other error rethrows.
        if (e?.code === "P2002") {
            created = false
        } else {
            throw e
        }
    }
    if (!created) return

    const wallet = await tx.agentWallet.upsert({
        where: { agentId },
        update: { balance: { increment: commissionAmount }, totalEarned: { increment: commissionAmount } },
        create: { agentId, balance: commissionAmount, totalEarned: commissionAmount }
    })
    const commissionRow = await tx.commission.findUnique({
        where: { serviceRequestId_role: { serviceRequestId: payment.serviceRequest.id, role } }
    })
    await tx.walletTransaction.create({
        data: {
            agentWalletId: wallet.id,
            type: "CREDIT_COMMISSION",
            amount: commissionAmount,
            balanceAfter: wallet.balance,
            commissionId: commissionRow?.id,
            paymentId: payment.id,
        }
    })
}

// ── processManualRefund ──────────────────────────────────────────────────────
// All refunds are manual: the admin has already moved the money back to the
// customer outside this system (bank transfer, UPI, cash, etc.) — this just
// records that fact and reverses the commission(s) + wallet credit tied to the
// request. There is no PayU gateway refund call. Shared by the standalone
// POST /payments/:id/refund endpoint and by service-request cancellation
// (which collects the refund amount as part of the same cancel action).
export async function processManualRefund(
    tx: Prisma.TransactionClient,
    payment: { id: string; totalAmount: any; serviceRequestId: string },
    refundAmount: number,
    note?: string,
): Promise<any> {
    const isPartial = refundAmount < Number(payment.totalAmount)

    const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
            status: isPartial ? "PARTIALLY_REFUNDED" : "REFUNDED",
            refundAmount,
            refundedAt: new Date(),
        }
    })

    // Reverse commission(s) (if any) — a request can have up to two rows (PRIMARY
    // home-kiosk + SECONDARY submitting-kiosk), reverse both. Full cancellation
    // even for partial refunds; schema has no partial-amount-adjustment field on
    // Commission, so a proportional re-calc of the commission amount is out of
    // scope here (noted in the cancellation note).
    const commissions = await tx.commission.findMany({ where: { serviceRequestId: payment.serviceRequestId } })
    for (const commission of commissions) {
        if (commission.status === "CANCELLED") continue
        const wasCredited = commission.status === "APPROVED" || commission.status === "PAID"

        await tx.commission.update({
            where: { id: commission.id },
            data: {
                status: "CANCELLED",
                note: note ?? (isPartial
                    ? `Cancelled due to manual partial refund of ₹${refundAmount}`
                    : `Cancelled due to manual full refund of ₹${refundAmount}`),
            }
        })

        if (wasCredited) {
            const wallet = await tx.agentWallet.findUnique({ where: { agentId: commission.agentId } })
            if (wallet) {
                const currentBalance = Number(wallet.balance)
                const commissionAmount = Number(commission.amount)
                // Clamp at 0 — if the agent already withdrew the funds, balance can't go negative.
                const clawbackAmount = Math.min(commissionAmount, currentBalance)

                if (clawbackAmount > 0) {
                    const updatedWallet = await tx.agentWallet.update({
                        where: { id: wallet.id },
                        data: { balance: { decrement: clawbackAmount } }
                    })
                    await tx.walletTransaction.create({
                        data: {
                            agentWalletId: wallet.id,
                            type: "DEBIT_REFUND_CLAWBACK",
                            amount: clawbackAmount,
                            balanceAfter: updatedWallet.balance,
                            commissionId: commission.id,
                            paymentId: payment.id,
                            note: clawbackAmount < commissionAmount
                                ? `Partial clawback only — agent balance insufficient to recover full commission of ₹${commissionAmount}`
                                : undefined,
                        }
                    })
                }
            }
        }
    }

    return updatedPayment
}

// ── finalizePayment ──────────────────────────────────────────────────────────
// B1/B4: the single place that finalizes a payment (success or failure) and,
// on success, allocates commission + credits the agent wallet ledger. Used by
// every inbound PayU path (callback, webhook, bolt-verify, manual verify,
// offline confirm) so there is exactly one implementation to reason about for
// idempotency and money correctness.
//
// Idempotency / concurrency (B4): takes a row lock (`SELECT ... FOR UPDATE`) on
// the payment row before re-reading status, so two near-simultaneous finalize
// calls (e.g. PayU's browser callback AND its server webhook arriving at once)
// serialize at the DB level instead of both racing past a stale "not yet
// terminal" check. Also dedupes via gatewayPaymentId when available.
async function finalizePayment(
    tx: Prisma.TransactionClient,
    paymentId: string,
    outcome: { status: "COMPLETED" | "FAILED"; gatewayPaymentId?: string; gatewayResponse?: unknown },
): Promise<{ alreadyFinalized: boolean; payment: any }> {
    // Row lock — serializes concurrent finalize attempts on this payment.
    await tx.$executeRaw`SELECT id FROM "payment" WHERE id = ${paymentId} FOR UPDATE`

    const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: {
            customer: { include: { referredByKiosk: true } },
            serviceRequest: { include: { submittedByKiosk: true } }
        }
    })
    if (!payment) return { alreadyFinalized: false, payment: null }

    const TERMINAL = ["COMPLETED", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"]
    const alreadyTerminal = TERMINAL.includes(payment.status)
    // Definite retry: already COMPLETED with the SAME gatewayPaymentId already stored.
    const sameGatewayRetry =
        payment.status === "COMPLETED" &&
        !!outcome.gatewayPaymentId &&
        !!payment.gatewayPaymentId &&
        payment.gatewayPaymentId === outcome.gatewayPaymentId

    if (alreadyTerminal || sameGatewayRetry) {
        return { alreadyFinalized: true, payment }
    }

    const oldStatus = payment.status

    const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
            status: outcome.status,
            ...(outcome.status === "COMPLETED"
                ? { paidAt: new Date() }
                : { failedAt: new Date() }),
            ...(outcome.gatewayPaymentId ? { gatewayPaymentId: outcome.gatewayPaymentId } : {}),
            ...(outcome.gatewayResponse !== undefined
                ? { gatewayResponse: outcome.gatewayResponse as Prisma.InputJsonValue }
                : {}),
        }
    })

    if (outcome.status === "COMPLETED") {
        // Payment succeeding never completes the request by itself — it just moves
        // it into PROCESSING so the admin can pick it up, review, and eventually
        // either complete it (once deliverables are shared — see the COMPLETED
        // guard in service-request.service.ts's updateStatus) or cancel/reject it
        // (which triggers the manual refund flow). Skip if the request has already
        // moved past this point (PROCESSING/COMPLETED) or is already terminal.
        const SKIP_STATUSES = ["PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"]
        if (payment.serviceRequest && !SKIP_STATUSES.includes(payment.serviceRequest.status)) {
            await tx.serviceRequest.update({
                where: { id: payment.serviceRequestId },
                data: { status: "PROCESSING" }
            })
        }

        if (payment.serviceRequest) {
            // Home kiosk = the customer's permanent referring kiosk (Customer.referredByKioskId).
            // Submitting kiosk = whichever kiosk actually filed THIS request (null if the
            // customer submitted it themselves via the client portal).
            //
            // Commission rules (see CommissionRule.primary*/secondary*):
            //  1. Registered at X, request filed via X            -> X gets primary only.
            //  2. Registered at X (home), filed via customer panel -> X (home) gets primary.
            //  3. Registered at X (home), filed via a DIFFERENT Y   -> X gets primary, Y gets secondary.
            //  4. No home kiosk, filed via customer panel          -> nobody gets anything.
            //  5. No home kiosk, filed via kiosk X                 -> X gets primary (stands in as primary).
            const homeKiosk = payment.customer.referredByKiosk
            const submittingKiosk = payment.serviceRequest.submittedByKiosk
            const primaryKiosk = homeKiosk ?? submittingKiosk ?? null
            const secondaryKiosk =
                homeKiosk && submittingKiosk && homeKiosk.id !== submittingKiosk.id ? submittingKiosk : null

            if (primaryKiosk) {
                const activeRule = await tx.commissionRule.findFirst({
                    where: { serviceId: payment.serviceRequest.serviceId, isActive: true }
                })
                if (activeRule) {
                    const baseAmt = Number(updatedPayment.baseAmount)
                    const paymentAmt = Number(updatedPayment.totalAmount)
                    // Compare numeric values, not Decimal-object truthiness — a Prisma Decimal
                    // is an object and is truthy even when its value is 0, so `rule.minPaymentAmount ? …`
                    // would treat a stored 0 as "cap at 0" instead of "no limit".
                    const minAmt = activeRule.minPaymentAmount != null ? Number(activeRule.minPaymentAmount) : 0
                    const maxAmt = activeRule.maxPaymentAmount != null ? Number(activeRule.maxPaymentAmount) : 0
                    const minValid = minAmt > 0 ? paymentAmt >= minAmt : true
                    const maxValid = maxAmt > 0 ? paymentAmt <= maxAmt : true

                    if (minValid && maxValid) {
                        await creditCommission(tx, {
                            role: "PRIMARY",
                            agentId: primaryKiosk.agentId,
                            type: activeRule.primaryType,
                            value: Number(activeRule.primaryValue),
                            baseAmt, ruleId: activeRule.id, payment,
                        })

                        if (secondaryKiosk && activeRule.secondaryValue != null) {
                            await creditCommission(tx, {
                                role: "SECONDARY",
                                agentId: secondaryKiosk.agentId,
                                type: activeRule.secondaryType ?? activeRule.primaryType,
                                value: Number(activeRule.secondaryValue),
                                baseAmt, ruleId: activeRule.id, payment,
                            })
                        }
                    }
                }
            }
        }
    }

    await audit(tx, {
        action: outcome.status === "COMPLETED" ? "PAYMENT_COMPLETED" : "PAYMENT_FAILED",
        entity: "Payment",
        entityId: paymentId,
        before: { status: oldStatus },
        after: { status: outcome.status },
        metadata: { gatewayPaymentId: outcome.gatewayPaymentId },
    })

    return { alreadyFinalized: false, payment: updatedPayment }
}

// ── shared payment-creation logic (B5) ───────────────────────────────────────
// POST /payments/initialize and POST /payments were near-identical: both
// resolve pricing server-side from the service request, compute amounts, and
// create a Payment row. Collapsed into one implementation both routes call,
// so there's one place to enforce "one active payment per service request"
// (B5) — a non-terminal (PENDING/PROCESSING) Payment on this serviceRequestId
// is reused rather than creating a duplicate row (this also absorbs the
// payment auto-created by createServiceRequest, since that's PENDING too).
async function resolveOrCreatePayment(
    serviceRequestId: string,
    method: Prisma.PaymentCreateInput["method"],
    offerId: string | undefined,
): Promise<{ ok: true; payment: any } | { ok: false; error: string; status: 400 | 401 | 403 | 404 | 409 | 422 | 500 }> {
    const existing = await db.payment.findFirst({
        where: { serviceRequestId, status: { in: ["PENDING", "PROCESSING"] } },
        orderBy: { createdAt: "desc" }
    })
    if (existing) return { ok: true, payment: existing }

    const serviceRequest = await db.serviceRequest.findUnique({
        where: { id: serviceRequestId },
        select: { id: true, customerId: true, serviceId: true }
    })
    if (!serviceRequest) return { ok: false, error: "Service request not found", status: 404 }

    const pricing = await db.servicePricing.findFirst({
        where: {
            serviceId: serviceRequest.serviceId,
            isActive: true,
            OR: [{ validFrom: null }, { validFrom: { lte: new Date() } }],
            AND: [{ OR: [{ validTo: null }, { validTo: { gte: new Date() } }] }]
        },
        orderBy: { createdAt: "desc" }
    })
    if (!pricing) return { ok: false, error: "No active pricing tier found for this service", status: 404 }

    const amounts = await calculateAmounts(pricing.id, offerId)
    if (!amounts) return { ok: false, error: "Failed to calculate payment amounts", status: 500 }

    const payment = await db.payment.create({
        data: {
            serviceRequestId,
            customerId: serviceRequest.customerId,
            method,
            baseAmount: amounts.baseAmount,
            taxAmount: amounts.taxAmount,
            discountAmount: amounts.discountAmount,
            totalAmount: amounts.totalAmount,
            currency: amounts.currency,
            taxBreakdown: amounts.taxBreakdown as unknown as Prisma.InputJsonValue,
            ...(amounts.offerId && { offerId: amounts.offerId }),
            gatewayOrderId: `ORDER_IDLE_${Date.now()}`,
        }
    })
    return { ok: true, payment }
}

@Service()
export class PaymentService {

    // 91. POST /payments/calculate — Customer or Agent
    @Route("post", "/payments/calculate")
    async calculatePayment(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT")
            const body = await c.req.json()
            const { pricingId, offerId } = body
            if (!pricingId) return fail(c, "pricingId is required", 400)
            const result = await calculateAmounts(pricingId, offerId)
            if (!result) return fail(c, "Pricing tier not found", 404)
            return ok(c, result)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // POST /payments/initialize — Streamlined init: resolves customerId + pricingId from serviceRequest
    // Accepts optional offerId to apply discounts (fixes offer price bug)
    // B5: delegates to the same shared logic as POST /payments (resolveOrCreatePayment) — kept as a
    // distinct route for frontend compatibility, but no longer a separate implementation.
    @Route("post", "/payments/initialize")
    async initializePayment(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT")
            const body = await c.req.json()
            const { serviceRequestId, method, offerId } = body
            if (!serviceRequestId || !method) {
                return fail(c, "serviceRequestId and method are required", 400)
            }

            const result = await resolveOrCreatePayment(serviceRequestId, method, offerId)
            if (!result.ok) return fail(c, result.error, result.status)

            return ok(c, { id: result.payment.id }, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 92. POST /payments — Customer or Agent
    // Secured: verifies customerId and resolves pricing server-side from the service request.
    // Canonical implementation (B5) — /payments/initialize delegates here via resolveOrCreatePayment.
    @Route("post", "/payments")
    async initiatePayment(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT")
            const body = await c.req.json()
            const { serviceRequestId, method, offerId } = body
            if (!serviceRequestId || !method) {
                return fail(c, "serviceRequestId and method are required", 400)
            }

            const result = await resolveOrCreatePayment(serviceRequestId, method, offerId)
            if (!result.ok) return fail(c, result.error, result.status)

            return ok(c, { payment: result.payment, gatewayOrderId: result.payment.gatewayOrderId }, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // POST /payments/payu/initiate — Agent or Customer
    // Returns form params for the frontend to submit directly to PayU
    @Route("post", "/payments/payu/initiate")
    async initiatePayuPayment(c: Ctx) {
        try {
            await requireAuth(c)
            const body = await c.req.json()
            const { paymentId } = body
            if (!paymentId) return fail(c, "paymentId is required", 400)

            const payment = await db.payment.findUnique({
                where: { id: paymentId },
                include: {
                    customer: { include: { user: true } },
                    serviceRequest: { include: { service: true } }
                }
            })
            if (!payment) return fail(c, "Payment not found", 404)
            if (payment.status === "COMPLETED") return fail(c, "Payment already completed", 400)

            const finalTotal = Number(payment.totalAmount)
            if (finalTotal <= 0) return fail(c, "Invalid payment amount", 400)

            const key = process.env.PAYU_KEY!
            const salt = process.env.PAYU_SALT!
            const txnid = `FF${paymentId.replace(/-/g, "").slice(0, 16)}${Date.now()}`
            const amount = finalTotal.toFixed(2)
            const productinfo = payment.serviceRequest?.service?.name ?? "FinFit Service"

            const customer = payment.customer
            const firstname = ((customer?.user?.name ?? customer?.name) ?? "Customer").split(" ")[0]
            const email = customer?.user?.email ?? customer?.email ?? "noreply@finfit.in"
            const phone = customer?.user?.phone ?? customer?.phone ?? ""

            // udf1 carries serviceRequestId so the callback knows where to redirect
            const udf1 = payment.serviceRequestId

            const hash = payuInitHash(key, txnid, amount, productinfo, firstname, email, udf1, salt)

            // Store txnid so we can look up the payment in the callback
            await db.payment.update({ where: { id: paymentId }, data: { gatewayOrderId: txnid } })

            // surl/furl point directly to the frontend /payu-callback page with txnid and
            // paymentId already in the query string. PayU redirects the popup browser straight
            // there via an auto-submitting HTML POST form — the page itself only reads GET
            // query params, so a route.ts POST handler there 303-redirects to the same URL as
            // a GET before the page renders (see finfint-dashboard/src/app/payu-callback/route.ts).
            const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000"
            const callbackUrl = `${frontendUrl}/payu-callback?txnid=${encodeURIComponent(txnid)}&paymentId=${encodeURIComponent(paymentId)}`
            const payuUrl = `${process.env.PAYU_BASE_URL}/_payment`

            return ok(c, {
                payuUrl,
                formParams: { key, txnid, amount, productinfo, firstname, email, phone, udf1, surl: callbackUrl, furl: callbackUrl, hash }
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[PayU Initiate Error]:", e)
            return fail(c, "Internal server error", 500)
        }
    }

    // POST /payments/payu/verify — public: called by /payu-callback page after PayU redirects back
    @Route("post", "/payments/payu/verify")
    async verifyPayuBoltPayment(c: Ctx) {
        try {
            const { txnid } = await c.req.json()
            if (!txnid) return fail(c, "txnid is required", 400)

            const key = process.env.PAYU_KEY!
            const salt = process.env.PAYU_SALT!
            const payuBaseUrl = process.env.PAYU_BASE_URL!

            const payment = await db.payment.findFirst({ where: { gatewayOrderId: txnid }, select: { id: true, status: true } })
            if (!payment) return fail(c, "Payment not found", 404)

            // Already COMPLETED — idempotent success (webhook/callback may have already run)
            if (payment.status === "COMPLETED") {
                return ok(c, { success: true, status: "success", alreadyCompleted: true })
            }

            // Call PayU's verify_payment API to confirm the transaction server-to-server
            const verifyHash = payuVerifyHash(key, txnid, salt)
            const verifyRes = await fetch(`${payuBaseUrl}/merchant/postservice.php?form=2`, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({ key, command: "verify_payment", var1: txnid, hash: verifyHash })
            })
            const verifyData = await verifyRes.json() as any
            console.log("[PayU Verify] Raw response for txnid", txnid, ":", JSON.stringify(verifyData).slice(0, 500))

            const txnDetail = verifyData?.transaction_details?.[txnid]
            const mihpayid: string = txnDetail?.mihpayid ?? ""

            // "Transaction is already in terminal state" or similar PayU errors mean the txn was
            // already processed externally (e.g. webhook beat us here). Re-check DB status before
            // deciding outcome — never mark FAILED without PayU explicitly saying "failure".
            if (!txnDetail || verifyData?.status === "0" || verifyData?.status === 0) {
                console.warn("[PayU Verify] No txnDetail or error status from PayU for txnid:", txnid, "| msg:", verifyData?.msg)
                // Re-read fresh in case webhook already finalized it between our earlier read and now
                const fresh = await db.payment.findFirst({ where: { gatewayOrderId: txnid }, select: { id: true, status: true } })
                if (fresh?.status === "COMPLETED") {
                    return ok(c, { success: true, status: "success", alreadyCompleted: true })
                }
                // PayU returned ambiguous response — return pending so frontend can retry rather than
                // falsely marking the payment failed.
                return ok(c, { success: false, status: "pending", msg: verifyData?.msg ?? "Verification pending" })
            }

            const txnStatus: string = txnDetail.status ?? "failure"

            await db.$transaction(async (tx) => {
                await finalizePayment(tx, payment.id, {
                    status: txnStatus === "success" ? "COMPLETED" : "FAILED",
                    gatewayPaymentId: mihpayid || undefined,
                    gatewayResponse: verifyData,
                })
            })

            return ok(c, { success: txnStatus === "success", status: txnStatus })
        } catch (e) {
            console.error("[PayU Bolt Verify Error]:", e)
            return fail(c, "Internal server error", 500)
        }
    }

    // POST /payments/payu/callback — PayU surl/furl handler
    // Processes the payment, then redirects the browser popup to the frontend /payu-callback page.
    @Route("post", "/payments/payu/callback")
    async payuCallback(c: Ctx) {
        const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000"

        const redirectTo = (txnid: string, paymentId: string) =>
            c.redirect(`${frontendUrl}/payu-callback?txnid=${encodeURIComponent(txnid)}&paymentId=${encodeURIComponent(paymentId)}`, 302)

        try {
            const body = await c.req.parseBody()
            const txnid = (body.txnid as string) || ""
            const mihpayid = (body.mihpayid as string) || ""
            const status = (body.status as string) || ""
            const hash = (body.hash as string) || ""
            const amount = (body.amount as string) || ""
            const firstname = (body.firstname as string) || ""
            const email = (body.email as string) || ""
            const productinfo = (body.productinfo as string) || ""
            const udf1 = (body.udf1 as string) || ""

            const salt = process.env.PAYU_SALT!
            const key = process.env.PAYU_KEY!

            const expectedHash = payuResponseHash(salt, status, udf1, email, firstname, productinfo, amount, txnid, key)
            if (expectedHash !== hash) {
                console.error("[PayU Callback] Hash mismatch for txnid:", txnid)
                const p = await db.payment.findFirst({ where: { gatewayOrderId: txnid }, select: { id: true } })
                return redirectTo(txnid, p?.id ?? "")
            }

            const existing = await db.payment.findFirst({ where: { gatewayOrderId: txnid }, select: { id: true } })
            if (!existing) return redirectTo(txnid, "")
            const paymentId = existing.id

            await db.$transaction(async (tx) => {
                await finalizePayment(tx, paymentId, {
                    status: status === "success" ? "COMPLETED" : "FAILED",
                    gatewayPaymentId: mihpayid || undefined,
                    gatewayResponse: body,
                })
            })

            return redirectTo(txnid, paymentId)
        } catch (e) {
            console.error("[PayU Callback Error]:", e)
            return redirectTo("", "")
        }
    }

    // POST /payments/webhook — PayU server-to-server webhook
    // Handles three payload formats per PayU docs:
    //   • Payment success/failure → form-urlencoded (application/x-www-form-urlencoded)
    //   • Refund events          → JSON  { action: "refund", ... }
    //   • Dispute events         → JSON  { type: "payments", event: "dispute", ... }
    @Route("post", "/payments/webhook")
    async paymentWebhook(c: Ctx) {
        // Always return 200 so PayU doesn't keep retrying on transient errors.
        try {
            const ct = c.req.header("content-type") ?? ""

            // ── Form-urlencoded: payment success / failure ──────────────────────
            if (ct.includes("application/x-www-form-urlencoded")) {
                const body = await c.req.parseBody()
                const txnid = (body.txnid as string) || ""
                const mihpayid = (body.mihpayid as string) || ""
                const status = (body.status as string) || ""
                const hash = (body.hash as string) || ""
                const amount = (body.amount as string) || ""
                const firstname = (body.firstname as string) || ""
                const email = (body.email as string) || ""
                const productinfo = (body.productinfo as string) || ""
                const udf1 = (body.udf1 as string) || ""

                const salt = process.env.PAYU_SALT!
                const key = process.env.PAYU_KEY!

                // Verify reverse hash per PayU docs
                const expectedHash = payuResponseHash(salt, status, udf1, email, firstname, productinfo, amount, txnid, key)
                if (expectedHash !== hash) {
                    console.error("[PayU Webhook] Hash mismatch for txnid:", txnid)
                    return c.json({ received: true }) // 200 to stop retries
                }

                await db.$transaction(async (tx) => {
                    const payment = await tx.payment.findFirst({ where: { gatewayOrderId: txnid }, select: { id: true } })
                    if (!payment) return
                    await finalizePayment(tx, payment.id, {
                        status: status === "success" ? "COMPLETED" : "FAILED",
                        gatewayPaymentId: mihpayid || undefined,
                        gatewayResponse: body,
                    })
                })

                return c.json({ received: true })
            }

            // ── JSON: refund or dispute ─────────────────────────────────────────
            const body = await c.req.json()

            // SECURITY: PayU's JSON webhook payloads (refund / dispute) are not documented anywhere
            // in this codebase, and there's no live sandbox access here to empirically determine the
            // real signing scheme. PayU's form-urlencoded payment webhook signs with a well-known
            // reverse-hash (verified above) — but it's NOT confirmed whether the JSON refund/dispute
            // webhooks reuse that same per-field hash, a different field set, or a shared-secret
            // header instead. Below is a best-effort check: if a `hash` field is present, verify it
            // against the SHA512(salt|...other known fields...|key) pattern using only the field
          // names this code already reads off these specific payloads. If `hash` is ABSENT, there is
            // NO verification at all on this branch — that is a real gap, not a false sense of safety.
            // CONFIRM PayU's actual dispute/refund webhook signing mechanism (hash field order, or a
            // shared-secret header) before relying on this in production.
            function verifyJsonWebhookHashBestEffort(fields: string[], providedHash: string | undefined): boolean {
                if (!providedHash) return false
                const salt = process.env.PAYU_SALT!
                const key = process.env.PAYU_KEY!
                const computed = crypto.createHash("sha512").update([salt, ...fields, key].join("|")).digest("hex")
                return computed === providedHash
            }

            // Refund event: { action: "refund", merchantTxnId, status, amt, mihpayid, hash? }
            if (body.action === "refund") {
                const txnid = (body.merchantTxnId as string) || ""
                const status = (body.status as string) || ""
                const amt = parseFloat((body.amt as string) || "0")
                const gatewayPaymentId = (body.mihpayid as string) || ""
                const providedHash = body.hash as string | undefined

                const hashOk = verifyJsonWebhookHashBestEffort([status, txnid, String(amt), gatewayPaymentId], providedHash)
                if (!hashOk) {
                    console.error(`[PayU Webhook] Refund event signature NOT verified (no confirmed PayU scheme) — txnid: ${txnid}. Processing is SKIPPED until a verified scheme is wired in.`)
                    return c.json({ received: true })
                }

                const payment = await db.payment.findFirst({ where: { gatewayOrderId: txnid } })
                if (payment && status === "success") {
                    const isPartial = amt < Number(payment.totalAmount)
                    await db.payment.update({
                        where: { id: payment.id },
                        data: {
                            status: isPartial ? "PARTIALLY_REFUNDED" : "REFUNDED",
                            refundAmount: amt,
                            refundedAt: new Date(),
                            gatewayPaymentId,
                            gatewayResponse: body as Prisma.InputJsonValue
                        }
                    })
                    console.log(`[PayU Webhook] Refund processed for txnid: ${txnid}, amount: ${amt}`)
                } else if (payment && status === "failure") {
                    console.warn(`[PayU Webhook] Refund failed for txnid: ${txnid}`)
                }
                return c.json({ received: true })
            }

            // Dispute event: { type: "payments", event: "dispute", txn_id, cb_id, cb_status, cb_amount, hash? }
            if (body.type === "payments" && body.event === "dispute") {
                const txnId = (body.txn_id as string) || ""
                const providedHash = body.hash as string | undefined
                const hashOk = verifyJsonWebhookHashBestEffort(
                    [txnId, String(body.cb_id ?? ""), String(body.cb_status ?? ""), String(body.cb_amount ?? "")],
                    providedHash
                )
                if (!hashOk) {
                    console.error(`[PayU Webhook] Dispute event signature NOT verified (no confirmed PayU scheme) — txn_id: ${txnId}. Processing is SKIPPED until a verified scheme is wired in.`)
                    return c.json({ received: true })
                }

                console.warn(`[PayU Webhook] Dispute raised — txn_id: ${txnId}, cb_id: ${body.cb_id}, status: ${body.cb_status}, amount: ${body.cb_amount}`)

                // Resolve the payment via gatewayOrderId or gatewayPaymentId matching txn_id
                const disputedPayment = await db.payment.findFirst({
                    where: { OR: [{ gatewayOrderId: txnId }, { gatewayPaymentId: txnId }] }
                })

                if (disputedPayment) {
                    await db.paymentDispute.create({
                        data: {
                            paymentId: disputedPayment.id,
                            gatewayDisputeId: (body.cb_id as string) ?? null,
                            status: (body.cb_status as string) ?? null,
                            amount: body.cb_amount !== undefined ? parseFloat(String(body.cb_amount)) : null,
                            rawPayload: body as Prisma.InputJsonValue,
                            notifiedAdminAt: null,
                        }
                    })
                    // TODO(next): wire src/lib/utils/notify/email.ts once available, to notify admin of this dispute
                } else {
                    console.error(`[PayU Webhook] Dispute event received but no matching Payment found for txn_id: ${txnId} — dispute NOT persisted.`)
                }

                return c.json({ received: true })
            }

            // Unknown event — log and acknowledge
            console.log("[PayU Webhook] Unknown event received:", JSON.stringify(body).slice(0, 200))
            return c.json({ received: true })
        } catch (e) {
            console.error("[PayU Webhook Error]:", e)
            return c.json({ received: true }) // Always 200 to prevent PayU retries
        }
    }

    // 94. GET /payments — role-scoped
    @Route("get", "/payments")
    async listPayments(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const { skip, limit, page } = parsePagination(c)
            const where: any = {}

            if (user.role === "CUSTOMER") {
                const customer = await db.customer.findUnique({ where: { userId: user.id } })
                if (!customer) return ok(c, paginatedResponse([], 0, { page, limit, skip }))
                where.customerId = customer.id
            }

            const status = c.req.query("status")
            if (status) where.status = { in: status.split(",") }

            const [payments, total] = await Promise.all([
                db.payment.findMany({
                    where, skip, take: limit, orderBy: { createdAt: "desc" },
                    include: {
                        customer: { include: { user: { select: { id: true, name: true, email: true } } } },
                        serviceRequest: { select: { id: true, status: true, service: { select: { id: true, name: true } } } },
                        offer: { select: { id: true, name: true } },
                    }
                }),
                db.payment.count({ where })
            ])
            return ok(c, paginatedResponse(payments, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 95. GET /payments/:id — Any
    @Route("get", "/payments/:id")
    async getPaymentById(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const id = c.req.param("id")
            const payment = await db.payment.findUnique({
                where: { id },
                include: { serviceRequest: true, offer: true }
            })
            if (!payment) return fail(c, "Payment not found", 404)

            if (user.role === "CUSTOMER") {
                const customer = await resolveOwnCustomer(user)
                assertOwnership(c, !!customer && payment.customerId === customer.id)
            } else if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                assertOwnership(c, !!kiosk && payment.serviceRequest?.submittedByKioskId === kiosk.id)
            }

            return ok(c, payment)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 96. POST /payments/:id/verify — Customer or Agent (manual verify)
    // B5: previously a stub that always returned verified:false unless already COMPLETED. Now
    // actually calls PayU's verify_payment command and reconciles via finalizePayment if needed.
    @Route("post", "/payments/:id/verify")
    async verifyPayment(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT")
            const id = c.req.param("id")
            const payment = await db.payment.findUnique({ where: { id } })
            if (!payment) return fail(c, "Payment not found", 404)
            if (payment.status === "COMPLETED") return ok(c, { verified: true, payment })
            if (!payment.gatewayOrderId) return ok(c, { verified: false, status: payment.status })

            const key = process.env.PAYU_KEY!
            const salt = process.env.PAYU_SALT!
            const payuBaseUrl = process.env.PAYU_BASE_URL!
            const txnid = payment.gatewayOrderId

            const verifyHash = payuVerifyHash(key, txnid, salt)
            const verifyRes = await fetch(`${payuBaseUrl}/merchant/postservice.php?form=2`, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({ key, command: "verify_payment", var1: txnid, hash: verifyHash })
            })
            const verifyData = await verifyRes.json() as any
            const txnDetail = verifyData?.transaction_details?.[txnid]
            const txnStatus: string = txnDetail?.status ?? "failure"
            const mihpayid: string = txnDetail?.mihpayid ?? ""

            if (txnStatus === "success") {
                const result = await db.$transaction(async (tx) =>
                    finalizePayment(tx, payment.id, { status: "COMPLETED", gatewayPaymentId: mihpayid || undefined, gatewayResponse: verifyData })
                )
                const finalPayment = await db.payment.findUnique({ where: { id } })
                return ok(c, { verified: true, status: txnStatus, payment: finalPayment, alreadyFinalized: result.alreadyFinalized })
            }

            return ok(c, { verified: false, status: txnStatus, payment })
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[Payment Verify Error]:", e)
            return fail(c, "Internal server error", 500)
        }
    }

    // POST /payments/:id/confirm — Agent or Admin (confirm offline / cash payments)
    @Route("post", "/payments/:id/confirm")
    async confirmPayment(c: Ctx) {
        try {
            await requireRole(c, "AGENT", "ADMIN")
            const id = c.req.param("id")

            const existing = await db.payment.findUnique({ where: { id }, select: { id: true } })
            if (!existing) return fail(c, "Payment not found", 404)

            const result = await db.$transaction(async (tx) => finalizePayment(tx, id, { status: "COMPLETED" }))
            if (result.alreadyFinalized && result.payment?.status === "COMPLETED") {
                // Idempotent — already completed (possibly by a concurrent gateway callback).
            }

            const confirmed = await db.payment.findUnique({ where: { id } })
            return ok(c, confirmed)
        } catch (e: any) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 97. POST /payments/:id/refund — Admin
    // Manual refund: the admin has already sent the money back to the customer
    // outside this system (bank transfer, UPI, cash) — this just records that and
    // reverses the commission(s) + wallet credit tied to the request. No gateway
    // API call is made; PayU's refund API integration was never verified against
    // a live sandbox and money-moving actions should be explicit admin decisions.
    @Route("post", "/payments/:id/refund")
    async refundPayment(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const payment = await db.payment.findUnique({ where: { id } })
            if (!payment) return fail(c, "Payment not found", 404)
            // A PARTIALLY_REFUNDED payment can still be topped up with an additional
            // refund for whatever's left — only REFUNDED (fully) has nothing left.
            if (payment.status !== "COMPLETED" && payment.status !== "PARTIALLY_REFUNDED") {
                return fail(c, "Only COMPLETED or PARTIALLY_REFUNDED payments can be refunded", 400)
            }

            const alreadyRefunded = Number(payment.refundAmount ?? 0)
            const remaining = Number(payment.totalAmount) - alreadyRefunded

            const body = await c.req.json().catch(() => ({}))
            const { amount, note } = body
            const incrementalAmount = amount ? parseFloat(amount) : remaining
            if (!(incrementalAmount > 0) || incrementalAmount > remaining) {
                return fail(c, `Invalid refund amount — up to ₹${remaining.toFixed(2)} remains refundable on this payment`, 400)
            }
            const cumulativeRefundAmount = alreadyRefunded + incrementalAmount

            const updated = await db.$transaction(async (tx) => {
                const fresh = await tx.payment.findUnique({ where: { id } })
                if (!fresh || (fresh.status !== "COMPLETED" && fresh.status !== "PARTIALLY_REFUNDED")) {
                    // Raced with another refund/finalize call — bail without double-processing.
                    return fresh
                }
                const updatedPayment = await processManualRefund(tx, fresh, cumulativeRefundAmount, note)
                await audit(tx, {
                    actorId: admin.id,
                    actorRole: admin.role,
                    action: "PAYMENT_REFUNDED",
                    entity: "Payment",
                    entityId: id,
                    before: { status: fresh.status, refundAmount: alreadyRefunded },
                    after: { status: updatedPayment.status, refundAmount: cumulativeRefundAmount },
                    metadata: { manual: true, note, incrementalAmount },
                })
                return updatedPayment
            })

            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[Refund Payment Error]:", e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 98. GET /refund-requests — Admin: payments refunded as part of cancelling or
    // rejecting a service request (as opposed to a standalone manual refund initiated
    // directly from the Payments page).
    @Route("get", "/refund-requests")
    async listRefundRequests(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const { skip, limit, page } = parsePagination(c)
            const where: Prisma.PaymentWhereInput = {
                status: { in: ["REFUNDED", "PARTIALLY_REFUNDED"] },
                serviceRequest: { status: { in: ["CANCELLED", "REJECTED"] } },
            }
            const [payments, total] = await Promise.all([
                db.payment.findMany({
                    where, skip, take: limit, orderBy: { refundedAt: "desc" },
                    include: {
                        customer: { include: { user: { select: { id: true, name: true, email: true } } } },
                        serviceRequest: { select: { id: true, status: true, notes: true, service: { select: { id: true, name: true } } } },
                    }
                }),
                db.payment.count({ where })
            ])
            return ok(c, paginatedResponse(payments, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
