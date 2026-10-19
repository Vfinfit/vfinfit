import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { calculateAmounts, processManualRefund } from "../payments/payment.service"
import { audit } from "@/lib/utils/audit"
import type { Ctx } from "@/lib/framework/ctx"

export const ALLOWED_TRANSITIONS: Record<string, string[]> = {
    PENDING: ["IN_REVIEW", "DOCUMENTS_REQUIRED", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"],
    IN_REVIEW: ["DOCUMENTS_REQUIRED", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"],
    DOCUMENTS_REQUIRED: ["IN_REVIEW", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"],
    PROCESSING: ["COMPLETED", "REJECTED", "CANCELLED"],
    COMPLETED: [],
    REJECTED: [],
    CANCELLED: [],
}

export function normalizePhone(raw: string): string | null {
    const digits = raw.replace(/\D/g, "")
    if (digits.length !== 10) return null
    return `+91${digits}`
}

@Service()
export class ServiceRequestService {

    @Route("post", "/service-requests")
    async createServiceRequest(c: Ctx) {
        try {
            const user = await requireRole(c, "CUSTOMER", "AGENT")
            const body = await c.req.json()
            let { customerId, walkIn, serviceId, pricingId, offerId } = body
            // Customers submit on their own behalf — resolve their customerId from session
            if (!customerId && !walkIn && user.role === "CUSTOMER") {
                const customer = await db.customer.findFirst({ where: { userId: user.id }, select: { id: true } })
                if (!customer) return fail(c, "Customer profile not found", 404)
                customerId = customer.id
            }
            if ((!customerId && !walkIn) || !serviceId) return fail(c, "customerId or walkIn, and serviceId are required", 400)

            // Verify service exists
            const service = await db.service.findUnique({
                where: { id: serviceId, isActive: true },
                include: { requiredDocuments: { select: { documentTypeId: true } }, pricing: { where: { isActive: true } } }
            })
            if (!service) return fail(c, "Service not found or inactive", 404)

            // Resolve submittedByKioskId for agents
            let submittedByKioskId: string | undefined
            if (user.role === "AGENT") {
                const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
                submittedByKioskId = kiosk?.id
            }

            const serviceRequest = await db.$transaction(async (tx) => {
                let finalCustomerId = customerId;

                // Handle Walk-in / External Client — create a pending customer stub
                if (!finalCustomerId && walkIn) {
                    const { name, email, phone: rawWalkInPhone } = walkIn as { name?: string; email?: string; phone?: string };

                    // Validate + normalize phone
                    let walkInPhone: string | null = null
                    if (rawWalkInPhone) {
                        walkInPhone = normalizePhone(rawWalkInPhone)
                        if (!walkInPhone) throw new Error("INVALID_PHONE")
                    }
                    if (!email && !walkInPhone) throw new Error("WALKIN_NO_CONTACT");

                    // Reuse existing stub if contact already matches (global check)
                    const existingStub = await tx.customer.findFirst({
                        where: {
                            OR: [
                                ...(email      ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
                                ...(walkInPhone ? [{ phone: walkInPhone }] : []),
                                ...(email      ? [{ user: { email: { equals: email, mode: "insensitive" as const } } }] : []),
                                ...(walkInPhone ? [{ user: { phone: walkInPhone } }] : []),
                            ],
                        }
                    });

                    if (existingStub) {
                        finalCustomerId = existingStub.id;
                    } else {
                        const stub = await tx.customer.create({
                            data: {
                                userId: null,
                                name: name ?? null,
                                email: email ?? null,
                                phone: walkInPhone,
                                referralSource: "AGENT",
                                referredByKioskId: submittedByKioskId ?? null,
                            }
                        });
                        finalCustomerId = stub.id;
                    }
                }

                if (!finalCustomerId) throw new Error("NO_CUSTOMER");

                const sr = await tx.serviceRequest.create({
                    data: { customerId: finalCustomerId, serviceId, submittedByKioskId }
                })
                // Auto-create document shells for each required document
                if (service.requiredDocuments.length > 0) {
                    await tx.serviceRequestDocument.createMany({
                        data: service.requiredDocuments.map(d => ({
                            serviceRequestId: sr.id,
                            documentTypeId: d.documentTypeId,
                        }))
                    })
                }

                // Resolve pricing: use supplied pricingId or auto-pick the active tier
                const resolvedPricing = pricingId
                    ? await tx.servicePricing.findUnique({ where: { id: pricingId } })
                    : await tx.servicePricing.findFirst({
                        where: {
                            serviceId,
                            isActive: true,
                            OR: [{ validFrom: null }, { validFrom: { lte: new Date() } }],
                            AND: [{ OR: [{ validTo: null }, { validTo: { gte: new Date() } }] }],
                        },
                        orderBy: { createdAt: "desc" }
                    })

                // Calculate amounts including taxes and discount via shared helper
                const calcResult = resolvedPricing ? await calculateAmounts(resolvedPricing.id, offerId) : null
                const amounts = calcResult ?? {
                    baseAmount: 0, taxAmount: 0, discountAmount: 0,
                    totalAmount: 0, currency: "INR", taxBreakdown: []
                }

                // NOTE: payment-per-service-request lifecycle is owned by a future "Money integrity" wave — do not change this here.
                await tx.payment.create({
                    data: {
                        serviceRequestId: sr.id,
                        customerId: finalCustomerId,
                        baseAmount: amounts.baseAmount,
                        taxAmount: amounts.taxAmount,
                        discountAmount: amounts.discountAmount,
                        totalAmount: amounts.totalAmount,
                        currency: amounts.currency,
                        taxBreakdown: amounts.taxBreakdown as unknown as any,
                        ...(offerId && { offerId }),
                        method: "UPI",
                        status: "PENDING"
                    }
                })

                return sr
            })

            const full = await db.serviceRequest.findUnique({
                where: { id: serviceRequest.id },
                include: { documents: { include: { documentType: { select: { id: true, name: true } } } }, service: { select: { id: true, name: true } }, payments: true }
            })
            return ok(c, full, 201)
        } catch (e: any) {
            if (e instanceof Error) {
                if (e.message === "WALKIN_NO_CONTACT") return fail(c, "Walk-in client must have at least an email or phone number", 400)
                if (e.message === "INVALID_PHONE") return fail(c, "Phone number must be exactly 10 digits (no prefix)", 400)
                if (e.message === "NO_CUSTOMER") return fail(c, "Customer resolution failed", 400)
            }
            if (isAuthError(e)) return e.response
            console.error("[ServiceRequest POST] Error:", e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 75. GET /service-requests — role-scoped
    @Route("get", "/service-requests")
    async listServiceRequests(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const { skip, limit, page } = parsePagination(c)
            const status = c.req.query("status") as any
            const queryCustomerId = c.req.query("customerId")
            const queryServiceId = c.req.query("serviceId")

            const where: any = {}
            if (status) where.status = status
            if (queryCustomerId && queryCustomerId.trim() !== "") where.customerId = queryCustomerId
            if (queryServiceId && queryServiceId.trim() !== "") where.serviceId = queryServiceId

            if (user.role === "CUSTOMER") {
                const customer = await db.customer.findUnique({ where: { userId: user.id } })
                if (!customer) return ok(c, paginatedResponse([], 0, { page, limit, skip }))
                where.customerId = customer.id
            } else if (user.role === "AGENT") {
                const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
                if (!kiosk) return ok(c, paginatedResponse([], 0, { page, limit, skip }))
                where.submittedByKioskId = kiosk.id
            }

            const [requests, total] = await Promise.all([
                db.serviceRequest.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: { service: { select: { id: true, name: true } }, payments: true, customer: { include: { user: { select: { id: true, name: true, email: true } } } } } }),
                db.serviceRequest.count({ where })
            ])
            return ok(c, paginatedResponse(requests, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 76. GET /service-requests/:id — Any
    @Route("get", "/service-requests/:id")
    async getServiceRequestById(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const id = c.req.param("id")
            const sr = await db.serviceRequest.findUnique({
                where: { id },
                include: {
                    service: true, customer: { include: { user: { select: { id: true, name: true, email: true } } } },
                    documents: { include: { documentType: { include: { fields: { orderBy: { order: "asc" } } } }, fieldValues: true } },
                    payments: true, commissions: true
                }
            })
            if (!sr) return fail(c, "Service request not found", 404)

            // Enforce role-based access
            if (user.role === "CUSTOMER") {
                const customer = await db.customer.findUnique({ where: { userId: user.id } })
                if (!customer || sr.customerId !== customer.id) return fail(c, "Forbidden", 403)
            } else if (user.role === "AGENT") {
                const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
                if (!kiosk || sr.submittedByKioskId !== kiosk.id) return fail(c, "Forbidden", 403)
            }

            return ok(c, sr)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 77. PUT /service-requests/:id/status — Admin
    @Route("put", "/service-requests/:id/status")
    async updateStatus(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const sr = await db.serviceRequest.findUnique({
                where: { id },
                include: {
                    customer: { include: { user: { select: { name: true, email: true, phone: true } } } },
                    service: { select: { name: true } }
                }
            })
            if (!sr) return fail(c, "Service request not found", 404)
            const body = await c.req.json()
            const { status, reason, refundAmount } = body
            if (!status) return fail(c, "status is required", 400)

            const currentStatus = sr.status
            const allowed = ALLOWED_TRANSITIONS[currentStatus] ?? []
            if (!allowed.includes(status)) {
                return fail(c, `Cannot transition from ${currentStatus} to ${status}`, 409)
            }

            // Correct flow: document verification -> payment -> deliverables shared ->
            // completed. A request can only be marked COMPLETED once every required
            // document has actually been APPROVED, payment has actually gone through,
            // and the admin has shared at least one deliverable back to the client.
            if (status === "COMPLETED") {
                const unapprovedCount = await db.serviceRequestDocument.count({
                    where: { serviceRequestId: id, status: { not: "APPROVED" } }
                })
                if (unapprovedCount > 0) {
                    return fail(c, "Cannot complete: not all documents have been approved yet", 409)
                }
                const hasCompletedPayment = await db.payment.findFirst({
                    where: { serviceRequestId: id, status: "COMPLETED" },
                    select: { id: true },
                })
                if (!hasCompletedPayment) {
                    return fail(c, "Cannot complete: payment has not been completed for this request", 409)
                }
                const deliverableCount = await db.serviceDeliverable.count({ where: { serviceRequestId: id } })
                if (deliverableCount === 0) {
                    return fail(c, "Cannot complete: upload at least one deliverable for the client first", 409)
                }
            }

            // REJECTED requires a reason so the customer knows why — persisted onto the
            // existing `notes` field (already surfaced to the client on the SR read endpoint).
            if (status === "REJECTED" && !reason?.trim()) {
                return fail(c, "reason is required when rejecting a service request", 400)
            }

            // Cancelling OR rejecting a request that's already been paid requires the admin to
            // say how much of the payment is refundable — refunds are always manual (see
            // processManualRefund): the admin sends the money back outside this system and
            // this just records that amount, reverses commission(s), and claws back the wallet.
            let completedPayment: { id: string; totalAmount: any; serviceRequestId: string } | null = null
            let parsedRefundAmount = 0
            if (status === "CANCELLED" || status === "REJECTED") {
                completedPayment = await db.payment.findFirst({
                    where: { serviceRequestId: id, status: "COMPLETED" },
                    select: { id: true, totalAmount: true, serviceRequestId: true }
                })
                if (completedPayment) {
                    parsedRefundAmount = refundAmount !== undefined ? parseFloat(refundAmount) : NaN
                    if (!(parsedRefundAmount > 0) || parsedRefundAmount > Number(completedPayment.totalAmount)) {
                        return fail(c, `This request has a completed payment of ₹${completedPayment.totalAmount} — refundAmount (> 0 and <= that amount) is required to ${status === "CANCELLED" ? "cancel" : "reject"} it`, 400)
                    }
                }
            }

            const updated = await db.$transaction(async (tx) => {
                const updatedSr = await tx.serviceRequest.update({
                    where: { id },
                    data: { status, ...(reason?.trim() ? { notes: reason.trim() } : {}) }
                })

                if (completedPayment) {
                    await processManualRefund(tx, completedPayment, parsedRefundAmount, `Refunded due to service request ${status === "CANCELLED" ? "cancellation" : "rejection"}${reason?.trim() ? `: ${reason.trim()}` : ""}`)
                }

                await audit(tx, {
                    actorId: user.id, actorRole: user.role,
                    action: "SERVICE_REQUEST_STATUS_CHANGED",
                    entity: "ServiceRequest", entityId: id,
                    before: { status: currentStatus },
                    after: {
                        status, ...(reason?.trim() ? { reason: reason.trim() } : {}),
                        ...(completedPayment ? { refundAmount: parsedRefundAmount, paymentId: completedPayment.id } : {}),
                    },
                })

                // Enqueue notification in durable outbox for client notification
                const recipientEmail = sr.customer?.email ?? sr.customer?.user?.email
                if (recipientEmail && recipientEmail.includes("@")) {
                    const eventKey = `REQUEST_STATUS:${id}:${status}:${Date.now()}`
                    const payload = {
                        request_id: id,
                        status,
                        status_reason: reason?.trim() || null,
                        service_name: sr.service?.name || "Service Application",
                        customer_name: sr.customer?.name || sr.customer?.user?.name || "Valued Client",
                        phone: sr.customer?.phone || sr.customer?.user?.phone || null,
                    }
                    try {
                        await tx.$executeRawUnsafe(
                            `INSERT INTO public.portal_email_outbox (event_key, event_type, recipient, payload)
                             VALUES ($1, $2, $3, $4::jsonb)
                             ON CONFLICT (event_key) DO NOTHING`,
                            eventKey,
                            "REQUEST_STATUS",
                            recipientEmail,
                            JSON.stringify(payload)
                        )
                    } catch (outboxErr) {
                        console.warn("[ServiceRequest] Outbox enqueue warning:", outboxErr)
                    }
                }

                return updatedSr
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 78. PUT /service-requests/:id/cancel — Customer or Agent
    @Route("put", "/service-requests/:id/cancel")
    async cancelServiceRequest(c: Ctx) {
        try {
            const user = await requireRole(c, "CUSTOMER", "AGENT")
            const id = c.req.param("id")
            const sr = await db.serviceRequest.findUnique({ where: { id } })
            if (!sr) return fail(c, "Service request not found", 404)
            if (sr.status !== "PENDING") return fail(c, "Only PENDING requests can be cancelled", 400)
            if (user.role === "CUSTOMER") {
                const customer = await db.customer.findUnique({ where: { userId: user.id } })
                if (!customer || sr.customerId !== customer.id) return fail(c, "Forbidden", 403)
            }
            const updated = await db.serviceRequest.update({ where: { id }, data: { status: "CANCELLED" } })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 79. PUT /service-requests/:id/notes — Admin or Agent
    @Route("put", "/service-requests/:id/notes")
    async updateNotes(c: Ctx) {
        try {
            await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const sr = await db.serviceRequest.findUnique({ where: { id } })
            if (!sr) return fail(c, "Service request not found", 404)
            const body = await c.req.json()
            const { notes } = body
            const updated = await db.serviceRequest.update({ where: { id }, data: { notes } })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 80. GET /service-requests/:id/timeline — Any (audit trail via updatedAt snapshots)
    @Route("get", "/service-requests/:id/timeline")
    async getTimeline(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const id = c.req.param("id")
            const sr = await db.serviceRequest.findUnique({
                where: { id },
                select: {
                    id: true, status: true, notes: true, createdAt: true, updatedAt: true, customerId: true, submittedByKioskId: true,
                    documents: { select: { status: true, submittedAt: true, reviewedAt: true, reviewNote: true, documentType: { select: { name: true } } } },
                    deliverables: { select: { id: true, fileName: true, createdAt: true } },
                }
            })
            if (!sr) return fail(c, "Service request not found", 404)

            // Enforce role-based access, same scoping as the SR read endpoint
            if (user.role === "CUSTOMER") {
                const customer = await db.customer.findUnique({ where: { userId: user.id } })
                if (!customer || sr.customerId !== customer.id) return fail(c, "Forbidden", 403)
            } else if (user.role === "AGENT") {
                const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
                if (!kiosk || sr.submittedByKioskId !== kiosk.id) return fail(c, "Forbidden", 403)
            }

            // Build a lightweight timeline from available timestamps
            const events: { id: string; event: string; description?: string; createdAt: Date | null }[] = [
                { id: `created-${sr.id}`, event: "Service request created", createdAt: sr.createdAt },
            ]
            for (const doc of sr.documents) {
                if (doc.submittedAt) events.push({ id: `doc-sub-${doc.documentType.name}-${doc.submittedAt.getTime()}`, event: `Document submitted: ${doc.documentType.name}`, createdAt: doc.submittedAt })
                if (doc.reviewedAt) events.push({ id: `doc-rev-${doc.documentType.name}-${doc.reviewedAt.getTime()}`, event: `Document reviewed (${doc.status}): ${doc.documentType.name}`, description: doc.reviewNote ?? undefined, createdAt: doc.reviewedAt })
            }
            for (const del of sr.deliverables) {
                events.push({ id: `deliverable-${del.id}`, event: `Deliverable uploaded: ${del.fileName}`, createdAt: del.createdAt })
            }
            events.push({
                id: `status-${sr.id}-${sr.updatedAt.getTime()}`,
                event: `Current status: ${sr.status}`,
                description: (sr.status === "REJECTED" && sr.notes) ? sr.notes : undefined,
                createdAt: sr.updatedAt,
            })
            events.sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0))

            return ok(c, events)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
