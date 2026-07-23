import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { assertOwnership, resolveAgentKiosk, resolveOwnCustomer } from "@/lib/utils/ownership"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class DocumentFieldValueService {

    // 85. POST /service-request-documents/:id/field-values — Customer or Agent (bulk upsert)
    @Route("post", "/service-request-documents/:id/field-values")
    async bulkUpsertFieldValues(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT")
            const serviceRequestDocumentId = c.req.param("id")
            const doc = await db.serviceRequestDocument.findUnique({
                where: { id: serviceRequestDocumentId },
                include: { serviceRequest: { select: { status: true } } }
            })
            if (!doc) return fail(c, "Document not found", 404)
            if (doc.serviceRequest.status === "CANCELLED") {
                return fail(c, "This service request has been cancelled — documents can no longer be submitted or updated", 409)
            }

            const body = await c.req.json()
            const { fieldValues }: { fieldValues: { fieldId: string; textValue?: string; fileUrl?: string; fileName?: string; fileSize?: number; mimeType?: string }[] } = body
            if (!Array.isArray(fieldValues)) return fail(c, "fieldValues array is required", 400)

            const results = await db.$transaction(async (tx) => {
                const saved = []
                for (const fv of fieldValues) {
                    const existing = await tx.documentFieldValue.findFirst({
                        where: { serviceRequestDocumentId, fieldId: fv.fieldId }
                    })
                    if (existing) {
                        const updated = await tx.documentFieldValue.update({
                            where: { id: existing.id },
                            data: { textValue: fv.textValue, fileUrl: fv.fileUrl, fileName: fv.fileName, fileSize: fv.fileSize, mimeType: fv.mimeType }
                        })
                        saved.push(updated)
                    } else {
                        const created = await tx.documentFieldValue.create({
                            data: { serviceRequestDocumentId, fieldId: fv.fieldId, textValue: fv.textValue, fileUrl: fv.fileUrl, fileName: fv.fileName, fileSize: fv.fileSize, mimeType: fv.mimeType }
                        })
                        saved.push(created)
                    }
                }
                return saved
            })
            return ok(c, results)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 86. GET /service-request-documents/:id/field-values — Any (scoped to own CUSTOMER/AGENT records)
    @Route("get", "/service-request-documents/:id/field-values")
    async listFieldValues(c: Ctx) {
        try {
            const user = await requireAuth(c)
            const serviceRequestDocumentId = c.req.param("id")

            const doc = await db.serviceRequestDocument.findUnique({
                where: { id: serviceRequestDocumentId },
                include: { serviceRequest: { select: { customerId: true, submittedByKioskId: true } } }
            })
            if (!doc) return fail(c, "Document not found", 404)

            if (user.role === "CUSTOMER") {
                const customer = await resolveOwnCustomer(user)
                assertOwnership(c, !!customer && doc.serviceRequest.customerId === customer.id)
            } else if (user.role === "AGENT") {
                const kiosk = await resolveAgentKiosk(user)
                assertOwnership(c, !!kiosk && doc.serviceRequest.submittedByKioskId === kiosk.id)
            }

            const values = await db.documentFieldValue.findMany({
                where: { serviceRequestDocumentId },
                include: { field: true }
            })
            return ok(c, values)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 87. PUT /document-field-values/:id — Customer or Agent
    @Route("put", "/document-field-values/:id")
    async updateFieldValue(c: Ctx) {
        try {
            await requireRole(c, "CUSTOMER", "AGENT")
            const id = c.req.param("id")
            const existing = await db.documentFieldValue.findUnique({
                where: { id },
                include: { serviceRequestDocument: { select: { serviceRequest: { select: { status: true } } } } }
            })
            if (!existing) return fail(c, "Field value not found", 404)
            if (existing.serviceRequestDocument.serviceRequest.status === "CANCELLED") {
                return fail(c, "This service request has been cancelled — documents can no longer be submitted or updated", 409)
            }
            const body = await c.req.json()
            const { textValue, fileUrl, fileName, fileSize, mimeType } = body
            const updated = await db.documentFieldValue.update({
                where: { id },
                data: {
                    ...(textValue !== undefined && { textValue }),
                    ...(fileUrl !== undefined && { fileUrl }),
                    ...(fileName !== undefined && { fileName }),
                    ...(fileSize !== undefined && { fileSize }),
                    ...(mimeType !== undefined && { mimeType }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
