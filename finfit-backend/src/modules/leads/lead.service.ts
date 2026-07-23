import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { matchLeadToCustomer } from "@/lib/utils/match-lead"
import type { Ctx } from "@/lib/framework/ctx"

/**
 * @deprecated The Lead module is deprecated and will be removed once existing
 * lead data has been confirmed safe to drop. Use POST /customers/register instead.
 */
@Service()
export class LeadService {

    /**
     * @deprecated Use POST /customers/register instead.
     * 15. POST /leads — Agent
     */
    @Route("post", "/leads")
    async createLead(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT")
            const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
            if (!kiosk) return fail(c, "No kiosk found for this agent", 404)
            const body = await c.req.json()
            const { name, email, phone, expiresAt } = body
            if (!email && !phone) return fail(c, "At least one of email or phone is required", 400)
            const lead = await db.lead.create({
                data: { kioskId: kiosk.id, name, email, phone, expiresAt: expiresAt ? new Date(expiresAt) : undefined }
            })
            return ok(c, lead, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 16. GET /leads — Admin sees all, Agent sees own kiosk's
    @Route("get", "/leads")
    async listLeads(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const { skip, limit, page } = parsePagination(c)
            const status = c.req.query("status") as any
            const search = c.req.query("search")

            let where: any = {}
            if (user.role === "AGENT") {
                const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
                if (!kiosk) return ok(c, paginatedResponse([], 0, { page, limit, skip }))
                where.kioskId = kiosk.id
            }
            if (status) where.status = status
            if (search) where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
            ]

            const [leads, total] = await Promise.all([
                db.lead.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: { kiosk: { select: { id: true, city: true } } } }),
                db.lead.count({ where })
            ])
            return ok(c, paginatedResponse(leads, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 17. GET /leads/:id — Admin or Agent (own kiosk)
    @Route("get", "/leads/:id")
    async getLeadById(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const lead = await db.lead.findUnique({ where: { id }, include: { kiosk: true } })
            if (!lead) return fail(c, "Lead not found", 404)
            if (user.role === "AGENT") {
                const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
                if (!kiosk || lead.kioskId !== kiosk.id) return fail(c, "Forbidden", 403)
            }
            return ok(c, lead)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 18. PUT /leads/:id — Admin or Agent (own kiosk)
    @Route("put", "/leads/:id")
    async updateLead(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const lead = await db.lead.findUnique({ where: { id } })
            if (!lead) return fail(c, "Lead not found", 404)
            if (user.role === "AGENT") {
                const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
                if (!kiosk || lead.kioskId !== kiosk.id) return fail(c, "Forbidden", 403)
            }
            const body = await c.req.json()
            const { name, email, phone, status, expiresAt } = body
            const updated = await db.lead.update({
                where: { id },
                data: {
                    ...(name !== undefined && { name }),
                    ...(email !== undefined && { email }),
                    ...(phone !== undefined && { phone }),
                    ...(status && { status }),
                    ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 19. DELETE /leads/:id — Admin or Agent (own kiosk)
    @Route("delete", "/leads/:id")
    async deleteLead(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const lead = await db.lead.findUnique({ where: { id } })
            if (!lead) return fail(c, "Lead not found", 404)
            if (user.role === "AGENT") {
                const kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
                if (!kiosk || lead.kioskId !== kiosk.id) return fail(c, "Forbidden", 403)
            }
            await db.lead.delete({ where: { id } })
            return ok(c, { message: "Lead deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 20. POST /leads/match — Internal (called after signup)
    @Route("post", "/leads/match")
    async matchLead(c: Ctx) {
        try {
            await requireAuth(c)
            const { email, phone, userId } = await c.req.json()
            if (!userId) return fail(c, "userId is required", 400)
            if (!email && !phone) return fail(c, "email or phone required", 400)

            const result = await matchLeadToCustomer(userId, email, phone)
            return ok(c, result)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
