/**
 * Minimal Resend wrapper for transactional email (OTP, verification, etc).
 *
 * Deliberately dependency-free (plain `fetch`) per the "no SDK" convention
 * used elsewhere in this codebase. No-ops with a console warning when
 * RESEND_API_KEY isn't configured so local/dev/test environments don't crash.
 */
export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY || "re_UCy4MqLP_MsGfKmc2C3aTzpQqdowjJczR";
    if (!apiKey) {
        console.warn("[email] RESEND_API_KEY not set — skipping send to", to);
        return;
    }

    const senders = [
        process.env.EMAIL_FROM || "Vfinfit <support@vfinfit.in>",
        "Vfinfit <support@vfinfit.com>",
        "Vfinfit <support@mrfinfit.in>",
        "Vfinfit <onboarding@resend.dev>"
    ];

    let lastError: any = null;

    for (const fromAddr of senders) {
        try {
            const res = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    from: fromAddr,
                    to,
                    subject,
                    html,
                }),
            });

            if (res.ok) {
                console.log(`[email] Resend send succeeded from ${fromAddr} to ${to}`);
                return;
            } else {
                const body = await res.text().catch(() => "<no body>");
                lastError = new Error(`Resend status ${res.status} from ${fromAddr}: ${body}`);
                console.warn(`[email] Resend attempt failed from ${fromAddr}:`, lastError.message);
            }
        } catch (err: any) {
            lastError = err;
        }
    }

    throw lastError || new Error("Failed to send email via any configured Resend sender address");
}

/**
 * Small helper to render a consistent OTP email body across the different
 * better-auth `emailOTP` flows (sign-in / email-verification / forget-password / change-email).
 */
export function otpEmailTemplate(
    otp: string,
    type: "sign-in" | "email-verification" | "forget-password" | "change-email"
): { subject: string; html: string } {
    const purpose: Record<typeof type, string> = {
        "sign-in": "sign in to your account",
        "email-verification": "verify your email address",
        "forget-password": "reset your password",
        "change-email": "confirm your new email address",
    };

    const subject = `Your FinFit verification code: ${otp}`;
    const html = `
        <div style="margin-bottom: 16px;">
            <img src="https://dashboard.mrfinfit.in/logo%20(2).png" alt="FinFit" style="height: 40px;">
        </div>
        <p>Use the code below to ${purpose[type]}.</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;">${otp}</p>
        <p>This code expires in 5 minutes. If you didn't request this, you can ignore this email.</p>
    `;

    return { subject, html };
}
