import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { assertOwnership, resolveAgentKiosk } from "@/lib/utils/ownership"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class KioskService {

    // 7. POST /kiosks — Admin
    @Route("post", "/kiosks")
    async createKiosk(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const { agentId, longitude, latitude, city, address } = body
            if (!agentId || !longitude || !latitude) return fail(c, "agentId, longitude, latitude are required", 400)

            // Ensure agent exists and has AGENT role
            const agent = await db.user.findUnique({ where: { id: agentId } })
            if (!agent) return fail(c, "Agent user not found", 404)
            if (agent.role !== "AGENT") return fail(c, "User must have AGENT role", 400)

            const kiosk = await db.kiosk.create({
                data: { agentId, longitude, latitude, city, address },
                include: { agent: { select: { id: true, name: true, email: true } } }
            })
            return ok(c, kiosk, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 8. GET /kiosks — Admin
    @Route("get", "/kiosks")
    async listKiosks(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const { skip, limit, page } = parsePagination(c)
            const city = c.req.query("city")
            const search = c.req.query("search")

            const where: any = {}
            if (city) where.city = { contains: city, mode: "insensitive" }
            if (search) where.OR = [
                { city: { contains: search, mode: "insensitive" } },
                { address: { contains: search, mode: "insensitive" } },
                { agent: { name: { contains: search, mode: "insensitive" } } },
            ]

            const [kiosks, total] = await Promise.all([
                db.kiosk.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: { agent: { select: { id: true, name: true, email: true } } } }),
                db.kiosk.count({ where })
            ])
            return ok(c, paginatedResponse(kiosks, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 9b. POST /kiosks/me — Agent self-service kiosk creation
    @Route("post", "/kiosks/me")
    async createMyKiosk(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT")
            const body = await c.req.json()
            const { longitude, latitude, city, address } = body
            if (!longitude || !latitude) return fail(c, "longitude and latitude are required", 400)

            // Prevent duplicate kiosk
            const existing = await db.kiosk.findUnique({ where: { agentId: user.id } })
            if (existing) return fail(c, "You already have a kiosk registered", 409)

            const kiosk = await db.kiosk.create({
                data: { agentId: user.id, longitude, latitude, city: city ?? null, address: address ?? null },
                include: { agent: { select: { id: true, name: true, email: true } } }
            })
            return ok(c, kiosk, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 9. GET /kiosks/me — Agent
    @Route("get", "/kiosks/me")
    async getMyKiosk(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT")
            const kiosk = await db.kiosk.findUnique({
                where: { agentId: user.id },
                include: { agent: { select: { id: true, name: true, email: true } } }
            })
            if (!kiosk) return fail(c, "No kiosk found for this agent", 404)
            return ok(c, kiosk)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }


    // 10. GET /kiosks/:id — Admin
    @Route("get", "/kiosks/:id")
    async getKioskById(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const kiosk = await db.kiosk.findUnique({ where: { id }, include: { agent: { select: { id: true, name: true, email: true } } } })
            if (!kiosk) return fail(c, "Kiosk not found", 404)
            return ok(c, kiosk)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 11. PUT /kiosks/:id — Admin or Agent (own)
    @Route("put", "/kiosks/:id")
    async updateKiosk(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const kiosk = await db.kiosk.findUnique({ where: { id } })
            if (!kiosk) return fail(c, "Kiosk not found", 404)
            if (user.role === "AGENT") {
                const ownKiosk = await resolveAgentKiosk(user)
                assertOwnership(c, ownKiosk?.id === id)
            }
            const body = await c.req.json()
            const { longitude, latitude, city, address, lastLoginLat, lastLoginLng, lastLoginAt } = body
            const updated = await db.kiosk.update({
                where: { id },
                data: {
                    ...(longitude && { longitude }),
                    ...(latitude && { latitude }),
                    ...(city !== undefined && { city }),
                    ...(address !== undefined && { address }),
                    ...(lastLoginLat !== undefined && { lastLoginLat }),
                    ...(lastLoginLng !== undefined && { lastLoginLng }),
                    ...(lastLoginAt !== undefined && { lastLoginAt }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 12. DELETE /kiosks/:id — Admin
    @Route("delete", "/kiosks/:id")
    async deleteKiosk(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const kiosk = await db.kiosk.findUnique({ where: { id } })
            if (!kiosk) return fail(c, "Kiosk not found", 404)
            await db.kiosk.delete({ where: { id } })
            return ok(c, { message: "Kiosk deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 13. GET /kiosks/:id/customers — Admin or Agent (own)
    @Route("get", "/kiosks/:id/customers")
    async getKioskCustomers(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const kiosk = await db.kiosk.findUnique({ where: { id } })
            if (!kiosk) return fail(c, "Kiosk not found", 404)
            if (user.role === "AGENT") {
                const ownKiosk = await resolveAgentKiosk(user)
                assertOwnership(c, ownKiosk?.id === id)
            }
            const { skip, limit, page } = parsePagination(c)
            const [customers, total] = await Promise.all([
                db.customer.findMany({ where: { referredByKioskId: id }, skip, take: limit, include: { user: { select: { id: true, name: true, email: true, phone: true } } } }),
                db.customer.count({ where: { referredByKioskId: id } })
            ])
            return ok(c, paginatedResponse(customers, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 14. GET /kiosks/:id/stats — Admin or Agent (own)
    @Route("get", "/kiosks/:id/stats")
    async getKioskStats(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const kiosk = await db.kiosk.findUnique({ where: { id } })
            if (!kiosk) return fail(c, "Kiosk not found", 404)
            if (user.role === "AGENT") {
                const ownKiosk = await resolveAgentKiosk(user)
                assertOwnership(c, ownKiosk?.id === id)
            }

            const [totalLeads, claimedLeads, totalCustomers, totalRequests, pendingCommissions, paidCommissions] = await Promise.all([
                db.lead.count({ where: { kioskId: id } }),
                db.lead.count({ where: { kioskId: id, status: "CLAIMED" } }),
                db.customer.count({ where: { referredByKioskId: id } }),
                db.serviceRequest.count({ where: { submittedByKioskId: id } }),
                db.commission.aggregate({ where: { agent: { kiosk: { id } }, status: { in: ["PENDING", "APPROVED"] } }, _sum: { amount: true } }),
                db.commission.aggregate({ where: { agent: { kiosk: { id } }, status: "PAID" }, _sum: { amount: true } }),
            ])

            return ok(c, {
                totalLeads,
                claimedLeads,
                pendingLeads: totalLeads - claimedLeads,
                totalCustomers,
                totalServiceRequests: totalRequests,
                pendingEarnings: pendingCommissions._sum.amount ?? 0,
                totalEarnings: paidCommissions._sum.amount ?? 0,
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
