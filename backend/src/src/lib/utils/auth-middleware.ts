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

        let dbUser = await db.user.findUnique({
            where: { id: supabaseUser.id },
            select: { id: true, name: true, role: true, image: true, phone: true },
        })

        if (!dbUser && supabaseUser.email) {
            dbUser = await db.user.findUnique({
                where: { email: supabaseUser.email },
                select: { id: true, name: true, role: true, image: true, phone: true },
            })
            if (dbUser) {
                await db.user.update({
                    where: { id: dbUser.id },
                    data: { id: supabaseUser.id }
                }).catch(() => null)
            }
        }

        const metaRole = (meta.role as Role) || (meta.userRole as Role)
        const validMetaRole = ["ADMIN", "AGENT", "CUSTOMER"].includes(metaRole) ? metaRole : null
        const resolvedRole: Role = (dbUser?.role as Role) ?? validMetaRole ?? "CUSTOMER"

        if (!dbUser && supabaseUser.email) {
            dbUser = await db.user.create({
                data: {
                    id: supabaseUser.id,
                    email: supabaseUser.email,
                    name: meta.name || meta.full_name || supabaseUser.email.split("@")[0],
                    role: resolvedRole,
                    phone: supabaseUser.phone || meta.phone || null,
                    image: meta.avatar_url || meta.image || null,
                },
                select: { id: true, name: true, role: true, image: true, phone: true }
            }).catch(() => null)
        }

        return {
            id: supabaseUser.id,
            name: dbUser?.name || meta.name || meta.full_name || "",
            email: supabaseUser.email ?? "",
            role: (dbUser?.role as Role) ?? resolvedRole,
            image: dbUser?.image ?? meta.avatar_url ?? meta.image ?? null,
            phone: dbUser?.phone ?? supabaseUser.phone ?? meta.phone ?? null,
        }
    } catch (e) {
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
