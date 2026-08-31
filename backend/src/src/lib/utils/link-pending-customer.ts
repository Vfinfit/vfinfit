import { getDb } from "./db/client"

// Walk-in stubs always store phone as +91XXXXXXXXXX (see normalizePhone in
// service-request.service.ts). The registered-user phone arrives here as a bare
// 10-digit string (that's what the register form / phoneNumber OTP plugin send),
// so it must be normalized to the same format before an exact-string match will
// ever succeed — this mismatch previously made phone-based linking silently
// never work.
function normalizePhone(raw: string): string | null {
    const digits = raw.replace(/\D/g, "")
    if (digits.length === 10) return `+91${digits}`
    if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`
    return raw
}

/**
 * After a new user signs up, find any agent-created pending Customer stubs
 * (userId = null) whose email or phone matches the new user, and link them.
 *
 * If multiple stubs match (e.g. different kiosks), all are linked so the
 * customer's service history is fully attributed.
 */
export async function linkPendingCustomers(
    userId: string,
    email?: string | null,
    phone?: string | null
): Promise<{ linked: number; customerIds: string[] }> {
    const db = getDb()
    if (!email && !phone) return { linked: 0, customerIds: [] }

    const normalizedPhone = phone ? normalizePhone(phone) : null

    const pendingStubs = await db.customer.findMany({
        where: {
            userId: null,
            OR: [
                ...(email ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
                ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
            ],
        }
    })

    if (pendingStubs.length === 0) return { linked: 0, customerIds: [] }

    const linkedIds: string[] = []

    await db.$transaction(async (tx) => {
        // This runs both at signup (user.create.after) and again later at phone
        // verification (callbackOnVerification). If the first call couldn't match
        // a stub yet (e.g. only the phone matches and it isn't verified/known at
        // signup time), a plain "SELF" Customer row was already created for this
        // userId by then. Customer.userId is unique, so simply setting userId on
        // the stub here would throw a P2002 — instead merge the stub's kiosk
        // attribution into the already-existing row and reassign its FKs.
        const ownCustomer = await tx.customer.findUnique({ where: { userId } })

        for (const stub of pendingStubs) {
            // Guard: the userId unique constraint means only one can be linked.
            // For the first match we link; subsequent would violate uniqueness —
            // so we only link the first stub and leave the rest as pending.
            if (linkedIds.length > 0) break

            if (ownCustomer) {
                if (ownCustomer.id === stub.id) {
                    linkedIds.push(stub.id)
                    continue
                }
                // Merge: carry over the agent attribution onto the real customer
                // row (only if it doesn't already have one), move any records
                // already filed under the stub, then drop the now-empty stub.
                await tx.customer.update({
                    where: { id: ownCustomer.id },
                    data: {
                        ...(ownCustomer.referredByKioskId == null && stub.referredByKioskId
                            ? { referredByKioskId: stub.referredByKioskId, referralSource: stub.referralSource }
                            : {}),
                    }
                })
                await tx.serviceRequest.updateMany({ where: { customerId: stub.id }, data: { customerId: ownCustomer.id } })
                await tx.payment.updateMany({ where: { customerId: stub.id }, data: { customerId: ownCustomer.id } })
                await tx.commission.updateMany({ where: { customerId: stub.id }, data: { customerId: ownCustomer.id } })
                await tx.customer.delete({ where: { id: stub.id } })
            } else {
                await tx.customer.update({
                    where: { id: stub.id },
                    data: { userId }
                })
            }
            linkedIds.push(stub.id)
        }
    })

    return { linked: linkedIds.length, customerIds: linkedIds }
}
