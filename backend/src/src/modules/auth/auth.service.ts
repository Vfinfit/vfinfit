import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { getSession, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"

/**
 * Auth service — exposes the two public endpoints that auth-core.js calls:
 *
 *   GET  /auth/me            — resolve the current user + customer profile
 *   POST /auth/check-account — check if an email is registered (for OTP flow)
 *
 * These sit at /api/v1/auth/* and are used by both the website and the
 * admin/kiosk portals. The existing Supabase webhook endpoint lives in
 * modules/auth/index.ts and is registered separately via setupAuth().
 */
@Service()
export class AuthService {

    /**
     * GET /auth/me
     *
     * Called by auth-core.js `resolve()` immediately after every successful
     * sign-in to hydrate the frontend session. Returns:
     *   { user: { id, name, email, phone, image, role, ... },
     *     customer: { id, userId, ... } | null }
     *
     * For ADMIN / AGENT callers the `customer` field is always null.
     * For CUSTOMER callers we include their customer record.
     * Returns 401 when the JWT is missing or invalid.
     */
    @Route("get", "/auth/me")
    async getMe(c: Ctx) {
        try {
            const user = await getSession(c)
            if (!user) return fail(c, "Unauthorized", 401)

            const dbUser = await db.user.findUnique({
                where: { id: user.id },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    image: true,
                    role: true,
                    emailVerified: true,
                    phoneNumberVerified: true,
                    createdAt: true,
                    updatedAt: true,
                    customer: {
                        select: {
                            id: true,
                            userId: true,
                            referralSource: true,
                            referredByKioskId: true,
                            createdAt: true,
                        }
                    }
                }
            })

            if (!dbUser) return fail(c, "User record not found", 404)

            return ok(c, {
                user: {
                    id: dbUser.id,
                    name: dbUser.name,
                    email: dbUser.email,
                    phone: dbUser.phone,
                    image: dbUser.image,
                    role: dbUser.role,
                    emailVerified: dbUser.emailVerified,
                    phoneNumberVerified: dbUser.phoneNumberVerified,
                    createdAt: dbUser.createdAt,
                    updatedAt: dbUser.updatedAt,
                },
                customer: dbUser.customer ?? null,
            })
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("GET /auth/me error:", e)
            return fail(c, "Internal server error", 500)
        }
    }

    /**
     * POST /auth/check-account
     * Body: { email: string }
     *
     * Called by auth-core.js before sending an OTP to verify the user has
     * an account. Returns { exists: true } or { exists: false }.
     * Never leaks whether the account is admin/agent/customer — just existence.
     */
    @Route("post", "/auth/check-account")
    async checkAccount(c: Ctx) {
        try {
            const body = await c.req.json().catch(() => ({}))
            const email = String(body?.email || "").trim().toLowerCase()
            if (!email) return fail(c, "email is required", 400)

            const user = await db.user.findUnique({
                where: { email },
                select: { id: true, emailVerified: true },
            })

            return ok(c, { exists: !!user, emailVerified: user?.emailVerified ?? false })
        } catch (e) {
            console.error("POST /auth/check-account error:", e)
            return fail(c, "Internal server error", 500)
        }
    }
}
