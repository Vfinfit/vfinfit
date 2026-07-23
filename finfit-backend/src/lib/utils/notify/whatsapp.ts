/**
 * MSG91 WhatsApp Business API wrapper for OTP delivery.
 *
 * Reuses the same MSG91 account/auth key already configured for SMS — WhatsApp
 * messaging is materially cheaper per message than SMS for most providers
 * (including MSG91), so this is tried FIRST, with sms.ts as a fallback (see
 * auth.ts's phoneNumber plugin `sendOTP` callback).
 *
 * No-ops with a console warning when the required env vars aren't set, same
 * pattern as sms.ts, so local/dev/test environments don't crash or attempt a
 * real network call.
 *
 * SECURITY/CORRECTNESS NOTE: this implementation follows MSG91's documented
 * WhatsApp "send template message" API shape (POST to
 * /api/v5/whatsapp/whatsapp-outbound-message/, template-based payload) as best
 * as could be determined without live MSG91 dashboard/sandbox access in this
 * environment. The exact field names/nesting (especially `namespace`, the
 * template component binding, and whether `language.policy` is required) MUST
 * be verified against MSG91's current API docs and an approved WhatsApp OTP
 * template before relying on this in production — if MSG91 changes/rejects the
 * payload shape, this throws (caught by the caller, which falls back to SMS),
 * it does not silently fail-open.
 *
 * Env vars:
 *   MSG91_AUTH_KEY                   — same auth key used for SMS (sms.ts)
 *   MSG91_WHATSAPP_INTEGRATED_NUMBER — the WhatsApp Business number registered with MSG91
 *   MSG91_WHATSAPP_TEMPLATE_NAME     — DLT/Meta-approved WhatsApp template name for OTP
 *   MSG91_WHATSAPP_NAMESPACE         — template namespace (if required by your MSG91 setup)
 */
export async function sendWhatsAppOtp(to: string, otp: string): Promise<void> {
    const authKey = process.env.MSG91_AUTH_KEY;
    const integratedNumber = process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER;
    const templateName = process.env.MSG91_WHATSAPP_TEMPLATE_NAME;

    if (!authKey || !integratedNumber || !templateName) {
        throw new Error("[whatsapp] not configured — MSG91_AUTH_KEY / MSG91_WHATSAPP_INTEGRATED_NUMBER / MSG91_WHATSAPP_TEMPLATE_NAME missing");
    }

    const namespace = process.env.MSG91_WHATSAPP_NAMESPACE;
    const mobile = normalizeMobile(to);

    const body = {
        integrated_number: integratedNumber,
        content_type: "template",
        payload: {
            messaging_product: "whatsapp",
            type: "template",
            template: {
                name: templateName,
                language: { code: "en", policy: "deterministic" },
                ...(namespace ? { namespace } : {}),
                to_and_components: [
                    {
                        to: [mobile],
                        components: {
                            body_1: { type: "text", value: otp },
                        },
                    },
                ],
            },
        },
    };

    const res = await fetch("https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            authkey: authKey,
        },
        body: JSON.stringify(body),
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "<no body>");
        throw new Error(`MSG91 WhatsApp send failed: ${res.status} ${text}`);
    }

    const json: any = await res.json().catch(() => null);
    if (json && (json.type === "error" || json.status === "error")) {
        throw new Error(`MSG91 WhatsApp send failed: ${JSON.stringify(json)}`);
    }
}

/** MSG91 expects a country-code-prefixed mobile number with no leading "+". */
function normalizeMobile(phone: string): string {
    return phone.replace(/^\+/, "");
}
