import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { getSupabaseAdmin } from "@/lib/utils/auth"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { assertOwnership, resolveAgentKiosk } from "@/lib/utils/ownership"
import { audit } from "@/lib/utils/audit"
import type { Ctx } from "@/lib/framework/ctx"

function normalizePhone(raw: string): string | null {
    const digits = raw.replace(/\D/g, "")
    if (digits.length !== 10) return null
    return `+91${digits}`
}

@Service()
export class CustomerService {

    // ── NEW ── POST /customers/register — Agent (lead-free, creates pending stub)
    // IMPORTANT: declared above POST /customers to avoid route collision
    @Route("post", "/customers/register")
    async registerPendingCustomer(c: Ctx) {
        try {
            // Allow Admin to act as an agent if they have a kiosk assigned
            const user = await requireRole(c, "ADMIN", "AGENT")
            const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
            if (!kiosk) return fail(c, "No kiosk found for this user", 404)

            const body = await c.req.json()
            const { name, email, phone: rawPhone } = body

            let phone: string | null = null
            if (rawPhone) {
                phone = normalizePhone(rawPhone)
                if (!phone) return fail(c, "Invalid phone number. Must be exactly 10 digits.", 400)
            }

            if (!email && !phone) return fail(c, "At least one of email or phone is required", 400)

            // Duplicate check — global deduplication across stubs and registered users
            const duplicate = await db.customer.findFirst({
                where: {
                    OR: [
                        ...(email ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
                        ...(phone ? [{ phone }] : []),
                        ...(email ? [{ user: { email: { equals: email, mode: "insensitive" as const } } }] : []),
                        ...(phone ? [{ user: { phone } }] : []),
                    ]
                }
            })
            if (duplicate) return fail(c, "A client with this email or phone is already registered in the system", 409)

            const customer = await db.customer.create({
                data: {
                    userId: null,
                    name,
                    email,
                    phone,
                    referredByKioskId: kiosk.id,
                    referralSource: "AGENT",
                }
            })
            return ok(c, customer, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 21. POST /customers — Agent (existing flow: link already-registered user to kiosk)
    @Route("post", "/customers")
    async registerCustomer(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT")
            const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
            if (!kiosk) return fail(c, "No kiosk found for this agent", 404)

            const body = await c.req.json()
            const { userId } = body
            if (!userId) return fail(c, "userId is required", 400)

            const targetUser = await db.user.findUnique({ where: { id: userId } })
            if (!targetUser) return fail(c, "User not found", 404)

            // Check if customer record already exists
            const existing = await db.customer.findUnique({ where: { userId } })
            if (existing) {
                // Update to link this kiosk
                const updated = await db.customer.update({
                    where: { userId },
                    data: { referredByKioskId: kiosk.id, referralSource: "AGENT" },
                    include: { user: { select: { id: true, name: true, email: true, phone: true } } }
                })
                return ok(c, updated)
            }

            const customer = await db.customer.create({
                data: { userId, referredByKioskId: kiosk.id, referralSource: "AGENT" },
                include: { user: { select: { id: true, name: true, email: true, phone: true } } }
            })
            return ok(c, customer, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 22. GET /customers — Admin / Agent
    // Returns ALL customers for the kiosk scope — both pending (userId=null) and linked
    @Route("get", "/customers")
    async listCustomers(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const { skip, limit, page } = parsePagination(c)
            const search = c.req.query("search")
            const kioskId = c.req.query("kioskId")

            // For agents: always scope to their own kiosk (ignore any client-supplied kioskId
            // to prevent an agent from querying another kiosk's customers)
            let resolvedKioskId = kioskId
            if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                resolvedKioskId = kiosk?.id
            }

            const where: any = {}
            if (resolvedKioskId) where.referredByKioskId = resolvedKioskId
            // No userId filter — include both pending stubs and linked records

            if (search) {
                // Search stub fields (name/email/phone) AND linked user fields
                where.OR = [
                    { name: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                    { phone: { contains: search, mode: "insensitive" } },
                    { user: { name: { contains: search, mode: "insensitive" } } },
                    { user: { email: { contains: search, mode: "insensitive" } } },
                    { user: { phone: { contains: search, mode: "insensitive" } } },
                ]
            }

            const [customers, total] = await Promise.all([
                db.customer.findMany({
                    where,
                    skip,
                    take: limit,
                    orderBy: { createdAt: "desc" },
                    include: {
                        user: { select: { id: true, name: true, email: true, phone: true } },
                        referredByKiosk: { select: { id: true, city: true } }
                    }
                }),
                db.customer.count({ where })
            ])
            return ok(c, paginatedResponse(customers, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 23. GET /customers/me — Customer
    @Route("get", "/customers/me")
    async getMyCustomerProfile(c: Ctx) {
        try {
            const user = await requireRole(c, "CUSTOMER")
            const customer = await db.customer.findUnique({
                where: { userId: user.id },
                include: { user: { select: { id: true, name: true, email: true, phone: true, image: true } }, referredByKiosk: { select: { id: true, city: true } } }
            })
            if (!customer) return fail(c, "Customer profile not found", 404)
            return ok(c, customer)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // GET /customers/lookup — Agent only (cross-kiosk customer search by phone/email)
    @Route("get", "/customers/lookup")
    async lookupCustomer(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT")
            const phone = c.req.query("phone")
            const email = c.req.query("email")

            if (!phone && !email) {
                return fail(c, "At least one of phone or email is required", 400)
            }

            const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })

            const orConditions: any[] = []
            if (email) orConditions.push({ email: { equals: email, mode: "insensitive" as const } })
            if (phone) orConditions.push({ phone })
            if (email) orConditions.push({ user: { email: { equals: email, mode: "insensitive" as const } } })
            if (phone) orConditions.push({ user: { phone } })

            const customers = await db.customer.findMany({
                where: { OR: orConditions },
                include: {
                    user: { select: { id: true, name: true, email: true, phone: true } },
                    referredByKiosk: { select: { id: true, city: true, agentId: true } }
                }
            })
            const result = customers.map(customer => ({
                id: customer.id,
                name: customer.name ?? customer.user?.name ?? null,
                email: customer.email ?? customer.user?.email ?? null,
                phone: customer.phone ?? customer.user?.phone ?? null,
                referredByKioskId: customer.referredByKioskId,
                isCrossKiosk: kiosk
                    ? customer.referredByKioskId !== null && customer.referredByKioskId !== kiosk.id
                    : false,
            }))

            return ok(c, result)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 24. GET /customers/:id — Admin or Agent
    @Route("get", "/customers/:id")
    async getCustomerById(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const customer = await db.customer.findUnique({
                where: { id },
                include: { user: { select: { id: true, name: true, email: true, phone: true, image: true } }, referredByKiosk: { select: { id: true, city: true } } }
            })
            if (!customer) return fail(c, "Customer not found", 404)
            if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                assertOwnership(c, !!kiosk && customer.referredByKioskId === kiosk.id)
            }
            return ok(c, customer)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 25. PUT /customers/:id — Admin
    @Route("put", "/customers/:id")
    async updateCustomer(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const customer = await db.customer.findUnique({ where: { id } })
            if (!customer) return fail(c, "Customer not found", 404)
            const body = await c.req.json()
            const { referredByKioskId, referralSource } = body
            const updated = await db.customer.update({
                where: { id },
                data: {
                    ...(referredByKioskId !== undefined && { referredByKioskId }),
                    ...(referralSource && { referralSource }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 25b. DELETE /customers/:id — Admin. Explicit, confirmed removal that
    // cascades their payment/commission/service-request history — the admin
    // UI's confirm dialog spells this out before calling it. A snapshot of
    // what's being removed is written to the audit log first (before the
    // rows are gone) so there's still a record of the deletion itself, even
    // though the underlying financial rows are permanently deleted.
    @Route("delete", "/customers/:id")
    async deleteCustomer(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const customer = await db.customer.findUnique({
                where: { id },
                include: { user: { select: { name: true, email: true, phone: true } } }
            })
            if (!customer) return fail(c, "Customer not found", 404)

            const [paymentCount, commissionCount, serviceRequestCount] = await Promise.all([
                db.payment.count({ where: { customerId: id } }),
                db.commission.count({ where: { customerId: id } }),
                db.serviceRequest.count({ where: { customerId: id } }),
            ])

            await db.$transaction(async (tx) => {
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "CUSTOMER_DELETED",
                    entity: "Customer", entityId: id,
                    before: {
                        name: customer.name ?? customer.user?.name,
                        email: customer.email ?? customer.user?.email,
                        phone: customer.phone ?? customer.user?.phone,
                        paymentsDeleted: paymentCount,
                        commissionsDeleted: commissionCount,
                        serviceRequestsDeleted: serviceRequestCount,
                    },
                })

                // Direct FKs to Customer (Payment.customerId, Commission.customerId)
                // aren't cascading — delete them explicitly first. Their own
                // dependents (PaymentDispute, ServiceRequestDocument, etc.) cascade
                // automatically. Deleting the ServiceRequest rows afterward (and
                // finally the Customer) cleans up anything left.
                await tx.commission.deleteMany({ where: { customerId: id } })
                await tx.payment.deleteMany({ where: { customerId: id } })
                await tx.serviceRequest.deleteMany({ where: { customerId: id } })
                await tx.customer.delete({ where: { id } })
                if (customer.userId) {
                    await tx.user.delete({ where: { id: customer.userId } }).catch(() => null)
                }
            })

            // Clean up Supabase Auth user and revoke active sessions
            if (customer.userId) {
                try {
                    const supabase = getSupabaseAdmin()
                    await supabase.auth.admin.deleteUser(customer.userId)
                } catch (authErr) {
                    console.warn(`[CustomerService] Supabase auth cleanup warning for ${customer.userId}:`, authErr)
                }
            }

            return ok(c, { message: "Customer and all associated records deleted", paymentsDeleted: paymentCount, commissionsDeleted: commissionCount, serviceRequestsDeleted: serviceRequestCount })
        } catch (e: any) {
            if (isAuthError(e)) return e.response
            // P2025: "Record to delete does not exist" — a second, overlapping
            // delete request for the same customer (e.g. a double-fired click)
            // loses this race after the first one already committed. The
            // customer is gone either way, which is the only outcome that
            // matters to the caller — treat it as success, not a 500.
            if (e?.code === "P2025") {
                return ok(c, { message: "Customer and all associated records deleted" })
            }
            console.error("deleteCustomer failed:", e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 26. GET /customers/:id/service-requests — Admin or Agent
    @Route("get", "/customers/:id/service-requests")
    async getCustomerServiceRequests(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const customer = await db.customer.findUnique({ where: { id } })
            if (!customer) return fail(c, "Customer not found", 404)
            if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                assertOwnership(c, !!kiosk && customer.referredByKioskId === kiosk.id)
            }
            const { skip, limit, page } = parsePagination(c)
            const [requests, total] = await Promise.all([
                db.serviceRequest.findMany({ where: { customerId: id }, skip, take: limit, orderBy: { createdAt: "desc" }, include: { service: { select: { id: true, name: true } } } }),
                db.serviceRequest.count({ where: { customerId: id } })
            ])
            return ok(c, paginatedResponse(requests, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }
}
