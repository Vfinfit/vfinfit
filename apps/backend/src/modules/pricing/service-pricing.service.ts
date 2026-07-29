import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const basePriceSchema = z.coerce.number().positive().refine(n => Number.isInteger(n * 100), "max 2 decimal places")

const optionalDate = z.preprocess(v => (v === "" || v === null) ? undefined : v, z.coerce.date().optional())
const nullableDate = z.preprocess(v => v === "" ? undefined : v, z.coerce.date().optional().nullable())

const createPricingSchema = z.object({
    basePrice: basePriceSchema,
    currency: z.string().length(3).optional(),
    label: z.string().optional(),
    isActive: z.boolean().optional(),
    validFrom: optionalDate,
    validTo: optionalDate,
}).refine(data => !(data.validFrom && data.validTo) || data.validTo > data.validFrom, { message: "validTo must be after validFrom", path: ["validTo"] })

const updatePricingSchema = z.object({
    basePrice: basePriceSchema.optional(),
    currency: z.string().length(3).optional(),
    label: z.string().optional(),
    isActive: z.boolean().optional(),
    validFrom: nullableDate,
    validTo: nullableDate,
}).refine(data => !(data.validFrom && data.validTo) || data.validTo > data.validFrom, { message: "validTo must be after validFrom", path: ["validTo"] })

@Service()
export class ServicePricingService {

    // 47. POST /services/:id/pricing — Admin
    @Route("post", "/services/:id/pricing")
    async createPricing(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const serviceId = c.req.param("id")
            const service = await db.service.findUnique({ where: { id: serviceId } })
            if (!service) return fail(c, "Service not found", 404)
            const body = await c.req.json()
            const parsed = createPricingSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { basePrice, currency, label, isActive, validFrom, validTo } = parsed.data
            const pricing = await db.servicePricing.create({
                data: {
                    serviceId, basePrice, currency: currency ?? "INR",
                    label, isActive: isActive ?? true,
                    validFrom: validFrom ?? undefined,
                    validTo: validTo ?? undefined,
                }
            })
            return ok(c, pricing, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 48. GET /services/:id/pricing — Any
    @Route("get", "/services/:id/pricing")
    async listPricing(c: Ctx) {
        try {
            await requireAuth(c)
            const serviceId = c.req.param("id")
            const pricing = await db.servicePricing.findMany({
                where: { serviceId },
                include: {
                    applicableTaxes: { include: { tax: true } },
                    applicableOffers: { include: { offer: true } }
                }
            })
            return ok(c, pricing)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 49. GET /service-pricing/:id — Any
    @Route("get", "/service-pricing/:id")
    async getPricingById(c: Ctx) {
        try {
            await requireAuth(c)
            const id = c.req.param("id")
            const pricing = await db.servicePricing.findUnique({
                where: { id },
                include: {
                    applicableTaxes: { include: { tax: true } },
                    applicableOffers: { include: { offer: true } }
                }
            })
            if (!pricing) return fail(c, "Pricing tier not found", 404)
            return ok(c, pricing)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 50. PUT /service-pricing/:id — Admin
    @Route("put", "/service-pricing/:id")
    async updatePricing(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.servicePricing.findUnique({ where: { id } })
            if (!existing) return fail(c, "Pricing tier not found", 404)
            const body = await c.req.json()
            const parsed = updatePricingSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { basePrice, currency, label, isActive, validFrom, validTo } = parsed.data
            const updated = await db.servicePricing.update({
                where: { id },
                data: {
                    ...(basePrice !== undefined && { basePrice }),
                    ...(currency && { currency }),
                    ...(label !== undefined && { label }),
                    ...(isActive !== undefined && { isActive }),
                    ...(validFrom !== undefined && { validFrom: validFrom ?? null }),
                    ...(validTo !== undefined && { validTo: validTo ?? null }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 51. DELETE /service-pricing/:id — Admin
    @Route("delete", "/service-pricing/:id")
    async deletePricing(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.servicePricing.findUnique({ where: { id } })
            if (!existing) return fail(c, "Pricing tier not found", 404)
            await db.servicePricing.delete({ where: { id } })
            return ok(c, { message: "Pricing tier deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
