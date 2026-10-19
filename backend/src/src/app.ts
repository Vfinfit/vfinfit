import "dotenv/config"
import Fastify, { type FastifyError } from "fastify"
import cors from "@fastify/cors"
import multipart from "@fastify/multipart"
import formbody from "@fastify/formbody"
import { setupAuth } from "./modules/auth"
import { resolveServices } from "./lib/framework/resolver"
import { getSupabaseAdmin } from "./lib/utils/auth"
import { initSentry, captureException } from "./lib/utils/sentry"
import { validateEnv } from "./lib/config/env"
import "./load-services"

export function buildApp() {
    validateEnv()
    initSentry()

    const app = Fastify({
        logger: {
            redact: {
                paths: [
                    "req.headers.authorization", "req.headers.cookie",
                    "*.password", "*.otp", "*.code", "*.token", "*.secret", "*.salt", "*.hash",
                    "*.accessToken", "*.refreshToken", "*.idToken",
                    "*.cardNumber", "*.cvv", "*.aadhaar", "*.aadhaarNumber",
                    "*.payuAccountNumber", "*.payuIfsc", "*.payuVpa",
                ],
                censor: "[REDACTED]",
            },
        },
    })

    const allowlist = (process.env.TRUSTED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean)
    app.register(cors, {
        origin: (origin, cb) => {
            if (!origin || allowlist.includes(origin)) return cb(null, true)
            cb(new Error("Not allowed by CORS"), false)
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
    const maxUploadBytes = (Number(process.env.MAX_UPLOAD_MB) || 15) * 1024 * 1024
    app.register(multipart, { limits: { fileSize: maxUploadBytes } })
    app.register(formbody) // parses application/x-www-form-urlencoded into request.body (PayU callback/webhook need this — a later wave owns those handlers, but the parser must be registered here)

    app.setErrorHandler((error: FastifyError, request, reply) => {
        request.log.error(error)
        try {
            captureException(error, { requestId: request.id, url: request.url })
        } catch {
            // best-effort — never let error tracking break the error response
        }
        reply.code(error.statusCode ?? 500).send({ success: false, error: "Internal server error", requestId: request.id })
    })

    // Initialize Supabase admin client eagerly so SUPABASE_URL/env issues surface at boot, not on first request.
    getSupabaseAdmin()
    setupAuth(app)
    resolveServices(app)

    return app
}
