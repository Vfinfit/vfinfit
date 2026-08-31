import type { FastifyReply, FastifyRequest } from "fastify"

/**
 * Wraps a Fastify (request, reply) pair behind the same `c.req.*` / `c.json()`
 * shape the 24 service classes already call (ported from Hono). The goal is a
 * near-zero diff when porting each service in Wave 1 — only the import and the
 * parameter type annotation change; every `c.req.json()`, `c.req.param(...)`,
 * `ok(c, ...)` call site stays byte-identical.
 *
 * `req.raw` is intentionally NOT exposed here — the only two call sites that
 * needed it (the better-auth mount and `getSession`) are Wave-0-owned and talk
 * to the Fastify request directly instead of going through this shim.
 */
export class Ctx {
    readonly req: {
        param: (name: string) => string
        query: (name: string) => string | undefined
        json: <T = any>() => Promise<T>
        header: (name: string) => string | undefined
        parseBody: () => Promise<Record<string, any>>
    }

    constructor(
        private readonly request: FastifyRequest,
        private readonly reply: FastifyReply,
    ) {
        this.req = {
            param: (name) => (this.request.params as Record<string, string>)[name],
            query: (name) => {
                const v = (this.request.query as Record<string, unknown>)?.[name]
                return Array.isArray(v) ? v[0] : (v as string | undefined)
            },
            json: async <T = any>() => ((this.request.body ?? {}) as T),
            header: (name) => this.request.headers[name.toLowerCase()] as string | undefined,
            // application/x-www-form-urlencoded is parsed by @fastify/formbody (app.ts)
            // into request.body, same as JSON. Multipart (uploads) bypasses this — Wave 2
            // reads `@fastify/multipart` directly off the raw Fastify request (see `raw`).
            parseBody: async () => (this.request.body ?? {}) as Record<string, any>,
        }
    }

    /** Plain headers object (lowercased keys) — used by auth-middleware to build a Headers instance. */
    rawHeaders(): Record<string, string | string[] | undefined> {
        return this.request.headers as Record<string, string | string[] | undefined>
    }

    /** Escape hatch to the underlying Fastify primitives for ports that need native APIs (e.g. multipart). */
    get raw() {
        return { request: this.request, reply: this.reply }
    }

    json(data: unknown, status = 200) {
        this.reply.code(status)
        return data // Fastify serializes the handler's return value
    }

    redirect(url: string, status: 301 | 302 = 302) {
        this.reply.code(status).header("Location", url)
        return this.reply.send()
    }

    header(name: string, value: string) {
        this.reply.header(name, value)
        return this
    }
}
