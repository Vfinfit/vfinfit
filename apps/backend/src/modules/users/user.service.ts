import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { audit } from "@/lib/utils/audit"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class UserService {

    // 1. GET /users/me — Any authenticated user
    @Route("get", "/users/me")
    async getMe(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const full = await db.user.findUnique({
                where: { id: user.id },
                select: { id: true, name: true, email: true, phone: true, image: true, role: true, emailVerified: true, createdAt: true, updatedAt: true }
            })
            return ok(c, full)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 2. PUT /users/me — Any authenticated user
    @Route("put", "/users/me")
    async updateMe(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const body = await c.req.json()
            const { name, image, phone } = body
            const updated = await db.user.update({
                where: { id: user.id },
                data: {
                    ...(name && { name }),
                    ...(image !== undefined && { image }),
                    ...(phone !== undefined && { phone }),
                },
                select: { id: true, name: true, email: true, phone: true, image: true, role: true, updatedAt: true }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 3. GET /users — Admin
    @Route("get", "/users")
    async listUsers(c: Ctx) {
        try {
            const _user = await requireRole(c, "ADMIN")
            const { skip, limit, page } = parsePagination(c)
            const role = c.req.query("role") as any
            const search = c.req.query("search")

            const where: any = {}
            if (role) where.role = role
            if (search) where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
            ]

            const [users, total] = await Promise.all([
                db.user.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, select: { id: true, name: true, email: true, phone: true, role: true, image: true, emailVerified: true, phoneNumberVerified: true, createdAt: true } }),
                db.user.count({ where })
            ])
            return ok(c, paginatedResponse(users, total, { page, limit, skip }))
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 4. GET /users/:id — Admin
    @Route("get", "/users/:id")
    async getUserById(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const user = await db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, phone: true, role: true, image: true, emailVerified: true, phoneNumberVerified: true, createdAt: true, updatedAt: true } })
            if (!user) return fail(c, "User not found", 404)
            return ok(c, user)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 5. PUT /users/:id — Admin
    @Route("put", "/users/:id")
    async updateUser(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const body = await c.req.json()
            const { name, image, phone, role, emailVerified } = body
            const user = await db.user.findUnique({ where: { id } })
            if (!user) return fail(c, "User not found", 404)
            const updated = await db.$transaction(async (tx) => {
                const updatedUser = await tx.user.update({
                    where: { id },
                    data: {
                        ...(name && { name }),
                        ...(image !== undefined && { image }),
                        ...(phone !== undefined && { phone }),
                        ...(role && { role }),
                        ...(emailVerified !== undefined && { emailVerified }),
                    }
                })
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "USER_UPDATED",
                    entity: "User", entityId: id,
                    before: { name: user.name, image: user.image, phone: user.phone, role: user.role, emailVerified: user.emailVerified },
                    after: { name: updatedUser.name, image: updatedUser.image, phone: updatedUser.phone, role: updatedUser.role, emailVerified: updatedUser.emailVerified },
                })
                return updatedUser
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 6. DELETE /users/:id — Admin
    @Route("delete", "/users/:id")
    async deleteUser(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const user = await db.user.findUnique({ where: { id } })
            if (!user) return fail(c, "User not found", 404)
            await db.$transaction(async (tx) => {
                await tx.user.delete({ where: { id } })
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "USER_DELETED",
                    entity: "User", entityId: id,
                    before: { name: user.name, email: user.email, role: user.role },
                })
            })
            return ok(c, { message: "User deleted" })
        } catch (e: any) {
            if (isAuthError(e)) return e.response
            // P2003: foreign key constraint — this user has payment/commission/wallet
            // records tied to them (intentionally not cascade-deleted, since silently
            // wiping financial history on account deletion would be worse than blocking
            // the delete). Surface that instead of a generic 500.
            if (e?.code === "P2003") {
                return fail(c, "Cannot delete: this user has payment, commission, or wallet records on file. Change their role instead of deleting, or contact engineering if the records themselves need to be removed.", 409)
            }
            return fail(c, "Internal server error", 500)
        }
    }
}