import * as Sentry from "@sentry/node"

let initialized = false

export function initSentry() {
    if (initialized) return
    const dsn = process.env.SENTRY_DSN
    if (!dsn) {
        console.warn("[sentry] SENTRY_DSN not set — error tracking disabled")
        return
    }
    Sentry.init({ dsn, tracesSampleRate: 0.1 })
    initialized = true
}

export function captureException(error: unknown, context?: Record<string, unknown>) {
    if (!initialized) return
    Sentry.captureException(error, { extra: context })
}
