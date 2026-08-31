/**
 * Minimal MSG91 OTP wrapper for SMS delivery.
 *
 * Uses MSG91's OTP API (https://control.msg91.com/api/v5/otp) via plain
 * `fetch`, no SDK. No-ops with a console warning when MSG91_AUTH_KEY isn't
 * configured so local/dev/test environments don't crash or attempt a real
 * network call.
 *
 * Env vars (per masterplan/04-auth-and-otp-plan.md):
 *   MSG91_AUTH_KEY          — auth key for the MSG91 account
 *   MSG91_SENDER_ID         — DLT-approved sender id
 *   MSG91_OTP_TEMPLATE_ID   — DLT-approved OTP template id
 */
export async function sendSms(to: string, otp: string): Promise<void> {
    const authKey = process.env.MSG91_AUTH_KEY;
    if (!authKey) {
        throw new Error("[sms] MSG91_AUTH_KEY not set");
    }

    const templateId = process.env.MSG91_OTP_TEMPLATE_ID;
    const senderId = process.env.MSG91_SENDER_ID;

    const params = new URLSearchParams({
        authkey: authKey,
        mobile: normalizeMobile(to),
        otp,
        ...(templateId ? { template_id: templateId } : {}),
        ...(senderId ? { sender: senderId } : {}),
    });

    const res = await fetch(`https://control.msg91.com/api/v5/otp?${params.toString()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
    });

    if (!res.ok) {
        const body = await res.text().catch(() => "<no body>");
        throw new Error(`MSG91 send failed: ${res.status} ${body}`);
    }

    const json: any = await res.json().catch(() => null);
    if (json && json.type === "error") {
        throw new Error(`MSG91 send failed: ${JSON.stringify(json)}`);
    }
}

/** MSG91 expects a country-code-prefixed mobile number with no leading "+". */
function normalizeMobile(phone: string): string {
    return phone.replace(/^\+/, "");
}
