import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import { assertOwnership, resolveAgentKiosk, resolveOwnCustomer } from "@/lib/utils/ownership"
import type { Ctx } from "@/lib/framework/ctx"

@Service()
export class ServiceRequestDeliverableService {

    // POST /service-requests/:id/deliverables — Admin only
    // Registers an already-uploaded file (via /uploads) as a deliverable for a service request.
    // Body: { fileUrl, fileName, fileSize?, mimeType?, label? }
    @Route("post", "/service-requests/:id/deliverables")
    async addDeliverable(c: Ctx) {
        try {
            const user = await requireRole(c, "ADMIN")
            const serviceRequestId = c.req.param("id")

            const sr = await db.serviceRequest.findUnique({ where: { id: serviceRequestId } })
            if (!sr) return fail(c, "Service request not found", 404)

            // Correct flow: document verification -> payment -> deliverables -> completed.
            // A deliverable can't be shared with the client before they've actually paid.
            const hasCompletedPayment = await db.payment.findFirst({
                where: { serviceRequestId, status: "COMPLETED" },
                select: { id: true },
            })
            if (!hasCompletedPayment) {
                return fail(c, "Cannot share a deliverable before payment is completed for this request", 409)
            }

            const body = await c.req.json()
            const { fileUrl, fileName, fileSize, mimeType, label } = body

            if (!fileUrl || !fileName) {
                return fail(c, "fileUrl and fileName are required", 400)
            }

            const deliverable = await db.serviceDeliverable.create({
                data: {
                    serviceRequestId,
                    uploadedBy: user.id,
                    fileUrl,
                    fileName,
                    fileSize: fileSize ?? null,
                    mimeType: mimeType ?? null,
                    label: label ?? null,
                },
                include: {
                    uploader: { select: { id: true, name: true, email: true } },
                },
            })

            return ok(c, deliverable, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            console.error("[Deliverables POST] Error:", e)
            return fail(c, "Internal server error", 500)
        }
    }

    // GET /service-requests/:id/deliverables — Any authenticated user (scoped to own CUSTOMER/AGENT records)
    @Route("get", "/service-requests/:id/deliverables")
    async listDeliverables(c: Ctx) {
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

            const deliverables = await db.serviceDeliverable.findMany({
                where: { serviceRequestId },
                include: {
                    uploader: { select: { id: true, name: true, email: true } },
                },
                orderBy: { createdAt: "desc" },
            })

            return ok(c, deliverables)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // DELETE /service-requests/:id/deliverables/:deliverableId — Admin only
    @Route("delete", "/service-requests/:id/deliverables/:deliverableId")
    async deleteDeliverable(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const deliverableId = c.req.param("deliverableId")

            const existing = await db.serviceDeliverable.findUnique({ where: { id: deliverableId } })
            if (!existing) return fail(c, "Deliverable not found", 404)

            await db.serviceDeliverable.delete({ where: { id: deliverableId } })
            return ok(c, { message: "Deliverable deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
