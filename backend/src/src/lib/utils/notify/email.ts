/**
 * Minimal Resend wrapper for transactional email.
 *
 * Credentials are read only from the environment. Local environments without
 * RESEND_API_KEY log and skip delivery instead of using a bundled fallback.
 */
export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        console.warn("[email] RESEND_API_KEY not set — skipping email delivery");
        return;
    }

    const from = process.env.EMAIL_FROM || "VFinFit <support@vfinfit.com>";
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ from, to, subject, html }),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => "<no response body>");
        throw new Error(`Resend rejected the email with status ${response.status}: ${body}`);
    }
}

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

    return {
        subject: `Your VFinFit verification code: ${otp}`,
        html: `
            <p>Use the code below to ${purpose[type]}.</p>
            <p style="font-size:28px;font-weight:700;letter-spacing:4px">${otp}</p>
            <p>This code expires in 5 minutes. If you did not request it, ignore this email.</p>
        `,
    };
}
