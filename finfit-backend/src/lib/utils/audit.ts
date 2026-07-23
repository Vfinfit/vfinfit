// Writes AuditLog rows. Call `audit()` INSIDE the same Prisma transaction as the
// change it records, so the audit entry commits atomically with the action.
import type { Prisma } from "../../../prisma/generated/prisma"

const SENSITIVE_KEYS = [
    "password", "otp", "code", "token", "secret", "salt", "hash",
    "accessToken", "refreshToken", "idToken", "cardNumber", "cvv",
    "aadhaar", "aadhaarNumber", "payuAccountNumber", "payuIfsc", "payuVpa",
]

function redact(value: unknown, depth = 0): unknown {
    if (depth > 5 || value === null || value === undefined) return value
    if (Array.isArray(value)) return value.map(v => redact(v, depth + 1))
    if (typeof value === "object") {
        const out: Record<string, unknown> = {}
        for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
            if (SENSITIVE_KEYS.some(s => k.toLowerCase().includes(s.toLowerCase()))) {
                out[k] = "[REDACTED]"
            } else {
                out[k] = redact(v, depth + 1)
            }
        }
        return out
    }
    return value
}

export interface AuditEntry {
    actorId?: string | null
    actorRole?: string | null
    action: string // e.g. "PAYMENT_COMPLETED", "COMMISSION_CANCELLED"
    entity: string // e.g. "Payment", "ServiceRequest", "User"
    entityId: string
    before?: unknown
    after?: unknown
    metadata?: unknown
}

/** Writes an AuditLog row. Call this INSIDE the same `tx` as the change being recorded. */
export async function audit(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void> {
    await tx.auditLog.create({
        data: {
            actorId: entry.actorId ?? null,
            actorRole: entry.actorRole ?? null,
            action: entry.action,
            entity: entry.entity,
            entityId: entry.entityId,
            before: redact(entry.before) as Prisma.InputJsonValue,
            after: redact(entry.after) as Prisma.InputJsonValue,
            metadata: redact(entry.metadata) as Prisma.InputJsonValue,
        },
    })
}
