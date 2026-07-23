import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const CreateDocumentTypeSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
})

const UpdateDocumentTypeSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
})

@Service()
export class DocumentTypeService {

    // 32. POST /document-types — Admin
    @Route("post", "/document-types")
    async createDocumentType(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const body = await c.req.json()
            const parsed = CreateDocumentTypeSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, description } = parsed.data
            const docType = await db.documentType.create({ data: { name, description } })
            return ok(c, docType, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 33. GET /document-types — Admin
    @Route("get", "/document-types")
    async listDocumentTypes(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const search = c.req.query("search")
            const where: any = {}
            if (search) where.name = { contains: search, mode: "insensitive" }
            const docTypes = await db.documentType.findMany({ where, orderBy: { name: "asc" } })
            return ok(c, docTypes)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 34. GET /document-types/:id — Admin
    @Route("get", "/document-types/:id")
    async getDocumentTypeById(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const docType = await db.documentType.findUnique({ where: { id }, include: { fields: { orderBy: { order: "asc" } } } })
            if (!docType) return fail(c, "Document type not found", 404)
            return ok(c, docType)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 35. PUT /document-types/:id — Admin
    @Route("put", "/document-types/:id")
    async updateDocumentType(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.documentType.findUnique({ where: { id } })
            if (!existing) return fail(c, "Document type not found", 404)
            const body = await c.req.json()
            const parsed = UpdateDocumentTypeSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, description } = parsed.data
            const updated = await db.documentType.update({
                where: { id },
                data: { ...(name && { name }), ...(description !== undefined && { description }) }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 36. DELETE /document-types/:id — Admin
    @Route("delete", "/document-types/:id")
    async deleteDocumentType(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.documentType.findUnique({ where: { id } })
            if (!existing) return fail(c, "Document type not found", 404)
            await db.documentType.delete({ where: { id } })
            return ok(c, { message: "Document type deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
