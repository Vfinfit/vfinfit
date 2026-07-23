import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { SessionUser } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { randomUUID } from "crypto"
import { db } from "@/lib/utils/db"
import { assertOwnership, resolveAgentKiosk, resolveOwnCustomer } from "@/lib/utils/ownership"
import * as s3Storage from "@/lib/utils/storage/s3"
import * as localStorage from "@/lib/utils/storage/local"

// Use S3 in production always. Fall back to local disk only in development
// when credentials are missing or still set to the placeholder value.
const isProd = process.env.NODE_ENV === "production"
const hasRealS3Creds = !!(process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID)
    && (process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID) !== "finfit"
const storage = (isProd || hasRealS3Creds) ? s3Storage : localStorage
const hasS3 = isProd || hasRealS3Creds
const { putObject, deleteObject, signedUrl } = storage

const DEFAULT_MAX_UPLOAD_MB = 15
const DEFAULT_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"]

/**
 * Resolves the owning record (DocumentFieldValue or ServiceDeliverable) for a
 * given storage key, by matching against the stored fileUrl. Returns the
 * parent serviceRequest + which "kind" matched, or null if no record
 * references this key (e.g. an orphaned/legacy upload).
 */
async function resolveOwningServiceRequest(key: string) {
    const fieldValue = await db.documentFieldValue.findFirst({
        where: { fileUrl: { contains: key } },
        include: { serviceRequestDocument: { include: { serviceRequest: true } } },
    })
    if (fieldValue) {
        return { kind: "fieldValue" as const, serviceRequest: fieldValue.serviceRequestDocument.serviceRequest }
    }

    const deliverable = await db.serviceDeliverable.findFirst({
        where: { fileUrl: { contains: key } },
        include: { serviceRequest: true },
    })
    if (deliverable) {
        return { kind: "deliverable" as const, serviceRequest: deliverable.serviceRequest }
    }

    return null
}

/** Throws (via assertOwnership) unless `user` may access the given serviceRequest. ADMIN always passes. */
async function assertCanAccessServiceRequest(c: Ctx, user: SessionUser, serviceRequest: { customerId: string; submittedByKioskId: string | null }) {
    if (user.role === "ADMIN") return
    if (user.role === "CUSTOMER") {
        const customer = await resolveOwnCustomer(user)
        assertOwnership(c, !!customer && customer.id === serviceRequest.customerId)
        return
    }
    if (user.role === "AGENT") {
        const kiosk = await resolveAgentKiosk(user)
        assertOwnership(c, !!kiosk && kiosk.id === serviceRequest.submittedByKioskId)
        return
    }
    assertOwnership(c, false)
}

@Service()
export class UploadService {

    // 88.5 POST /uploads/presign — Customer, Agent or Admin (presigned S3 PUT URL)
    @Route("post", "/uploads/presign")
    async getPresignedUrl(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT", "ADMIN")
            const { contentType, filename } = await c.req.json()
            if (!contentType || !filename) return fail(c, "contentType and filename are required", 400)
            const ext = (filename as string).split(".").pop() || "bin"
            const { randomUUID } = await import("crypto")
            const key = `${randomUUID()}.${ext}`
            const { presignedPutUrl } = storage
            const uploadUrl = await presignedPutUrl(key, contentType)
            return ok(c, { key, uploadUrl, url: `/api/v1/uploads/${key}` })
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[POST /uploads/presign] ERROR:", e)
            return fail(c, (e as Error).message ?? "Internal server error", 500)
        }
    }

    // 88. POST /uploads — Customer, Agent or Admin (proxy upload to S3)
    @Route("post", "/uploads")
    async uploadFile(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT", "ADMIN")

            const data = await (c.raw.request as any).file()
            if (!data) return fail(c, "No file provided. Send multipart/form-data with field 'file'", 400)

            const buf: Buffer = await data.toBuffer()

            // Resolve validation rules: defaults, or a DocumentField's own rules
            // if `documentFieldId` was included as a multipart field.
            let maxFileSizeMb = Number(process.env.MAX_UPLOAD_MB) || DEFAULT_MAX_UPLOAD_MB
            let allowedMimeTypes: string[] = DEFAULT_ALLOWED_MIME_TYPES

            const documentFieldId = data.fields?.documentFieldId?.value as string | undefined
            if (documentFieldId) {
                const field = await db.documentField.findUnique({ where: { id: documentFieldId } })
                if (field) {
                    if (field.maxFileSizeMb != null) maxFileSizeMb = field.maxFileSizeMb
                    if (field.allowedMimeTypes && field.allowedMimeTypes.length > 0) allowedMimeTypes = field.allowedMimeTypes
                }
            }

            const maxBytes = maxFileSizeMb * 1024 * 1024
            if (buf.length > maxBytes) {
                return fail(c, `File exceeds maximum allowed size of ${maxFileSizeMb}MB`, 400)
            }

            const mimetype = data.mimetype || "application/octet-stream"
            if (!allowedMimeTypes.includes(mimetype)) {
                return fail(c, `File type '${mimetype}' is not allowed. Allowed types: ${allowedMimeTypes.join(", ")}`, 400)
            }

            const ext = (data.filename || "file.bin").split(".").pop() || "bin"
            const key = `${randomUUID()}.${ext}`

            await putObject(key, buf, mimetype)

            const url = `/api/v1/uploads/${key}`
            return ok(c, { key, url, fileName: data.filename, mimeType: mimetype, size: buf.length }, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[POST /uploads] ERROR:", e)
            return fail(c, (e as Error).message ?? "Internal server error", 500)
        }
    }

    // 89. GET /uploads/:key — Authenticated + ownership (302 redirect to a signed CDN URL)
    @Route("get", "/uploads/:key")
    async getFile(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const key = c.req.param("key")

            const owning = await resolveOwningServiceRequest(key)
            if (owning) {
                await assertCanAccessServiceRequest(c, user, owning.serviceRequest)
            }
            // No owning record found (orphaned/legacy upload) — fall back to
            // requireAuth-only access; we can't enforce ownership we can't resolve.

            if (!hasS3) {
                // Local dev: serve file directly from disk
                const { readFile } = await import("fs/promises")
                const { existsSync } = await import("fs")
                const path = await import("path")
                const UPLOAD_DIR = process.env.LOCAL_UPLOAD_DIR || path.join(process.cwd(), ".uploads")
                const filePath = path.join(UPLOAD_DIR, key)
                if (!existsSync(filePath)) return fail(c, "File not found", 404)
                const buf = await readFile(filePath)
                const ext = key.split(".").pop() ?? "bin"
                const mime: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" }
                return new Response(buf, { headers: { "Content-Type": mime[ext] ?? "application/octet-stream" } })
            }
            return c.redirect(await signedUrl(key), 302)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[GET /uploads/:key] ERROR:", e)
            return fail(c, (e as Error).message ?? "Internal server error", 500)
        }
    }

    // 90. DELETE /uploads/:key — Owner or Admin only
    @Route("delete", "/uploads/:key")
    async deleteFile(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN", "CUSTOMER", "AGENT")
            const key = c.req.param("key")

            const owning = await resolveOwningServiceRequest(key)
            if (owning) {
                await assertCanAccessServiceRequest(c, user, owning.serviceRequest)
            }
            // No owning record found (orphaned/legacy upload) — fall back to
            // requireRole-only access; we can't enforce ownership we can't resolve.

            await deleteObject(key)

            return ok(c, { message: "File deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[DELETE /uploads/:key] ERROR:", e)
            return fail(c, (e as Error).message ?? "Internal server error", 500)
        }
    }
}
