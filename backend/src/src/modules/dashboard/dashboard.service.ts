import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class DashboardService {

    // 105. GET /dashboard/admin — Admin overview
    @Route("get", "/dashboard/admin")
    async adminDashboard(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const [totalUsers, totalCustomers, totalAgents, totalKiosks, totalRequests, completedRequests, pendingRequests, rejectedRequests, revenueAgg, pendingCommissions] = await Promise.all([
                db.user.count(),
                db.customer.count(),
                db.user.count({ where: { role: "AGENT" } }),
                db.kiosk.count(),
                db.serviceRequest.count(),
                db.serviceRequest.count({ where: { status: "COMPLETED" } }),
                db.serviceRequest.count({ where: { status: "PENDING" } }),
                db.serviceRequest.count({ where: { status: "REJECTED" } }),
                db.payment.aggregate({ where: { status: "COMPLETED" }, _sum: { totalAmount: true } }),
                db.commission.aggregate({ where: { status: "PENDING" }, _sum: { amount: true } }),
            ])
            return ok(c, {
                totalUsers, totalCustomers, totalAgents, totalKiosks,
                serviceRequests: { total: totalRequests, completed: completedRequests, pending: pendingRequests, rejected: rejectedRequests },
                totalRevenue: revenueAgg._sum.totalAmount ?? 0,
                pendingCommissionPayout: pendingCommissions._sum.amount ?? 0,
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 106. GET /dashboard/agent — Agent overview
    @Route("get", "/dashboard/agent")
    async agentDashboard(c: Ctx) {
        try {
            const user = await requireRole(c, "AGENT", "ADMIN")
            let kiosk = await db.kiosk.findUnique({ where: { agentId: user.id } })
            if (!kiosk && user.role === "AGENT") {
                kiosk = await db.kiosk.create({
                    data: {
                        agentId: user.id,
                        city: "Agent Center",
                        address: "Registered Agent Location",
                        latitude: "0.000",
                        longitude: "0.000",
                    }
                }).catch(() => null)
            }

            if (!kiosk) {
                return ok(c, {
                    kioskId: null,
                    totalClients: 0,
                    linkedClients: 0,
                    pendingClients: 0,
                    totalServiceRequests: 0,
                    pendingEarnings: 0,
                    totalEarnings: 0,
                })
            }

            const [totalClients, linkedClients, totalRequests, pendingCommissions, paidCommissions] = await Promise.all([
                db.customer.count({ where: { referredByKioskId: kiosk.id } }),
                db.customer.count({ where: { referredByKioskId: kiosk.id, NOT: { userId: null } } }),
                db.serviceRequest.count({ where: { submittedByKioskId: kiosk.id } }),
                db.commission.aggregate({ where: { agentId: user.id, status: { in: ["PENDING", "APPROVED"] } }, _sum: { amount: true } }),
                db.commission.aggregate({ where: { agentId: user.id, status: "PAID" }, _sum: { amount: true } }),
            ])
            return ok(c, {
                kioskId: kiosk.id,
                totalClients,
                linkedClients,
                pendingClients: totalClients - linkedClients,
                totalServiceRequests: totalRequests,
                pendingEarnings: pendingCommissions._sum?.amount ?? 0,
                totalEarnings: paidCommissions._sum?.amount ?? 0,
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("agentDashboard error:", e)
            return ok(c, {
                kioskId: null,
                totalClients: 0,
                linkedClients: 0,
                pendingClients: 0,
                totalServiceRequests: 0,
                pendingEarnings: 0,
                totalEarnings: 0,
            })
        }
    }

    // 107. GET /dashboard/customer — Customer overview
    @Route("get", "/dashboard/customer")
    async customerDashboard(c: Ctx) {
        try {
            const user = await requireRole(c, "CUSTOMER", "ADMIN", "AGENT")
            const customer = await db.customer.findUnique({ where: { userId: user.id } })
            if (!customer) {
                return ok(c, {
                    customerId: null,
                    serviceRequests: { total: 0, pending: 0, completed: 0, rejected: 0 },
                    payments: { total: 0, totalAmount: 0 }
                })
            }

            const [totalRequests, pendingRequests, completedRequests, rejectedRequests, totalPayments, paidAmount] = await Promise.all([
                db.serviceRequest.count({ where: { customerId: customer.id } }),
                db.serviceRequest.count({ where: { customerId: customer.id, status: "PENDING" } }),
                db.serviceRequest.count({ where: { customerId: customer.id, status: "COMPLETED" } }),
                db.serviceRequest.count({ where: { customerId: customer.id, status: "REJECTED" } }),
                db.payment.count({ where: { customerId: customer.id } }),
                db.payment.aggregate({ where: { customerId: customer.id, status: "COMPLETED" }, _sum: { totalAmount: true } }),
            ])
            return ok(c, {
                customerId: customer.id,
                serviceRequests: { total: totalRequests, pending: pendingRequests, completed: completedRequests, rejected: rejectedRequests },
                payments: { total: totalPayments, totalAmount: paidAmount._sum.totalAmount ?? 0 }
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 108. GET /analytics/revenue — Admin
    @Route("get", "/analytics/revenue")
    async revenueAnalytics(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const serviceId = c.req.query("serviceId")
            const kioskId = c.req.query("kioskId")
            const from = c.req.query("from")
            const to = c.req.query("to")

            const where: any = { status: "COMPLETED" }
            if (from || to) where.paidAt = { ...(from && { gte: new Date(from) }), ...(to && { lte: new Date(to) }) }
            if (serviceId) where.serviceRequest = { serviceId }
            if (kioskId) where.serviceRequest = { ...where.serviceRequest, submittedByKioskId: kioskId }

            const [totalRevenue, payments] = await Promise.all([
                db.payment.aggregate({ where, _sum: { totalAmount: true, taxAmount: true, discountAmount: true } }),
                db.payment.findMany({
                    where,
                    select: { totalAmount: true, serviceRequest: { select: { serviceId: true, service: { select: { name: true } } } } },
                }),
            ])

            // group in JS: Payment has no serviceId of its own, only via serviceRequest
            const byService = new Map<string, { serviceName: string; amount: number; count: number }>()
            for (const p of payments) {
                const id = p.serviceRequest.serviceId
                const entry = byService.get(id) ?? { serviceName: p.serviceRequest.service.name, amount: 0, count: 0 }
                entry.amount += Number(p.totalAmount)
                entry.count += 1
                byService.set(id, entry)
            }

            return ok(c, {
                total: totalRevenue._sum.totalAmount ?? 0,
                totalTax: totalRevenue._sum.taxAmount ?? 0,
                totalDiscount: totalRevenue._sum.discountAmount ?? 0,
                transactionCount: payments.length,
                breakdown: Array.from(byService.entries()).map(([serviceId, v]) => ({ serviceId, ...v })),
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 109. GET /analytics/services — Admin (service request funnel)
    @Route("get", "/analytics/services")
    async serviceAnalytics(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const [total, pending, inReview, processing, completed, rejected, cancelled] = await Promise.all([
                db.serviceRequest.count(),
                db.serviceRequest.count({ where: { status: "PENDING" } }),
                db.serviceRequest.count({ where: { status: "IN_REVIEW" } }),
                db.serviceRequest.count({ where: { status: "PROCESSING" } }),
                db.serviceRequest.count({ where: { status: "COMPLETED" } }),
                db.serviceRequest.count({ where: { status: "REJECTED" } }),
                db.serviceRequest.count({ where: { status: "CANCELLED" } }),
            ])
            // fractions (0-1), not pre-formatted strings — frontend multiplies by 100 itself
            const completionRate = total > 0 ? completed / total : 0
            const rejectionRate = total > 0 ? rejected / total : 0

            return ok(c, {
                total,
                funnel: [
                    { status: "PENDING", count: pending },
                    { status: "IN_REVIEW", count: inReview },
                    { status: "PROCESSING", count: processing },
                    { status: "COMPLETED", count: completed },
                    { status: "REJECTED", count: rejected },
                    { status: "CANCELLED", count: cancelled },
                ],
                completionRate,
                rejectionRate,
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 110. GET /analytics/agents — Admin (agent leaderboard)
    @Route("get", "/analytics/agents")
    async agentAnalytics(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const agents = await db.user.findMany({
                where: { role: "AGENT" },
                include: {
                    kiosk: {
                        include: {
                            _count: { select: { leads: true, referredCustomers: true, submittedRequests: true } }
                        }
                    },
                    commissions: { select: { amount: true, status: true } }
                },
                take: 50
            })

            const leaderboard = agents.map(agent => {
                const totalEarned = agent.commissions.filter(c => c.status === "PAID").reduce((sum, c) => sum + Number(c.amount), 0)
                const pendingEarnings = agent.commissions.filter(c => c.status !== "PAID" && c.status !== "CANCELLED").reduce((sum, c) => sum + Number(c.amount), 0)
                return {
                    agentId: agent.id,
                    agentName: agent.name,
                    email: agent.email,
                    kioskId: agent.kiosk?.id,
                    leads: agent.kiosk?._count.leads ?? 0,
                    customers: agent.kiosk?._count.referredCustomers ?? 0,
                    requestCount: agent.kiosk?._count.submittedRequests ?? 0,
                    totalEarned,
                    pendingEarnings,
                }
            }).sort((a, b) => b.totalEarned - a.totalEarned)

            return ok(c, leaderboard)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
