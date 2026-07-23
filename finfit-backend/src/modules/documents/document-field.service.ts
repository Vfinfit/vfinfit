import { Route } from "@/lib/framework/decorators/route"
import { Service } from "@/lib/framework/decorators/service"
import { db } from "@/lib/utils/db"
import { ok, fail } from "@/lib/utils/response"
import { requireAuth, requireRole, isAuthError } from "@/lib/utils/auth-middleware"
import type { Ctx } from "@/lib/framework/ctx"
import { z } from "zod"

const FieldTypeEnum = z.enum(["TEXT", "TEXTAREA", "NUMBER", "DATE", "PHONE", "EMAIL", "SELECT", "RADIO", "CHECKBOX", "PHOTO", "FILE"])

const AddFieldSchema = z.object({
    name: z.string().min(1),
    label: z.string().min(1),
    fieldType: FieldTypeEnum,
    required: z.boolean().optional(),
    order: z.number().optional(),
    placeholder: z.string().optional(),
    helpText: z.string().optional(),
    options: z.any().optional(),
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
    maxFileSizeMb: z.number().optional(),
    allowedMimeTypes: z.array(z.string()).optional(),
})

const UpdateFieldSchema = z.object({
    name: z.string().min(1).optional(),
    label: z.string().min(1).optional(),
    fieldType: FieldTypeEnum.optional(),
    required: z.boolean().optional(),
    order: z.number().optional(),
    placeholder: z.string().optional(),
    helpText: z.string().optional(),
    options: z.any().optional(),
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
    maxFileSizeMb: z.number().optional(),
    allowedMimeTypes: z.array(z.string()).optional(),
})

const ReorderFieldsSchema = z.object({
    orderedIds: z.array(z.string().min(1)).min(1),
})

@Service()
export class DocumentFieldService {

    // 37. POST /document-types/:id/fields — Admin
    @Route("post", "/document-types/:id/fields")
    async addField(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const documentTypeId = c.req.param("id")
            const docType = await db.documentType.findUnique({ where: { id: documentTypeId } })
            if (!docType) return fail(c, "Document type not found", 404)
            const body = await c.req.json()
            const parsed = AddFieldSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, label, fieldType, required, order, placeholder, helpText, options, minLength, maxLength, pattern, maxFileSizeMb, allowedMimeTypes } = parsed.data

            const field = await db.documentField.create({
                data: {
                    documentTypeId,
                    name, label, fieldType, required: required ?? true,
                    order: order ?? 0, placeholder, helpText, options,
                    minLength, maxLength, pattern, maxFileSizeMb,
                    allowedMimeTypes: allowedMimeTypes ?? []
                }
            })
            return ok(c, field, 201)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 38. GET /document-types/:id/fields — Any
    @Route("get", "/document-types/:id/fields")
    async listFields(c: Ctx) {
        try {
            await requireAuth(c)
            const documentTypeId = c.req.param("id")
            const fields = await db.documentField.findMany({
                where: { documentTypeId },
                orderBy: { order: "asc" }
            })
            return ok(c, fields)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 39. GET /document-fields/:id — Admin
    @Route("get", "/document-fields/:id")
    async getFieldById(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const field = await db.documentField.findUnique({ where: { id } })
            if (!field) return fail(c, "Field not found", 404)
            return ok(c, field)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 40. PUT /document-fields/:id — Admin
    @Route("put", "/document-fields/:id")
    async updateField(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.documentField.findUnique({ where: { id } })
            if (!existing) return fail(c, "Field not found", 404)
            const body = await c.req.json()
            const parsed = UpdateFieldSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { name, label, fieldType, required, order, placeholder, helpText, options, minLength, maxLength, pattern, maxFileSizeMb, allowedMimeTypes } = parsed.data
            const updated = await db.documentField.update({
                where: { id },
                data: {
                    ...(name && { name }), ...(label && { label }), ...(fieldType && { fieldType }),
                    ...(required !== undefined && { required }), ...(order !== undefined && { order }),
                    ...(placeholder !== undefined && { placeholder }), ...(helpText !== undefined && { helpText }),
                    ...(options !== undefined && { options }), ...(minLength !== undefined && { minLength }),
                    ...(maxLength !== undefined && { maxLength }), ...(pattern !== undefined && { pattern }),
                    ...(maxFileSizeMb !== undefined && { maxFileSizeMb }),
                    ...(allowedMimeTypes !== undefined && { allowedMimeTypes }),
                }
            })
            return ok(c, updated)
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 41. DELETE /document-fields/:id — Admin
    @Route("delete", "/document-fields/:id")
    async deleteField(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const id = c.req.param("id")
            const existing = await db.documentField.findUnique({ where: { id } })
            if (!existing) return fail(c, "Field not found", 404)
            await db.documentField.delete({ where: { id } })
            return ok(c, { message: "Field deleted" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }

    // 42. PUT /document-types/:id/fields/reorder — Admin
    @Route("put", "/document-types/:id/fields/reorder")
    async reorderFields(c: Ctx) {
        try {
            await requireRole(c, "ADMIN")
            const documentTypeId = c.req.param("id")
            const body = await c.req.json()
            const parsed = ReorderFieldsSchema.safeParse(body)
            if (!parsed.success) return fail(c, parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "), 422)
            const { orderedIds } = parsed.data

            await db.$transaction(
                orderedIds.map((fieldId, index) =>
                    db.documentField.update({ where: { id: fieldId, documentTypeId }, data: { order: index } })
                )
            )
            return ok(c, { message: "Fields reordered" })
        } catch (e) {
            if (isAuthError(e)) return e.response
            return fail(c, "Internal server error", 500)
        }
    }
}
