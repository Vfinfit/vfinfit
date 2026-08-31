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
    const metaToken = process.env.META_WHATSAPP_CLOUD_API_TOKEN;
    const metaPhoneId = process.env.META_WHATSAPP_PHONE_NUMBER_ID || "1259403693927220";

    if (metaToken) {
        const cleanPhone = to.replace(/[^0-9]/g, "");
        const res = await fetch(`https://graph.facebook.com/v18.0/${metaPhoneId}/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${metaToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                recipient_type: "individual",
                to: cleanPhone,
                type: "text",
                text: {
                    preview_url: false,
                    body: `🔐 *FinFit Login Verification Code*\n\nYour OTP is: *${otp}*\n\nThis code expires in 5 minutes. Do not share this code with anyone.`
                }
            })
        });

        if (!res.ok) {
            const text = await res.text().catch(() => "<no body>");
            throw new Error(`Meta WhatsApp send failed: ${res.status} ${text}`);
        }
        return;
    }

    const authKey = process.env.MSG91_AUTH_KEY;
    const integratedNumber = process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER;
    const templateName = process.env.MSG91_WHATSAPP_TEMPLATE_NAME;

    if (!authKey || !integratedNumber || !templateName) {
        throw new Error("[whatsapp] not configured — META_WHATSAPP_CLOUD_API_TOKEN or MSG91 credentials missing");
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

/**
 * Send WhatsApp Invoice notification using approved Meta Cloud API template ("invoice").
 * Template Body variables: {{1}} Customer Name, {{2}} Service Name, {{3}} Amount
 * Header: PDF Document Attachment (optional)
 */
export async function sendWhatsAppInvoiceTemplate(params: {
    to: string;
    customerName: string;
    serviceName: string;
    amount: string | number;
    pdfUrl?: string;
    invoiceNumber?: string;
}): Promise<{ ok: boolean; data?: any; error?: string }> {
    let cleanPhone = params.to.replace(/[^0-9]/g, "");
    if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;

    const authKey = process.env.MSG91_AUTH_KEY || process.env.MSG91_API_KEY || "555383AVvJnIUn6a848226P1";
    const integratedNumber = process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER || "15559710155";

    // Primary Dispatch: MSG91 Approved Bulk Template
    if (authKey && integratedNumber) {
        const msg91Payload = {
            integrated_number: integratedNumber,
            content_type: "template",
            payload: {
                type: "template",
                template: {
                    name: "invoice_notification",
                    language: { code: "en", policy: "deterministic" },
                    to_and_components: [
                        {
                            to: [cleanPhone],
                            components: {
                                body_1: { type: "text", value: String(params.customerName) },
                                body_2: { type: "text", value: String(params.serviceName || "Tax & Compliance Filing") },
                                body_3: { type: "text", value: typeof params.amount === 'number' ? `₹${params.amount}` : String(params.amount) }
                            }
                        }
                    ]
                }
            }
        };

        try {
            const res = await fetch("https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    authkey: authKey,
                },
                body: JSON.stringify(msg91Payload)
            });

            const json = await res.json().catch(() => null);
            if (res.ok && json?.status !== "fail" && !json?.hasError) {
                return { ok: true, data: json };
            }
        } catch (e) {
            console.warn("[whatsapp] MSG91 dispatch failed, falling back to Meta Cloud API", e);
        }
    }

    const metaToken = process.env.META_WHATSAPP_CLOUD_API_TOKEN;
    const metaPhoneId = process.env.META_WHATSAPP_PHONE_NUMBER_ID || "1259403693927220";

    if (!metaToken) {
        return { ok: false, error: "Neither MSG91 nor Meta Cloud API is configured" };
    }

    const components: any[] = [];
    if (params.pdfUrl) {
        components.push({
            type: "header",
            parameters: [
                {
                    type: "document",
                    document: {
                        link: params.pdfUrl,
                        filename: `Invoice_${params.invoiceNumber || 'FinFit'}.pdf`
                    }
                }
            ]
        });
    }

    components.push({
        type: "body",
        parameters: [
            { type: "text", text: String(params.customerName) },
            { type: "text", text: String(params.serviceName || "Tax & Compliance Filing") },
            { type: "text", text: typeof params.amount === 'number' ? `₹${params.amount}` : String(params.amount) }
        ]
    });

    const body = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: cleanPhone,
        type: "template",
        template: {
            name: "invoice",
            language: { code: "en" },
            components
        }
    };

    try {
        const res = await fetch(`https://graph.facebook.com/v18.0/${metaPhoneId}/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${metaToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body)
        });

        const json = await res.json();
        if (!res.ok) {
            return { ok: false, error: json.error?.message || `Meta HTTP ${res.status}` };
        }
        return { ok: true, data: json };
    } catch (err: any) {
        return { ok: false, error: err.message };
    }
}

