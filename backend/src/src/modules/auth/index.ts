import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify"
import { getDb } from "@/lib/utils/db/client"
import { linkPendingCustomers } from "@/lib/utils/link-pending-customer"

/**
 * Supabase Auth webhook endpoint.
 *
 * Supabase Database Webhooks (or Auth Hooks) can be configured to POST to
 * this endpoint whenever a user is created. This replaces the better-auth
 * `databaseHooks.user.create.after` hook that previously auto-provisioned
 * Customer records and ran lead/agent attribution.
 *
 * Configure in Supabase Dashboard → Database → Webhooks:
 *   Event: INSERT on auth.users
 *   URL:   https://<backend>/api/v1/auth/webhook
 *   Header: x-webhook-secret = <SUPABASE_WEBHOOK_SECRET>
 */
export function setupAuth(app: FastifyInstance) {
    console.log("Setting up Supabase auth webhook routes...")
    const apiPrefix = process.env.API_VER_PATH || "/api/v1"

    app.post(`${apiPrefix}/auth/webhook`, async (request: FastifyRequest, reply: FastifyReply) => {
        // ── Verify webhook secret (Mandatory Zero-Trust) ─────────────
        const secret = process.env.SUPABASE_WEBHOOK_SECRET
        if (!secret) {
            request.log.error("SUPABASE_WEBHOOK_SECRET is not configured. Webhook rejected fail-closed.")
            return reply.code(500).send({ success: false, error: "Webhook authentication unconfigured" })
        }
        const provided = request.headers["x-webhook-secret"]
        if (provided !== secret) {
            return reply.code(401).send({ success: false, error: "Invalid webhook secret" })
        }

        // ── Parse the Supabase webhook payload ─────────────────────
        const body = request.body as any
        // Supabase sends: { type: "INSERT", table: "users", schema: "auth", record: {...} }
        const record = body?.record
        if (!record?.id) {
            return reply.code(400).send({ success: false, error: "Missing user record" })
        }

        const userId = record.id as string
        const email = record.email as string | undefined
        const phone = record.phone as string | undefined
        const meta = record.raw_user_meta_data ?? record.user_metadata ?? {}
        // CRITICAL 1 FIX: Always hardcode role = "CUSTOMER" on user creation.
        // Role elevation (ADMIN / AGENT) is strictly prohibited via client metadata and must only happen via the Admin API.
        const role = "CUSTOMER"

        // ── Sync user to Prisma `user` table ───────────────────────
        // Supabase manages its own `auth.users` table. Our Prisma `user` table
        // mirrors the subset of fields the app needs. Upsert so we stay in sync.
        const db = getDb()
        try {
            await db.user.upsert({
                where: { id: userId },
                create: {
                    id: userId,
                    name: meta.name ?? meta.full_name ?? "",
                    email: email ?? "",
                    phone: phone || null,
                    emailVerified: !!record.email_confirmed_at,
                    phoneNumberVerified: !!record.phone_confirmed_at,
                    role: role,
                },
                update: {
                    name: meta.name ?? meta.full_name ?? undefined,
                    email: email ?? undefined,
                    phone: phone || undefined,
                    emailVerified: !!record.email_confirmed_at,
                    phoneNumberVerified: !!record.phone_confirmed_at,
                },
            })
        } catch (err: any) {
            request.log.error(err, "Failed to upsert user from Supabase webhook")
            // Don't block the webhook — continue to Customer provisioning
        }

        // ── Auto-provision Customer record + lead attribution ──────
        if (role === "CUSTOMER") {
            try {
                const { linked } = await linkPendingCustomers(userId, email, phone)
                if (linked === 0) {
                    // No pending stub → create a fresh Customer record
                    await db.customer.create({
                        data: {
                            userId,
                            referralSource: "SELF",
                        },
                    })
                }
            } catch (err: any) {
                request.log.error(err, "Failed to provision Customer record")
            }
        }

        return reply.code(200).send({ success: true })
    })
}
