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

// ── Cashfree Payment Gateway Helpers ──────────────────────────────────────────

export function cashfreeConfig() {
    const mode = process.env.CASHFREE_ENV === "production" ? "production" : "sandbox"
    const baseUrl = process.env.CASHFREE_API_BASE_URL || (mode === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg")
    return {
        enabled: process.env.CASHFREE_ENABLED !== "false",
        mode,
        appId: process.env.CASHFREE_APP_ID || process.env.CASHFREE_CLIENT_ID || "",
        secret: process.env.CASHFREE_SECRET_KEY || process.env.CASHFREE_CLIENT_SECRET || "",
        baseUrl,
    }
}

export function cashfreeSignature(body: string, timestamp: string | number, secret: string): string {
    return crypto.createHmac("sha256", secret).update(String(timestamp) + body).digest("base64")
}

export function validCashfreeSignature(body: string, timestamp: string | number, supplied: string, secret: string): boolean {
    if (!body || !timestamp || !supplied || !secret) return false
    const ts = Number(timestamp)
    const now = Date.now() / 1000
    // Max clock skew: 300 seconds (5 minutes)
    if (isNaN(ts) || Math.abs(now - ts) > 300) return false
    const expected = Buffer.from(cashfreeSignature(body, timestamp, secret))
    const received = Buffer.from(String(supplied))
    return expected.length === received.length && crypto.timingSafeEqual(expected, received)
}

export function assertValidPaymentTransition(current: string, next: string): void {
    const allowed: Record<string, string[]> = {
        PENDING: ["COMPLETED", "FAILED", "CANCELLED"],
        CREATED: ["PENDING", "COMPLETED", "FAILED", "CANCELLED"],
        COMPLETED: ["PARTIALLY_REFUNDED", "REFUNDED"],
        PARTIALLY_REFUNDED: ["REFUNDED"],
        FAILED: [],
        CANCELLED: [],
        REFUNDED: [],
    }
    if (current === next) return
    if (!allowed[current] || !allowed[current].includes(next)) {
        throw new Error(`Invalid payment state transition from ${current} to ${next}`)
    }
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

    // POST /payments/cashfree/initiate — Agent or Customer
    // Creates Cashfree order using server-authoritative invoice amount
    @Route("post", "/payments/cashfree/initiate")
    async initiateCashfreePayment(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const body = await c.req.json()
            const { paymentId, returnUrl } = body
            if (!paymentId) return fail(c, "paymentId is required", 400)

            const payment = await db.payment.findUnique({
                where: { id: paymentId },
                include: {
                    customer: { include: { user: true } },
                    serviceRequest: { include: { service: true } }
                }
            })
            if (!payment) return fail(c, "Payment record not found", 404)
            if (payment.status === "COMPLETED") return fail(c, "Payment is already completed", 400)

            // Authoritative check on customer ownership / kiosk scoping
            if (user.role === "CUSTOMER") {
                const customer = await resolveOwnCustomer(user)
                if (!customer || payment.customerId !== customer.id) {
                    return fail(c, "Access denied: this payment does not belong to your account", 403)
                }
            } else if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                if (!kiosk || payment.serviceRequest?.submittedByKioskId !== kiosk.id) {
                    return fail(c, "Access denied: this payment does not belong to your kiosk", 403)
                }
            }

            const finalTotal = Number(payment.totalAmount)
            if (finalTotal <= 0 || isNaN(finalTotal)) return fail(c, "Invalid payment amount", 400)

            const cfg = cashfreeConfig()
            if (!cfg.enabled || !cfg.appId || !cfg.secret) {
                console.error("[Cashfree] Missing CASHFREE_APP_ID / CASHFREE_SECRET_KEY.")
                return fail(c, "Payment gateway configuration error. Please contact support.", 503)
            }

            // Generate deterministic orderId with paymentId prefix
            const orderId = `VFIN_${paymentId.replace(/-/g, "").slice(0, 16)}_${Date.now()}`
            const customer = payment.customer
            const customerId = customer?.user?.id ?? customer?.id ?? user.id
            const customerName = (customer?.user?.name ?? customer?.name ?? "Customer").trim()
            const customerEmail = customer?.user?.email ?? customer?.email ?? "support@vfinfit.com"
            const customerPhone = String(customer?.user?.phone ?? customer?.phone ?? "9999999999").replace(/\D/g, "").slice(-10) || "9999999999"

            const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000"
            const defaultReturnUrl = returnUrl || `${frontendUrl}/client?cashfree_order_id=${encodeURIComponent(orderId)}`
            const notifyUrl = `${frontendUrl}/api/cashfree/webhook`

            // Call Cashfree PG Order API with x-idempotency-key
            const response = await fetch(`${cfg.baseUrl}/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-version": "2023-08-01",
                    "x-client-id": cfg.appId,
                    "x-client-secret": cfg.secret,
                    "x-idempotency-key": paymentId,
                },
                body: JSON.stringify({
                    order_id: orderId,
                    order_amount: finalTotal,
                    order_currency: "INR",
                    customer_details: {
                        customer_id: customerId,
                        customer_name: customerName,
                        customer_email: customerEmail,
                        customer_phone: customerPhone,
                    },
                    order_meta: {
                        return_url: defaultReturnUrl,
                        notify_url: notifyUrl,
                    },
                    order_note: `vFINFIT Service Request: ${payment.serviceRequest?.service?.name ?? payment.serviceRequestId}`,
                }),
                signal: AbortSignal.timeout(15000),
            })

            const cfData = (await response.json().catch(() => ({}))) as Record<string, any>
            if (!response.ok || !cfData.payment_session_id) {
                console.error("[Cashfree Initiate Error]:", cfData)
                return fail(c, cfData.message || "Cashfree could not create payment order", response.status || 502)
            }

            // Update database with orderId
            await db.payment.update({
                where: { id: paymentId },
                data: { gatewayOrderId: orderId }
            })

            return ok(c, {
                orderId,
                paymentSessionId: cfData.payment_session_id,
                mode: cfg.mode,
                amount: finalTotal,
                currency: "INR"
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[Cashfree Initiate Exception]:", e)
            return fail(c, "Internal server error initiating payment", 500)
        }
    }

    // POST /payments/cashfree/verify — public or authenticated
    @Route("post", "/payments/cashfree/verify")
    async verifyCashfreePayment(c: Ctx) {
        try {
            await requireAuth(c)
            const { orderId } = await c.req.json()
            if (!orderId) return fail(c, "orderId is required", 400)

            const cfg = cashfreeConfig()
            if (!cfg.appId || !cfg.secret) {
                return fail(c, "Payment gateway configuration error", 503)
            }

            const payment = await db.payment.findFirst({
                where: { gatewayOrderId: orderId },
                select: { id: true, status: true, totalAmount: true }
            })
            if (!payment) return fail(c, "Payment record not found", 404)

            if (payment.status === "COMPLETED") {
                return ok(c, { success: true, status: "COMPLETED", alreadyCompleted: true })
            }

            // Call Cashfree API GET /orders/{order_id}
            const orderRes = await fetch(`${cfg.baseUrl}/orders/${encodeURIComponent(orderId)}`, {
                headers: {
                    "x-api-version": "2023-08-01",
                    "x-client-id": cfg.appId,
                    "x-client-secret": cfg.secret,
                },
                signal: AbortSignal.timeout(15000),
            })
            const orderData = (await orderRes.json().catch(() => ({}))) as Record<string, any>

            if (orderData.order_status === "PAID") {
                // Fetch payment details to obtain cf_payment_id
                const paymentsRes = await fetch(`${cfg.baseUrl}/orders/${encodeURIComponent(orderId)}/payments`, {
                    headers: {
                        "x-api-version": "2023-08-01",
                        "x-client-id": cfg.appId,
                        "x-client-secret": cfg.secret,
                    },
                    signal: AbortSignal.timeout(15000),
                })
                const paymentsList = (await paymentsRes.json().catch(() => [])) as any[]
                const successfulPayment = Array.isArray(paymentsList)
                    ? paymentsList.find(p => p.payment_status === "SUCCESS") || paymentsList[0]
                    : null
                const cfPaymentId = successfulPayment?.cf_payment_id ? String(successfulPayment.cf_payment_id) : undefined

                await db.$transaction(async (tx) => {
                    await finalizePayment(tx, payment.id, {
                        status: "COMPLETED",
                        gatewayPaymentId: cfPaymentId,
                        gatewayResponse: orderData,
                    })
                })
                return ok(c, { success: true, status: "COMPLETED" })
            }

            return ok(c, { success: false, status: orderData.order_status || "PENDING" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[Cashfree Verify Error]:", e)
            return fail(c, "Internal server error verifying payment", 500)
        }
    }

    // POST /payments/cashfree/webhook & POST /payments/webhook — Cashfree Server-to-Server Webhook
    @Route("post", "/payments/cashfree/webhook")
    @Route("post", "/payments/webhook")
    async cashfreeWebhook(c: Ctx) {
        try {
            const rawBody = await c.req.text()
            const timestamp = c.req.header("x-webhook-timestamp") || ""
            const suppliedSig = c.req.header("x-webhook-signature") || ""
            const cfg = cashfreeConfig()

            if (!cfg.enabled || !cfg.secret) {
                console.error("[Cashfree Webhook] Gateway disabled or secret unconfigured.")
                return fail(c, "Payment gateway unconfigured", 500)
            }

            if (!validCashfreeSignature(rawBody, timestamp, suppliedSig, cfg.secret)) {
                console.error("[Cashfree Webhook] Signature verification failed or expired.")
                return fail(c, "Invalid or expired webhook signature", 401)
            }

            let payload: Record<string, any> = {}
            try {
                payload = JSON.parse(rawBody)
            } catch (err) {
                return fail(c, "Malformed webhook JSON payload", 400)
            }

            const paymentData = payload.data?.payment || {}
            const orderData = payload.data?.order || {}
            const orderId = String(orderData.order_id || paymentData.order_id || "")
            const cfPaymentId = paymentData.cf_payment_id ? String(paymentData.cf_payment_id) : undefined
            const paymentStatus = paymentData.payment_status || orderData.order_status || ""

            if (!orderId) {
                return fail(c, "Missing order_id in webhook payload", 400)
            }

            if (paymentStatus === "SUCCESS" || paymentStatus === "PAID") {
                await db.$transaction(async (tx) => {
                    const payment = await tx.payment.findFirst({
                        where: { gatewayOrderId: orderId },
                        select: { id: true, status: true }
                    })
                    if (!payment) {
                        console.warn(`[Cashfree Webhook] No payment found for order: ${orderId}`)
                        return
                    }
                    assertValidPaymentTransition(payment.status, "COMPLETED")
                    await finalizePayment(tx, payment.id, {
                        status: "COMPLETED",
                        gatewayPaymentId: cfPaymentId,
                        gatewayResponse: payload,
                    })
                })
            }

            return c.json({ received: true })
        } catch (e) {
            console.error("[Cashfree Webhook Error]:", e)
            return fail(c, "Internal server error processing webhook", 500)
        }
    }

    // Deprecated PayU routes fail closed with HTTP 410 Gone
    @Route("post", "/payments/payu/initiate")
    @Route("post", "/payments/payu/verify")
    @Route("post", "/payments/payu/callback")
    async payuDecommissioned(c: Ctx) {
        return fail(c, "PayU gateway is permanently decommissioned. Cashfree Payments is the sole active payment provider.", 410)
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
            } else if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                if (!kiosk) return ok(c, paginatedResponse([], 0, { page, limit, skip }))
                where.serviceRequest = { submittedByKioskId: kiosk.id }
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

            const cfg = cashfreeConfig()
            if (!cfg.enabled || !cfg.appId || !cfg.secret) {
                return ok(c, { verified: false, status: payment.status, note: "Cashfree credentials not configured" })
            }
            const orderRes = await fetch(`${cfg.baseUrl}/orders/${encodeURIComponent(payment.gatewayOrderId)}`, {
                headers: {
                    "x-client-id": cfg.appId,
                    "x-client-secret": cfg.secret,
                    "x-api-version": "2023-08-01",
                    "Content-Type": "application/json"
                }
            })
            const orderData = await orderRes.json() as any
            const orderStatus: string = orderData?.order_status ?? "ACTIVE"

            if (orderStatus === "PAID") {
                const result = await db.$transaction(async (tx) =>
                    finalizePayment(tx, payment.id, {
                        status: "COMPLETED",
                        gatewayPaymentId: orderData?.cf_order_id ? String(orderData.cf_order_id) : undefined,
                        gatewayResponse: orderData
                    })
                )
                const finalPayment = await db.payment.findUnique({ where: { id } })
                return ok(c, { verified: true, status: orderStatus, payment: finalPayment, alreadyFinalized: result.alreadyFinalized })
            }

            return ok(c, { verified: false, status: orderStatus, payment })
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
