import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const AttachDocumentSchema = z.object({
    documentTypeId: z.string().min(1),
    mandatory: z.boolean().optional(),
    order: z.number().optional(),
})

const UpdateServiceDocumentSchema = z.object({
    mandatory: z.boolean().optional(),
    order: z.number().optional(),
})

@Service()
export class ServiceDocumentService {

    // 43. POST /services/:id/documents — Admin
    @Route("post", "/services/:id/documents")
    async attachDocument(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const serviceId = c.req.param("id")
            const body = await c.req.json()
            const parsed = AttachDocumentSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { documentTypeId, mandatory, order } = parsed.data

            const [service, docType] = await Promise.all([
                db.service.findUnique({ where: { id: serviceId } }),
                db.documentType.findUnique({ where: { id: documentTypeId } })
            ])
            if (!service) return fail(c, "Service not found", 404)
            if (!docType) return fail(c, "Document type not found", 404)

            const link = await db.serviceDocument.create({
                data: { serviceId, documentTypeId, mandatory: mandatory ?? true, order: order ?? 0 },
                include: { documentType: true }
            })
            return ok(c, link, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            if ((e as any)?.code === "P2002") return fail(c, "Document type already linked to this service", 409)
            return fail(c, "Internal server error", 500)
        }
    }

    // 44. GET /services/:id/documents — Any
    @Route("get", "/services/:id/documents")
    async listServiceDocuments(c: Ctx) {
        try {
            await requireAuth(c)
            const serviceId = c.req.param("id")
            const docs = await db.serviceDocument.findMany({
                where: { serviceId },
                include: { documentType: { include: { fields: { orderBy: { order: "asc" } } } } },
                orderBy: { order: "asc" }
            })
            return ok(c, docs)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 45. PUT /services/:serviceId/documents/:docTypeId — Admin
    @Route("put", "/services/:serviceId/documents/:docTypeId")
    async updateServiceDocument(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const serviceId = c.req.param("serviceId")
            const documentTypeId = c.req.param("docTypeId")
            const body = await c.req.json()
            const parsed = UpdateServiceDocumentSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { mandatory, order } = parsed.data

            const link = await db.serviceDocument.findUnique({ where: { serviceId_documentTypeId: { serviceId, documentTypeId } } })
            if (!link) return fail(c, "Link not found", 404)

            const updated = await db.serviceDocument.update({
                where: { serviceId_documentTypeId: { serviceId, documentTypeId } },
                data: {
                    ...(mandatory !== undefined && { mandatory }),
                    ...(order !== undefined && { order }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 46. DELETE /services/:serviceId/documents/:docTypeId — Admin
    @Route("delete", "/services/:serviceId/documents/:docTypeId")
    async detachDocument(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const serviceId = c.req.param("serviceId")
            const documentTypeId = c.req.param("docTypeId")
            const link = await db.serviceDocument.findUnique({ where: { serviceId_documentTypeId: { serviceId, documentTypeId } } })
            if (!link) return fail(c, "Link not found", 404)
            await db.serviceDocument.delete({ where: { serviceId_documentTypeId: { serviceId, documentTypeId } } })
            return ok(c, { message: "Document type detached from service" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
