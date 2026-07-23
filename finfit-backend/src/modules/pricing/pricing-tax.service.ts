import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const attachTaxSchema = z.object({
    taxId: z.string().min(1),
})

@Service()
export class PricingTaxService {

    // 57. POST /service-pricing/:id/taxes — Admin
    @Route("post", "/service-pricing/:id/taxes")
    async attachTax(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const servicePricingId = c.req.param("id")
            const body = await c.req.json()
            const parsed = attachTaxSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { taxId } = parsed.data

            const [pricing, tax] = await Promise.all([
                db.servicePricing.findUnique({ where: { id: servicePricingId } }),
                db.tax.findUnique({ where: { id: taxId } })
            ])
            if (!pricing) return fail(c, "Pricing tier not found", 404)
            if (!tax) return fail(c, "Tax not found", 404)

            const link = await db.servicePricingTax.create({
                data: { servicePricingId, taxId },
                include: { tax: true }
            })
            return ok(c, link, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            if ((e as any)?.code === "P2002") return fail(c, "Tax already attached to this pricing tier", 409)
            return fail(c, "Internal server error", 500)
        }
    }

    // 58. GET /service-pricing/:id/taxes — Any
    @Route("get", "/service-pricing/:id/taxes")
    async listTaxes(c: Ctx) {
        try {
            await requireAuth(c)
            const servicePricingId = c.req.param("id")
            const taxes = await db.servicePricingTax.findMany({
                where: { servicePricingId },
                include: { tax: true }
            })
            return ok(c, taxes)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 59. DELETE /service-pricing/:pricingId/taxes/:taxId — Admin
    @Route("delete", "/service-pricing/:pricingId/taxes/:taxId")
    async detachTax(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const servicePricingId = c.req.param("pricingId")
            const taxId = c.req.param("taxId")
            const link = await db.servicePricingTax.findUnique({ where: { servicePricingId_taxId: { servicePricingId, taxId } } })
            if (!link) return fail(c, "Tax link not found", 404)
            await db.servicePricingTax.delete({ where: { servicePricingId_taxId: { servicePricingId, taxId } } })
            return ok(c, { message: "Tax detached from pricing tier" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
