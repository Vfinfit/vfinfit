import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const CreateServiceSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
})

const UpdateServiceSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
})

@Service()
export class ServiceManagementService {

    // 27. POST /services — Admin
    @Route("post", "/services")
    async createService(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const parsed = CreateServiceSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, description, isActive } = parsed.data
            const service = await db.service.create({ data: { name, description, isActive: isActive ?? true } })
            return ok(c, service, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 28. GET /services — Any (active only for non-admin)
    @Route("get", "/services")
    async listServices(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const { skip, limit, page } = parsePagination(c)
            const where: any = user.role !== "ADMIN" ? { isActive: true } : {}
            const search = c.req.query("search")
            if (search) where.name = { contains: search, mode: "insensitive" }

            const [services, total] = await Promise.all([
                db.service.findMany({ where, skip, take: limit, orderBy: { name: "asc" }, include: { _count: { select: { requiredDocuments: true } } } }),
                db.service.count({ where })
            ])
            return ok(c, paginatedResponse(services, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 29. GET /services/:id — Any
    @Route("get", "/services/:id")
    async getServiceById(c: Ctx) {
        try {
            await requireAuth(c)
            const id = c.req.param("id")
            const service = await db.service.findUnique({
                where: { id },
                include: {
                    requiredDocuments: { include: { documentType: { include: { fields: { orderBy: { order: "asc" } } } } }, orderBy: { order: "asc" } },
                    pricing: { include: { applicableTaxes: { include: { tax: true } }, applicableOffers: { include: { offer: true } } } },
                    // Include inactive rules too — the admin Commissions tab shows them
                    // with an "Inactive" badge rather than hiding them outright.
                    commissionRules: true
                }
            })
            if (!service) return fail(c, "Service not found", 404)
            return ok(c, service)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 30. PUT /services/:id — Admin
    @Route("put", "/services/:id")
    async updateService(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.service.findUnique({ where: { id } })
            if (!existing) return fail(c, "Service not found", 404)
            const body = await c.req.json()
            const parsed = UpdateServiceSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, description, isActive } = parsed.data
            const updated = await db.service.update({
                where: { id },
                data: {
                    ...(name && { name }),
                    ...(description !== undefined && { description }),
                    ...(isActive !== undefined && { isActive }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 31. DELETE /services/:id — Admin
    @Route("delete", "/services/:id")
    async deleteService(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.service.findUnique({ where: { id } })
            if (!existing) return fail(c, "Service not found", 404)
            // Soft-delete by deactivating
            await db.service.update({ where: { id }, data: { isActive: false } })
            return ok(c, { message: "Service deactivated" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
