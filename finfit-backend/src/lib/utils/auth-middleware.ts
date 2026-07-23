import type { Ctx } from "@/lib/framework/ctx"
import { getAuth } from "@/lib/utils/auth"
import { fail } from "@/lib/utils/response"
import type { Role } from "./db"

export interface SessionUser {
    id: string
    name: string
    email: string
    role: Role
    image?: string | null
    phone?: string | null
}

export async function getSession(c: Ctx): Promise<SessionUser | null> {
    try {
        const rawHeaders = c.rawHeaders()
        const headers = new Headers()
        for (const [key, value] of Object.entries(rawHeaders)) {
            if (value === undefined) continue
            if (Array.isArray(value)) {
                for (const v of value) headers.append(key, v)
            } else {
                headers.append(key, value)
            }
        }
        // getAuth() is a lazily-initialized singleton that is never actually null
        // by the time it returns — TS just can't see through the module-level
        // narrowing in auth.ts. Non-null assertion is safe here.
        const session = await getAuth()!.api.getSession({ headers })
        if (!session?.user) return null
        return session.user as unknown as SessionUser
    } catch {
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
