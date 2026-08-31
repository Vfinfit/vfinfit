import { getDb } from "./db/client"

export async function matchLeadToCustomer(
    userId: string,
    email?: string | null,
    phone?: string | null
): Promise<{ matched: boolean; leadId?: string; kioskId?: string }> {
    const db = getDb()
    if (!email && !phone) return { matched: false }

    const lead = await db.lead.findFirst({
        where: {
            status: "PENDING",
            AND: [
                {
                    OR: [
                        ...(email ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
                        ...(phone ? [{ phone }] : []),
                    ]
                },
                {
                    OR: [
                        { expiresAt: null },
                        { expiresAt: { gte: new Date() } }
                    ]
                }
            ]
        }
    })

    if (!lead) return { matched: false }

    await db.$transaction(async (tx) => {
        await tx.lead.update({
            where: { id: lead.id },
            data: { status: "CLAIMED", claimedAt: new Date() }
        })
        // NOTE: Customer has no `leadId` field/relation — attribution is carried
        // entirely by `referredByKioskId` + `referralSource`. The Lead record
        // itself just tracks status/claimedAt for the (deprecated) Lead CRM flow.
        // `updateMany` is used instead of `update` because the Customer row may
        // not exist yet at match time (e.g. called before signup provisioning).
        await tx.customer.updateMany({
            where: { userId },
            data: {
                referredByKioskId: lead.kioskId,
                referralSource: "AGENT"
            }
        })
    })

    return { matched: true, leadId: lead.id, kioskId: lead.kioskId }
}
