import type { Ctx } from "@/lib/framework/ctx"
import { verifyToken } from "@/lib/utils/auth"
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
}

/**
 * Extract the Supabase JWT from the Authorization header, verify it,
 * and return a SessionUser derived from the Supabase user metadata.
 */
export async function getSession(c: Ctx): Promise<SessionUser | null> {
    try {
        const authHeader = c.req.header("authorization")
        if (!authHeader) return null

        const token = authHeader.replace(/^Bearer\s+/i, "")
        if (!token) return null

        const supabaseUser = await verifyToken(token)
        if (!supabaseUser) return null

        const meta = supabaseUser.user_metadata ?? {}

        // Role must come from our own Prisma `user` row, never from Supabase
        // user_metadata — that field is user-writable via the client SDK
        // (auth.updateUser), so trusting it here would let any user grant
        // themselves ADMIN. The Prisma row (updated only by admin endpoints)
        // is the single source of truth for role, both here and in the
        // /users/me response the dashboard reads for its profile badge.
        const dbUser = await db.user.findUnique({
            where: { id: supabaseUser.id },
            select: { name: true, role: true, image: true, phone: true },
        })

        return {
            id: supabaseUser.id,
            name: dbUser?.name || meta.name || meta.full_name || "",
            email: supabaseUser.email ?? "",
            role: (dbUser?.role as Role) ?? "CUSTOMER",
            image: dbUser?.image ?? meta.avatar_url ?? meta.image ?? null,
            phone: dbUser?.phone ?? supabaseUser.phone ?? meta.phone ?? null,
        }
    } catch (e) {
        // Was a bare `catch { return null }` — any failure here (bad token,
        // Prisma/DB connection issue, whatever) looked identical to "no
        // session" from the caller's side, and surfaced to the client as a
        // generic 401 with nothing in the logs to diagnose it from.
        console.error("getSession failed:", e)
        return null
    }
}

export async function requireAuth(c: Ctx): Promise<SessionUser> {
    const user = await getSession(c)
    if (!user) throw new AuthError(c, "Unauthorized", 401)
    return user
}

export async function requireRole(c: Ctx, ...roles: Role[]): Promise<SessionUser> {
    const user = await requireAuth(c)
    if (!roles.includes(user.role)) throw new AuthError(c, "Forbidden", 403)
    return user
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
