// Helpers for route handlers to enforce that an AGENT only touches resources
// belonging to their own kiosk, or a CUSTOMER only touches their own records.
import type { Ctx } from "@/lib/framework/ctx"
import { AuthError } from "@/lib/utils/auth-middleware"
import type { SessionUser } from "@/lib/utils/auth-middleware"
import { db } from "@/lib/utils/db"

/** Throws a 403 AuthError (caught by the route's existing isAuthError(e) check) unless condition is true. */
export function assertOwnership(c: Ctx, condition: boolean, message = "Forbidden"): void {
    if (!condition) throw new AuthError(c, message, 403)
}

/** Resolves the Kiosk row owned by this agent, or null if the user has no kiosk. */
export async function resolveAgentKiosk(user: SessionUser) {
    if (user.role !== "AGENT") return null
    return db.kiosk.findUnique({ where: { agentId: user.id } })
}

/** Resolves the Customer row linked to this user, or null. */
export async function resolveOwnCustomer(user: SessionUser) {
    if (user.role !== "CUSTOMER") return null
    return db.customer.findUnique({ where: { userId: user.id } })
}
