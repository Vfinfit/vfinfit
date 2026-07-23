import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const createOfferSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    code: z.string().optional(),
    discountType: z.enum(["PERCENTAGE", "FLAT"]),
    discountValue: z.coerce.number().positive(),
    minOrderAmount: z.coerce.number().positive().optional(),
    maxDiscount: z.coerce.number().positive().optional(),
    maxUses: z.coerce.number().int().positive().optional(),
    validFrom: z.coerce.date(),
    validTo: z.coerce.date(),
    isActive: z.boolean().optional(),
}).refine(data => data.validTo > data.validFrom, { message: "validTo must be strictly after validFrom", path: ["validTo"] })
    .refine(data => data.discountType !== "PERCENTAGE" || data.discountValue <= 100, { message: "discountValue must be <= 100 for PERCENTAGE discounts", path: ["discountValue"] })

const updateOfferSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    code: z.string().optional(),
    discountType: z.enum(["PERCENTAGE", "FLAT"]).optional(),
    discountValue: z.coerce.number().positive().optional(),
    minOrderAmount: z.coerce.number().positive().optional(),
    maxDiscount: z.coerce.number().positive().optional(),
    maxUses: z.coerce.number().int().positive().optional(),
    validFrom: z.coerce.date().optional(),
    validTo: z.coerce.date().optional(),
    isActive: z.boolean().optional(),
}).refine(data => !(data.validFrom && data.validTo) || data.validTo > data.validFrom, { message: "validTo must be strictly after validFrom", path: ["validTo"] })
    .refine(data => data.discountType !== "PERCENTAGE" || data.discountValue === undefined || data.discountValue <= 100, { message: "discountValue must be <= 100 for PERCENTAGE discounts", path: ["discountValue"] })

@Service()
export class OfferService {

    // 60. POST /offers — Admin
    @Route("post", "/offers")
    async createOffer(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const parsed = createOfferSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, description, code, discountType, discountValue, minOrderAmount, maxDiscount, maxUses, validFrom, validTo, isActive } = parsed.data
            const offer = await db.offer.create({
                data: { name, description, code, discountType, discountValue, minOrderAmount, maxDiscount, maxUses, validFrom, validTo, isActive: isActive ?? true }
            })
            return ok(c, offer, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            if ((e as any)?.code === "P2002") return fail(c, "Promo code already exists", 409)
            return fail(c, "Internal server error", 500)
        }
    }

    // 61. GET /offers — Admin
    @Route("get", "/offers")
    async listOffers(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const offers = await db.offer.findMany({ orderBy: { createdAt: "desc" } })
            return ok(c, offers)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 62. GET /offers/:id — Admin
    @Route("get", "/offers/:id")
    async getOfferById(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const offer = await db.offer.findUnique({ where: { id } })
            if (!offer) return fail(c, "Offer not found", 404)
            return ok(c, offer)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 63. PUT /offers/:id — Admin
    @Route("put", "/offers/:id")
    async updateOffer(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.offer.findUnique({ where: { id } })
            if (!existing) return fail(c, "Offer not found", 404)
            const body = await c.req.json()
            const parsed = updateOfferSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, description, code, discountType, discountValue, minOrderAmount, maxDiscount, maxUses, validFrom, validTo, isActive } = parsed.data
            const updated = await db.offer.update({
                where: { id },
                data: {
                    ...(name && { name }), ...(description !== undefined && { description }),
                    ...(code !== undefined && { code }), ...(discountType && { discountType }),
                    ...(discountValue !== undefined && { discountValue }), ...(minOrderAmount !== undefined && { minOrderAmount }),
                    ...(maxDiscount !== undefined && { maxDiscount }), ...(maxUses !== undefined && { maxUses }),
                    ...(validFrom && { validFrom }), ...(validTo && { validTo }),
                    ...(isActive !== undefined && { isActive }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 64. DELETE /offers/:id — Admin
    @Route("delete", "/offers/:id")
    async deleteOffer(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.offer.findUnique({ where: { id } })
            if (!existing) return fail(c, "Offer not found", 404)
            await db.offer.delete({ where: { id } })
            return ok(c, { message: "Offer deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
