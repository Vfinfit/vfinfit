import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const createTaxSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    rate: z.coerce.number().min(0).max(100),
    isCompound: z.boolean().optional(),
    isActive: z.boolean().optional(),
})

const updateTaxSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    rate: z.coerce.number().min(0).max(100).optional(),
    isCompound: z.boolean().optional(),
    isActive: z.boolean().optional(),
})

@Service()
export class TaxService {

    // 52. POST /taxes — Admin
    @Route("post", "/taxes")
    async createTax(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const parsed = createTaxSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, description, rate, isCompound, isActive } = parsed.data
            const tax = await db.tax.create({ data: { name, description, rate, isCompound: isCompound ?? false, isActive: isActive ?? true } })
            return ok(c, tax, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 53. GET /taxes — Admin
    @Route("get", "/taxes")
    async listTaxes(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const taxes = await db.tax.findMany({ orderBy: { name: "asc" } })
            return ok(c, taxes)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 54. GET /taxes/:id — Admin
    @Route("get", "/taxes/:id")
    async getTaxById(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const tax = await db.tax.findUnique({ where: { id } })
            if (!tax) return fail(c, "Tax not found", 404)
            return ok(c, tax)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 55. PUT /taxes/:id — Admin
    @Route("put", "/taxes/:id")
    async updateTax(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.tax.findUnique({ where: { id } })
            if (!existing) return fail(c, "Tax not found", 404)
            const body = await c.req.json()
            const parsed = updateTaxSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, description, rate, isCompound, isActive } = parsed.data
            const updated = await db.tax.update({
                where: { id },
                data: {
                    ...(name && { name }), ...(description !== undefined && { description }),
                    ...(rate !== undefined && { rate }), ...(isCompound !== undefined && { isCompound }),
                    ...(isActive !== undefined && { isActive }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 56. DELETE /taxes/:id — Admin
    @Route("delete", "/taxes/:id")
    async deleteTax(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.tax.findUnique({ where: { id } })
            if (!existing) return fail(c, "Tax not found", 404)
            await db.tax.delete({ where: { id } })
            return ok(c, { message: "Tax deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
