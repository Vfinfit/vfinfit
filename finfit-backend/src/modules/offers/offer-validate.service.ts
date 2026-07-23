import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class OfferValidateService {

    // 68. POST /offers/validate — Customer or Agent
    @Route("post", "/offers/validate")
    async validateOffer(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT")
            const body = await c.req.json()
            const { code, amount } = body
            if (!code) return fail(c, "code is required", 400)

            const now = new Date()
            const offer = await db.offer.findUnique({ where: { code } })

            if (!offer) return fail(c, "Promo code not found", 404)
            if (!offer.isActive) return fail(c, "This promo code is no longer active", 400)
            if (offer.validFrom > now) return fail(c, "Promo code is not yet valid", 400)
            if (offer.validTo < now) return fail(c, "Promo code has expired", 400)
            if (offer.maxUses !== null && offer.usedCount >= offer.maxUses) return fail(c, "Promo code usage limit reached", 400)

            const baseAmount = parseFloat(String(amount ?? 0))
            if (offer.minOrderAmount !== null && baseAmount < Number(offer.minOrderAmount)) {
                return fail(c, `Minimum order amount of ${offer.minOrderAmount} required`, 400)
            }

            // Calculate discount
            let discount: number
            if (offer.discountType === "PERCENTAGE") {
                discount = (baseAmount * Number(offer.discountValue)) / 100
                if (offer.maxDiscount !== null) discount = Math.min(discount, Number(offer.maxDiscount))
            } else {
                discount = Number(offer.discountValue)
            }
            discount = Math.min(discount, baseAmount) // can't exceed base

            return ok(c, {
                valid: true,
                offerId: offer.id,
                name: offer.name,
                discountType: offer.discountType,
                discountValue: offer.discountValue,
                calculatedDiscount: discount.toFixed(2),
                finalAmount: (baseAmount - discount).toFixed(2),
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
