import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { audit } from "@/lib/utils/audit"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class CommissionService {

    // 98. GET /commissions — Admin or Agent (agent sees own)
    @Route("get", "/commissions")
    async listCommissions(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const { skip, limit, page } = parsePagination(c)
            const status = c.req.query("status") as any

            const where: any = {}
            if (user.role === "AGENT") where.agentId = user.id
            if (status) where.status = status

            const [commissions, total] = await Promise.all([
                db.commission.findMany({ 
                    where, skip, take: limit, orderBy: { createdAt: "desc" }, 
                    include: {
                        agent: { select: { id: true, name: true, email: true } },
                        customer: { include: { user: { select: { id: true, name: true, email: true } } } },
                        serviceRequest: {
                            include: {
                                service: { select: { id: true, name: true } }
                            }
                        },
                        commissionRule: { select: { primaryType: true, primaryValue: true, secondaryType: true, secondaryValue: true } }
                    }
                }),
                db.commission.count({ where })
            ])
            return ok(c, paginatedResponse(commissions, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 99. GET /commissions/:id — Admin or Agent (own)
    @Route("get", "/commissions/:id")
    async getCommissionById(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "AGENT")
            const id = c.req.param("id")
            const commission = await db.commission.findUnique({ where: { id }, include: { serviceRequest: true, commissionRule: true, customer: { include: { user: { select: { id: true, name: true, email: true } } } } } })
            if (!commission) return fail(c, "Commission not found", 404)
            if (user.role === "AGENT" && commission.agentId !== user.id) return fail(c, "Forbidden", 403)
            return ok(c, commission)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 100. PUT /commissions/:id/pay — Admin (manual override, e.g. for edge cases)
    @Route("put", "/commissions/:id/pay")
    async payCommission(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const commission = await db.commission.findUnique({ where: { id } })
            if (!commission) return fail(c, "Commission not found", 404)
            if (commission.status !== "APPROVED") return fail(c, "Only APPROVED commissions can be marked as paid", 400)
            const body = await c.req.json().catch(() => ({}))
            const { note } = body
            const updated = await db.$transaction(async (tx) => {
                const updatedCommission = await tx.commission.update({ where: { id }, data: { status: "PAID", paidAt: new Date(), ...(note && { note }) } })
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "COMMISSION_PAID",
                    entity: "Commission", entityId: id,
                    before: { status: commission.status },
                    after: { status: updatedCommission.status, paidAt: updatedCommission.paidAt },
                })
                return updatedCommission
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 101. PUT /commissions/:id/cancel — Admin
    @Route("put", "/commissions/:id/cancel")
    async cancelCommission(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const commission = await db.commission.findUnique({ where: { id } })
            if (!commission) return fail(c, "Commission not found", 404)
            if (commission.status === "PAID") return fail(c, "Paid commissions cannot be cancelled", 400)

            await db.$transaction(async (tx) => {
                await tx.commission.update({ where: { id }, data: { status: "CANCELLED" } })

                // If the commission was APPROVED, its amount was already credited to the wallet — deduct it back
                if (commission.status === "APPROVED") {
                    await tx.agentWallet.update({
                        where: { agentId: commission.agentId },
                        data: {
                            balance: { decrement: commission.amount },
                            totalEarned: { decrement: commission.amount }
                        }
                    })
                }

                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "COMMISSION_CANCELLED",
                    entity: "Commission", entityId: id,
                    before: { status: commission.status },
                    after: { status: "CANCELLED" },
                })
            })

            return ok(c, { cancelled: true })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 103. GET /commissions/monthly-summary — Admin: grouped by agent × month
    @Route("get", "/commissions/monthly-summary")
    async monthlySummary(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const month = c.req.query("month") // YYYY-MM, optional
            const agentId = c.req.query("agentId") // optional filter

            const where: any = { status: { not: "CANCELLED" } }
            if (agentId) where.agentId = agentId

            // If month filter is provided, compute start/end dates
            if (month) {
                const [y, m] = month.split("-").map(Number)
                const start = new Date(y, m - 1, 1)
                const end = new Date(y, m, 1)
                where.createdAt = { gte: start, lt: end }
            }

            const commissions = await db.commission.findMany({
                where,
                include: {
                    agent: { select: { id: true, name: true, email: true } },
                    serviceRequest: { include: { service: { select: { name: true } } } },
                    commissionRule: { select: { primaryType: true, primaryValue: true, secondaryType: true, secondaryValue: true } },
                },
                orderBy: { createdAt: "desc" },
            })

            // Group by agentId + YYYY-MM
            const grouped: Record<string, any> = {}
            for (const c of commissions) {
                const createdAt = new Date(c.createdAt)
                const monthKey = `${createdAt.getFullYear()}-${String(createdAt.getMonth() + 1).padStart(2, "0")}`
                const key = `${c.agentId}::${monthKey}`
                if (!grouped[key]) {
                    grouped[key] = {
                        agentId: c.agentId,
                        agent: c.agent,
                        month: monthKey,
                        totalAmount: 0,
                        pendingAmount: 0,
                        approvedAmount: 0,
                        paidAmount: 0,
                        count: 0,
                        pendingCount: 0,
                        approvedCount: 0,
                        paidCount: 0,
                        commissions: [],
                    }
                }
                const g = grouped[key]
                g.totalAmount += Number(c.amount)
                g.count++
                g.commissions.push(c)
                if (c.status === "PENDING") { g.pendingAmount += Number(c.amount); g.pendingCount++ }
                if (c.status === "APPROVED") { g.approvedAmount += Number(c.amount); g.approvedCount++ }
                if (c.status === "PAID") { g.paidAmount += Number(c.amount); g.paidCount++ }
            }

            const result = Object.values(grouped).sort((a: any, b: any) => b.month.localeCompare(a.month))
            return ok(c, result)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 104. POST /commissions/bulk-pay-monthly — Admin: pay all APPROVED for agent+month
    @Route("post", "/commissions/bulk-pay-monthly")
    async bulkPayMonthly(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const { agentId, month, note }: { agentId: string; month: string; note?: string } = body
            if (!agentId || !month) return fail(c, "agentId and month (YYYY-MM) are required", 400)

            const [y, m] = month.split("-").map(Number)
            const start = new Date(y, m - 1, 1)
            const end = new Date(y, m, 1)

            const result = await db.$transaction(async (tx) => {
                const updated = await tx.commission.updateMany({
                    where: {
                        agentId,
                        status: "APPROVED",
                        createdAt: { gte: start, lt: end },
                    },
                    data: {
                        status: "PAID",
                        paidAt: new Date(),
                        ...(note ? { note } : {}),
                    },
                })
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "COMMISSION_BULK_PAID",
                    entity: "Commission", entityId: `${agentId}::${month}`,
                    after: { agentId, month, note, updatedCount: updated.count },
                })
                return updated
            })

            return ok(c, { paid: result.count, agentId, month })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 102. POST /commissions/bulk-pay — Admin
    @Route("post", "/commissions/bulk-pay")
    async bulkPay(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const { ids }: { ids: string[] } = body
            if (!Array.isArray(ids) || ids.length === 0) return fail(c, "ids array is required", 400)
            const result = await db.$transaction(async (tx) => {
                const updateResult = await tx.commission.updateMany({
                    where: { id: { in: ids }, status: "APPROVED" },
                    data: { status: "PAID", paidAt: new Date() }
                })
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "COMMISSION_BULK_PAID",
                    entity: "Commission", entityId: ids.join(","),
                    after: { ids, updatedCount: updateResult.count },
                })
                return updateResult
            })
            return ok(c, { updated: result.count })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}

