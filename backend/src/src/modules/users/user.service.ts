import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { parsePagination, paginatedResponse } from "@/lib/utils/pagination"
import { audit } from "@/lib/utils/audit"
import { getSupabaseAdmin } from "@/lib/utils/auth"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class UserService {

    // 0. POST /users — Admin. Creates the real Supabase auth user + the
    // mirrored Prisma row synchronously (doesn't wait on the async Supabase
    // webhook), so the account is immediately visible with the role the
    // admin picked instead of defaulting to CUSTOMER.
    @Route("post", "/users")
    async createUser(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const { name, email, phone, password, role } = body
            if (!name || !email || !password) return fail(c, "name, email and password are required", 400)

            const sb = getSupabaseAdmin()
            const { data, error } = await sb.auth.admin.createUser({
                email,
                password,
                phone: phone || undefined,
                email_confirm: true,
                user_metadata: { name, full_name: name, phone: phone || "" },
            })
            if (error || !data?.user) return fail(c, error?.message || "Failed to create auth user", 400)

            const created = await db.$transaction(async (tx) => {
                const newUser = await tx.user.create({
                    data: {
                        id: data.user.id,
                        name,
                        email,
                        phone: phone || null,
                        emailVerified: true,
                        role: role || "CUSTOMER",
                    }
                })
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "USER_CREATED",
                    entity: "User", entityId: newUser.id,
                    after: { name: newUser.name, email: newUser.email, role: newUser.role },
                })
                return newUser
            })

            if (created.role === "CUSTOMER") {
                await db.customer.create({ data: { userId: created.id, referralSource: "SELF" } })
            } else if (created.role === "AGENT") {
                await db.kiosk.create({
                    data: {
                        agentId: created.id,
                        city: "Agent Center",
                        address: "Registered Agent Location",
                        latitude: "0.000",
                        longitude: "0.000",
                    }
                }).catch(e => console.warn("Auto kiosk creation on user create:", e))
                await db.agentWallet.create({
                    data: { agentId: created.id }
                }).catch(e => console.warn("Auto agent wallet creation on user create:", e))
            }

            return ok(c, created)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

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
            console.error(e)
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
            console.error(e)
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
            console.error(e)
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
            console.error(e)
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
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 5b. PUT /users/:id/role — Admin. Dedicated role-change endpoint used
    // by the User & Role Management dropdown.
    @Route("put", "/users/:id/role")
    async updateUserRole(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const { role } = await c.req.json()
            if (!role) return fail(c, "role is required", 400)

            const user = await db.user.findUnique({ where: { id } })
            if (!user) return fail(c, "User not found", 404)

            const updated = await db.$transaction(async (tx) => {
                const updatedUser = await tx.user.update({ where: { id }, data: { role } })
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "USER_ROLE_UPDATED",
                    entity: "User", entityId: id,
                    before: { role: user.role },
                    after: { role: updatedUser.role },
                })
                return updatedUser
            })

            // Role flipped to/from CUSTOMER — keep the Customer table in sync
            // so Customer Directory membership always matches the role shown
            // everywhere else. The role change above already committed, so
            // failures here (e.g. an FK constraint from existing payment/
            // commission records on the old Customer row) are logged and
            // swallowed rather than reported as if the role change failed —
            // a stray Customer row is harmless; a misleading error isn't.
            try {
                const hadCustomer = await db.customer.findUnique({ where: { userId: id } })
                if (updated.role === "CUSTOMER" && !hadCustomer) {
                    await db.customer.create({ data: { userId: id, referralSource: "SELF" } })
                } else if (updated.role !== "CUSTOMER" && hadCustomer) {
                    await db.customer.delete({ where: { userId: id } })
                }

                if (updated.role === "AGENT") {
                    const hadKiosk = await db.kiosk.findUnique({ where: { agentId: id } })
                    if (!hadKiosk) {
                        await db.kiosk.create({
                            data: {
                                agentId: id,
                                city: "Agent Center",
                                address: "Registered Agent Location",
                                latitude: "0.000",
                                longitude: "0.000",
                            }
                        })
                    }
                    const hadWallet = await db.agentWallet.findUnique({ where: { agentId: id } })
                    if (!hadWallet) {
                        await db.agentWallet.create({ data: { agentId: id } })
                    }
                }
            } catch (syncErr) {
                console.error("Customer/Kiosk sync after role change failed (non-fatal):", syncErr)
            }

            return ok(c, updated)
        } catch (e: any) {
            if (isAuthError(e)) return e.response
            console.error(e)
            return fail(c, "Internal server error", 500)
        }
    }

    // 6. DELETE /users/:id — Admin. Explicit, confirmed removal that
    // cascades every record tied to this account — agent commissions,
    // wallet + withdrawal history, and (if they also have a customer
    // profile) that customer's own payments/commissions/service requests —
    // exactly like DELETE /customers/:id. A snapshot goes to the audit log
    // first so the deletion itself stays traceable even though the
    // underlying rows are gone for good.
    @Route("delete", "/users/:id")
    async deleteUser(c: Ctx) {
        try {
            const admin = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const user = await db.user.findUnique({ where: { id } })
            if (!user) {
                try {
                    const sbAdmin = getSupabaseAdmin()
                    if (sbAdmin) await sbAdmin.auth.admin.deleteUser(id)
                } catch (_) {}
                return ok(c, { message: "User and all associated records deleted" })
            }

            const [customer, wallet, kiosk] = await Promise.all([
                db.customer.findUnique({ where: { userId: id } }),
                db.agentWallet.findUnique({ where: { agentId: id } }),
                db.kiosk.findUnique({ where: { agentId: id } }),
            ])

            await db.$transaction(async (tx) => {
                await audit(tx, {
                    actorId: admin.id, actorRole: admin.role,
                    action: "USER_DELETED",
                    entity: "User", entityId: id,
                    before: {
                        name: user.name, email: user.email, role: user.role,
                        hadCustomerProfile: !!customer, hadAgentWallet: !!wallet, hadKiosk: !!kiosk,
                    },
                })

                // 1. Commissions where this user is the agent
                await tx.commission.deleteMany({ where: { agentId: id } })

                // 2. Agent Wallet & Wallet Transactions & Withdrawals
                if (wallet) {
                    await tx.walletTransaction.deleteMany({ where: { agentWalletId: wallet.id } })
                    await tx.withdrawalRequest.deleteMany({ where: { agentWalletId: wallet.id } })
                    await tx.agentWallet.deleteMany({ where: { agentId: id } })
                }

                // 3. Kiosk & Leads & Kiosk Referrals
                if (kiosk) {
                    await tx.lead.deleteMany({ where: { kioskId: kiosk.id } })
                    await tx.customer.updateMany({ where: { referredByKioskId: kiosk.id }, data: { referredByKioskId: null } })
                    await tx.serviceRequest.updateMany({ where: { submittedByKioskId: kiosk.id }, data: { submittedByKioskId: null } })
                    await tx.kiosk.deleteMany({ where: { agentId: id } })
                }

                // 4. Customer profile & associated payments/requests
                if (customer) {
                    await tx.commission.deleteMany({ where: { customerId: customer.id } })
                    await tx.paymentDispute.deleteMany({ where: { payment: { customerId: customer.id } } })
                    await tx.payment.deleteMany({ where: { customerId: customer.id } })
                    await tx.documentFieldValue.deleteMany({ where: { serviceRequestDocument: { serviceRequest: { customerId: customer.id } } } })
                    await tx.serviceRequestDocument.deleteMany({ where: { serviceRequest: { customerId: customer.id } } })
                    await tx.serviceDeliverable.deleteMany({ where: { serviceRequest: { customerId: customer.id } } })
                    await tx.serviceRequest.deleteMany({ where: { customerId: customer.id } })
                    await tx.customer.deleteMany({ where: { userId: id } })
                }

                // 5. Auth sessions & accounts
                await tx.session.deleteMany({ where: { userId: id } })
                await tx.account.deleteMany({ where: { userId: id } })

                // 6. Delete User record
                await tx.user.deleteMany({ where: { id } })
            })

            // 7. Delete from Supabase Auth admin
            try {
                const sbAdmin = getSupabaseAdmin()
                if (sbAdmin) {
                    await sbAdmin.auth.admin.deleteUser(id)
                }
            } catch (authErr) {
                console.warn("Supabase auth admin deleteUser non-fatal error:", authErr)
            }

            return ok(c, { message: "User and all associated records deleted" })
        } catch (e: any) {
            if (isAuthError(e)) return e.response
            if (e?.code === "P2025") {
                return ok(c, { message: "User and all associated records deleted" })
            }
            console.error("deleteUser failed:", e)
            return fail(c, e?.message || "Internal server error", 500)
        }
    }
}