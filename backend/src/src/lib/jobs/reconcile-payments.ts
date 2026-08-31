import { db } from "@/lib/utils/db"

/** Finds payments stuck in a non-terminal state for too long — flags them for manual review. Intended to be invoked by a scheduled job (Vercel Cron) hitting a thin route wrapper, not called directly from request handlers. */
export async function findStuckPayments(olderThanHours = 6) {
    const cutoff = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)
    return db.payment.findMany({
        where: { status: { in: ["PENDING", "PROCESSING"] }, createdAt: { lt: cutoff } },
        select: { id: true, status: true, gatewayOrderId: true, createdAt: true, totalAmount: true },
    })
}
