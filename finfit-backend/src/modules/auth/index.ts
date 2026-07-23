import type { FastifyInstance } from "fastify"
import { getAuth } from "@/lib/utils/auth"

export function setupAuth(app: FastifyInstance) {
    console.log("Setting up auth routes...")
    const apiPrefix = process.env.API_VER_PATH || "/api/v1"

    app.register(async (instance) => {
        // Raw passthrough for this route only — do NOT let Fastify pre-parse the
        // body, better-auth needs to read the raw bytes via the web Request API.
        // We must register explicit parsers for both "application/json" and "*":
        // the parent scope has a built-in JSON parser that takes priority over "*",
        // so without the explicit "application/json" override here, JSON bodies
        // would arrive as objects (not Buffers) and the Buffer.length check below
        // would silently evaluate to undefined → better-auth sees no body.
        const rawBufferParser = (_req: any, payload: any, done: any) => done(null, payload)
        instance.addContentTypeParser("application/json", { parseAs: "buffer" }, rawBufferParser)
        instance.addContentTypeParser("*", { parseAs: "buffer" }, rawBufferParser)

        instance.all(`${apiPrefix}/auth/*`, async (request, reply) => {
            const protocol = (request.headers["x-forwarded-proto"] as string) || request.protocol
            const host = request.headers.host
            const url = `${protocol}://${host}${request.url}`

            const headers = new Headers()
            for (const [key, value] of Object.entries(request.headers)) {
                if (value === undefined) continue
                if (Array.isArray(value)) {
                    for (const v of value) headers.append(key, v)
                } else {
                    headers.append(key, value)
                }
            }

            const init: RequestInit = { method: request.method, headers }
            const buf = request.body as Buffer | undefined
            if (buf && buf.length > 0 && request.method !== "GET" && request.method !== "HEAD") {
                // Buffer is structurally a Uint8Array, but undici's BodyInit type
                // wants an actual Uint8Array — wrap it rather than assign directly.
                init.body = new Uint8Array(buf)
            }

            const webReq = new Request(url, init)
            // getAuth() is a lazily-initialized singleton that is never actually
            // null by the time it returns — see the same note in auth-middleware.ts.
            const webRes = await getAuth()!.handler(webReq)

            reply.code(webRes.status)
            webRes.headers.forEach((v, k) => reply.header(k, v))

            const bodyBuf = Buffer.from(await webRes.arrayBuffer())
            return reply.send(bodyBuf)
        })
    })
}
