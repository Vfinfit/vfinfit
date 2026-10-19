import type { Ctx } from "@/lib/framework/ctx"
import { verifyToken, getSupabaseAdmin } from "@/lib/utils/auth"
import { fail } from "@/lib/utils/response"
import { db } from "./db"
import type { Role } from "./db"

export interface SessionUser {
    id: string
    name: string
    email: string
    role: Role
    image?: string | null
    phone?: string | null
    customerId?: string | null
    kioskId?: string | null
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
    if (!cookieHeader) return {}
    const result: Record<string, string> = {}
    for (const part of cookieHeader.split(";")) {
        const i = part.indexOf("=")
        if (i < 0) continue
        try {
            result[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
        } catch {
            // ignore malformed cookie component
        }
    }
    return result
}

/**
 * Authoritative session resolver.
 * Accepts:
 *  1. Authorization: Bearer <jwt> (Mobile / API clients)
 *  2. HttpOnly Cookie: vfinfit_access=<jwt> (Browser clients)
 */
export async function getSession(c: Ctx): Promise<SessionUser | null> {
    try {
        let token: string | null = null

        // 1. Check Authorization header
        const authHeader = c.req.header("authorization")
        if (authHeader && /^Bearer\s+/i.test(authHeader)) {
            token = authHeader.replace(/^Bearer\s+/i, "").trim()
        }

        // 2. Fall back to secure HttpOnly session cookie
        if (!token) {
            const cookies = parseCookies(c.req.header("cookie"))
            token = cookies["vfinfit_access"] || cookies["access_token"] || null
        }

        if (!token) return null

        return await loadCurrentIdentity(token)
    } catch (e) {
        console.error("[AuthMiddleware] getSession failed:", e)
        return null
    }
}

/**
 * Load and verify user identity strictly from token against Supabase Auth & PostgreSQL.
 * Never trusts frontend-supplied identity.
 */
export async function loadCurrentIdentity(token: string): Promise<SessionUser | null> {
    const supabaseUser = await verifyToken(token)
    if (!supabaseUser || !supabaseUser.email_confirmed_at) return null

    const meta = supabaseUser.user_metadata ?? {}

    const dbUser = await db.user.findUnique({
        where: { id: supabaseUser.id },
        select: {
            id: true,
            name: true,
            role: true,
            image: true,
            phone: true,
            customer: { select: { id: true } },
            kiosk: { select: { id: true } }
        },
    })

    if (!dbUser) return null
    const resolvedRole: Role = dbUser.role as Role

    return {
        id: supabaseUser.id,
        name: dbUser.name || meta.name || meta.full_name || "",
        email: supabaseUser.email ?? "",
        role: resolvedRole,
        image: dbUser.image ?? meta.avatar_url ?? meta.image ?? null,
        phone: dbUser.phone ?? supabaseUser.phone ?? meta.phone ?? null,
        customerId: dbUser.customer?.id ?? null,
        kioskId: dbUser.kiosk?.id ?? null,
    }
}

export async function requireAuth(c: Ctx): Promise<SessionUser> {
    const user = await getSession(c)
    if (!user) throw new AuthError(c, "Unauthorized: Valid session or token required.", 401)
    return user
}

export async function requireRole(c: Ctx, ...roles: Role[]): Promise<SessionUser> {
    const user = await requireAuth(c)
    if (!roles.includes(user.role)) {
        throw new AuthError(c, `Forbidden: Operation requires one of roles: [${roles.join(", ")}]`, 403)
    }
    return user
}

export async function requireAnyRole(c: Ctx, roles: Role[]): Promise<SessionUser> {
    return requireRole(c, ...roles)
}

/**
 * Revoke all active sessions for a user or a specific session.
 */
export async function revokeSession(userId: string): Promise<boolean> {
    try {
        const supabase = getSupabaseAdmin()
        const { error } = await supabase.auth.admin.signOut(userId, "all")
        if (error) {
            console.error(`[Auth] Failed to revoke session for user ${userId}:`, error)
            return false
        }
        return true
    } catch (err) {
        console.error(`[Auth] Error revoking session:`, err)
        return false
    }
}

// Sentinel class used to short-circuit handler execution
export class AuthError {
    public readonly response: unknown
    constructor(c: Ctx, message: string, status: 401 | 403) {
        this.response = fail(c, message, status)
    }
}

export function isAuthError(e: unknown): e is AuthError {
    return e instanceof AuthError
}
