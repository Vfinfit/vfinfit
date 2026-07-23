import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { assertOwnership, resolveAgentKiosk, resolveOwnCustomer } from "@/lib/utils/ownership"
import { audit } from "@/lib/utils/audit"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class ServiceRequestDocumentService {

    // 81. GET /service-requests/:id/documents — Any (scoped to own CUSTOMER/AGENT records)
    @Route("get", "/service-requests/:id/documents")
    async listDocuments(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const serviceRequestId = c.req.param("id")

            const sr = await db.serviceRequest.findUnique({ where: { id: serviceRequestId } })
            if (!sr) return fail(c, "Service request not found", 404)

            if (user.role === "CUSTOMER") {
                const customer = await resolveOwnCustomer(user)
                assertOwnership(c, !!customer && sr.customerId === customer.id)
            } else if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                assertOwnership(c, !!kiosk && sr.submittedByKioskId === kiosk.id)
            }

            const docs = await db.serviceRequestDocument.findMany({
                where: { serviceRequestId },
                include: {
                    documentType: { include: { fields: { orderBy: { order: "asc" } } } },
                    fieldValues: { include: { field: true } },
                },
            })
            return ok(c, docs)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 82. GET /service-request-documents/:id — Any (scoped to own CUSTOMER/AGENT records)
    @Route("get", "/service-request-documents/:id")
    async getDocument(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const id = c.req.param("id")
            const doc = await db.serviceRequestDocument.findUnique({
                where: { id },
                include: {
                    documentType: { include: { fields: { orderBy: { order: "asc" } } } },
                    fieldValues: { include: { field: true } },
                    serviceRequest: { select: { customerId: true, submittedByKioskId: true } }
                }
            })
            if (!doc) return fail(c, "Document not found", 404)

            if (user.role === "CUSTOMER") {
                const customer = await resolveOwnCustomer(user)
                assertOwnership(c, !!customer && doc.serviceRequest.customerId === customer.id)
            } else if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                assertOwnership(c, !!kiosk && doc.serviceRequest.submittedByKioskId === kiosk.id)
            }

            return ok(c, doc)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 83. PUT /service-request-documents/:id/submit — Customer or Agent
    @Route("put", "/service-request-documents/:id/submit")
    async submitDocument(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT")
            const id = c.req.param("id")
            const doc = await db.serviceRequestDocument.findUnique({
                where: { id },
                include: { serviceRequest: { select: { status: true } } }
            })
            if (!doc) return fail(c, "Document not found", 404)
            if (doc.serviceRequest.status === "CANCELLED") {
                return fail(c, "This service request has been cancelled — documents can no longer be submitted or updated", 409)
            }

            const body = await c.req.json()
            const { fieldValues }: { fieldValues: { fieldId: string; textValue?: string; fileUrl?: string; fileName?: string; fileSize?: number; mimeType?: string }[] } = body

            // Pre-fetch existing field IDs mapping to instantly resolve upserts without sequential locks
            const existingValues = await db.documentFieldValue.findMany({
                where: { serviceRequestDocumentId: id },
                select: { id: true, fieldId: true }
            })
            const mapId = new Map(existingValues.map(v => [v.fieldId, v.id]))

            await db.$transaction(async (tx) => {
                for (const fv of fieldValues ?? []) {
                    await tx.documentFieldValue.upsert({
                        where: { id: mapId.get(fv.fieldId) ?? "non-existent-id" },
                        update: { textValue: fv.textValue, fileUrl: fv.fileUrl, fileName: fv.fileName, fileSize: fv.fileSize, mimeType: fv.mimeType },
                        create: { serviceRequestDocumentId: id as string, fieldId: fv.fieldId, textValue: fv.textValue, fileUrl: fv.fileUrl, fileName: fv.fileName, fileSize: fv.fileSize, mimeType: fv.mimeType }
                    })
                }

                // Finalize document status
                await tx.serviceRequestDocument.update({
                    where: { id },
                    data: { status: "SUBMITTED", submittedAt: new Date() }
                })
            }, { timeout: 15000, maxWait: 10000 })

            const updated = await db.serviceRequestDocument.findUnique({ where: { id }, include: { fieldValues: true } })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 84. PUT /service-request-documents/:id/review — Admin
    @Route("put", "/service-request-documents/:id/review")
    async reviewDocument(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const doc = await db.serviceRequestDocument.findUnique({ where: { id } })
            if (!doc) return fail(c, "Document not found", 404)
            const body = await c.req.json()
            const { status, reviewNote } = body
            if (!status || !["APPROVED", "REJECTED"].includes(status)) return fail(c, "status must be APPROVED or REJECTED", 400)
            const updated = await db.$transaction(async (tx) => {
                const updatedDoc = await tx.serviceRequestDocument.update({
                    where: { id },
                    data: { status, reviewNote, reviewedBy: user.id, reviewedAt: new Date() }
                })
                await audit(tx, {
                    actorId: user.id, actorRole: user.role,
                    action: "DOCUMENT_REVIEWED",
                    entity: "ServiceRequestDocument", entityId: id,
                    before: { status: doc.status },
                    after: { status, reviewNote },
                })
                return updatedDoc
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
