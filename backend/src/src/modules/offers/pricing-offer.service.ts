import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const attachOfferSchema = z.object({
    offerId: z.string().min(1),
})

@Service()
export class PricingOfferService {

    // 65. POST /service-pricing/:id/offers — Admin
    @Route("post", "/service-pricing/:id/offers")
    async attachOffer(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const servicePricingId = c.req.param("id")
            const body = await c.req.json()
            const parsed = attachOfferSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { offerId } = parsed.data

            const [pricing, offer] = await Promise.all([
                db.servicePricing.findUnique({ where: { id: servicePricingId } }),
                db.offer.findUnique({ where: { id: offerId } })
            ])
            if (!pricing) return fail(c, "Pricing tier not found", 404)
            if (!offer) return fail(c, "Offer not found", 404)

            const link = await db.servicePricingOffer.create({
                data: { servicePricingId, offerId },
                include: { offer: true }
            })
            return ok(c, link, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            if ((e as any)?.code === "P2002") return fail(c, "Offer already attached to this pricing tier", 409)
            return fail(c, "Internal server error", 500)
        }
    }

    // 66. GET /service-pricing/:id/offers — Any
    @Route("get", "/service-pricing/:id/offers")
    async listOffers(c: Ctx) {
        try {
            await requireAuth(c)
            const servicePricingId = c.req.param("id")
            const offers = await db.servicePricingOffer.findMany({
                where: { servicePricingId },
                include: { offer: true }
            })
            return ok(c, offers)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 67. DELETE /service-pricing/:pricingId/offers/:offerId — Admin
    @Route("delete", "/service-pricing/:pricingId/offers/:offerId")
    async detachOffer(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const servicePricingId = c.req.param("pricingId")
            const offerId = c.req.param("offerId")
            const link = await db.servicePricingOffer.findUnique({ where: { servicePricingId_offerId: { servicePricingId, offerId } } })
            if (!link) return fail(c, "Offer link not found", 404)
            await db.servicePricingOffer.delete({ where: { servicePricingId_offerId: { servicePricingId, offerId } } })
            return ok(c, { message: "Offer detached from pricing tier" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
