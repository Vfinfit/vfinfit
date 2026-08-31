import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class CommissionRuleService {

    // 69. POST /commission-rules — Admin
    @Route("post", "/commission-rules")
    async createRule(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const { serviceId, primaryType, primaryValue, secondaryType, secondaryValue, minPaymentAmount, maxPaymentAmount, isActive } = body
            if (!serviceId || !primaryType || primaryValue === undefined) return fail(c, "serviceId, primaryType, primaryValue are required", 400)
            const service = await db.service.findUnique({ where: { id: serviceId } })
            if (!service) return fail(c, "Service not found", 404)
            const rule = await db.commissionRule.create({
                data: {
                    serviceId, primaryType, primaryValue,
                    ...(secondaryType && { secondaryType }),
                    ...(secondaryValue !== undefined && { secondaryValue }),
                    minPaymentAmount, maxPaymentAmount, isActive: isActive ?? true,
                },
                include: { service: { select: { id: true, name: true } } }
            })
            return ok(c, rule, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 70. GET /commission-rules — Admin
    @Route("get", "/commission-rules")
    async listRules(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const serviceId = c.req.query("serviceId")
            const where: any = {}
            if (serviceId) where.serviceId = serviceId
            const rules = await db.commissionRule.findMany({
                where, orderBy: { createdAt: "desc" },
                include: { service: { select: { id: true, name: true } } }
            })
            return ok(c, rules)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 71. GET /commission-rules/:id — Admin
    @Route("get", "/commission-rules/:id")
    async getRuleById(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const rule = await db.commissionRule.findUnique({ where: { id }, include: { service: { select: { id: true, name: true } } } })
            if (!rule) return fail(c, "Commission rule not found", 404)
            return ok(c, rule)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 72. PUT /commission-rules/:id — Admin
    @Route("put", "/commission-rules/:id")
    async updateRule(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.commissionRule.findUnique({ where: { id } })
            if (!existing) return fail(c, "Commission rule not found", 404)
            const body = await c.req.json()
            const { primaryType, primaryValue, secondaryType, secondaryValue, minPaymentAmount, maxPaymentAmount, isActive } = body
            const updated = await db.commissionRule.update({
                where: { id },
                data: {
                    ...(primaryType && { primaryType }), ...(primaryValue !== undefined && { primaryValue }),
                    // secondaryType/secondaryValue are nullable — allow explicitly clearing them by
                    // sending null, not just skipping when undefined.
                    ...(secondaryType !== undefined && { secondaryType }),
                    ...(secondaryValue !== undefined && { secondaryValue }),
                    ...(minPaymentAmount !== undefined && { minPaymentAmount }),
                    ...(maxPaymentAmount !== undefined && { maxPaymentAmount }),
                    ...(isActive !== undefined && { isActive }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 73. DELETE /commission-rules/:id — Admin
    @Route("delete", "/commission-rules/:id")
    async deleteRule(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.commissionRule.findUnique({ where: { id } })
            if (!existing) return fail(c, "Commission rule not found", 404)
            await db.commissionRule.delete({ where: { id } })
            return ok(c, { message: "Commission rule deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
