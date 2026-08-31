// Thin Zod-to-Fastify-preHandler adapter: validates request body/query against a
// Zod schema and sends a 422 on failure, instead of ad-hoc per-handler checks.
import type { FastifyRequest, FastifyReply } from "fastify"
import type { ZodType } from "zod"

/** Fastify preHandler: validates request.body against `schema`, replacing it with the parsed/coerced result. Sends 422 on failure. */
export function validateBody<T>(schema: ZodType<T>) {
    return async (request: FastifyRequest, reply: FastifyReply) => {
        const result = schema.safeParse(request.body)
        if (!result.success) {
            reply.code(422).send({
                success: false,
                error: result.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "),
            })
            return
        }
        request.body = result.data
    }
}

/** Same as validateBody but for query params. */
export function validateQuery<T>(schema: ZodType<T>) {
    return async (request: FastifyRequest, reply: FastifyReply) => {
        const result = schema.safeParse(request.query)
        if (!result.success) {
            reply.code(422).send({
                success: false,
                error: result.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "),
            })
            return
        }
        request.query = result.data as any
    }
}
