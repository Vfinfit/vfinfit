import { betterAuth, APIError } from "better-auth";
import { emailOTP, phoneNumber } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getDb } from "./db/client.js";
import { linkPendingCustomers } from "./link-pending-customer.js";
import { sendEmail, otpEmailTemplate } from "./notify/email.js";
import { sendSms } from "./notify/sms.js";
import { sendWhatsAppOtp } from "./notify/whatsapp.js";

// `ReturnType<typeof betterAuth>` (without applying it to the literal config below)
// resolves to the generic, unspecialized `Auth<BetterAuthOptions>` signature, which
// TS then refuses to accept an assignment from the more specific `Auth<{...}>` that
// `betterAuth({...this literal config...})` actually produces — two structurally
// "unrelated" instantiations of the same generic type. Deriving the singleton's type
// from this wrapper function's own inferred return type instead keeps both the
// declared type and the runtime value anchored to the exact same call expression,
// so they're always the same specific instantiation.
function createAuthInstance() {
    return betterAuth({
        baseURL: process.env.BETTER_AUTH_URL || "https://localhost:3000/api/v1/auth",
        trustedOrigins: [process.env.TRUSTED_ORIGINS || "", "http://localhost:3000"],

        // All auth requests from the browser go through the Next.js proxy
        // (finfit-frontend.vercel.app/api/v1/auth/*) which forwards them to this
        // backend and re-issues Set-Cookie on the frontend origin. This makes auth
        // appear same-origin to the browser, so cross-subdomain cookies are not
        // needed — and would break on *.vercel.app anyway because vercel.app is in
        // the Public Suffix List (browsers reject Domain=.vercel.app cookies).
        advanced: {
            crossSubDomainCookies: { enabled: false },
            defaultCookieAttributes: process.env.NODE_ENV === "production"
                ? { sameSite: "lax", secure: true, httpOnly: true }
                : { httpOnly: true },
        },

        emailAndPassword: {
            enabled: true,
            requireEmailVerification: true,
        },

        database: prismaAdapter(getDb(), {
            provider: "postgresql",
        }),

        // 1. Tell Better Auth about your custom Prisma fields
        user: {
            additionalFields: {
                role: {
                    type: "string",
                    required: false,
                    defaultValue: "CUSTOMER"
                },
                phone: {
                    type: "string",
                    required: false,
                },
                // Required by the `phoneNumber` plugin (it does not expose a field-mapping
                // option to reuse `phone`'s verification state — see plugin schema below,
                // which DOES remap `phoneNumber` itself onto the existing `phone` column).
                phoneNumberVerified: {
                    type: "boolean",
                    required: false,
                    defaultValue: false,
                }
            }
        },

        // 2. Hook into the database lifecycle
        databaseHooks: {
            user: {
                create: {
                    // better-auth's core createUser flow only has a dedicated, user-friendly
                    // error for a duplicate EMAIL — a duplicate `phone` (our own additionalField,
                    // unique at the DB level) falls through to a bare Prisma P2002 that better-auth
                    // wraps as a generic "Failed to create user", which the frontend's
                    // phone/unique/already substring check never matches. Check explicitly here so
                    // signup fails with a clear, specific message instead.
                    before: async (user) => {
                        const phone = (user as any).phone
                        if (phone) {
                            const existing = await getDb().user.findUnique({ where: { phone } })
                            if (existing) {
                                throw new APIError("BAD_REQUEST", { message: "This phone number is already registered" })
                            }
                        }
                    },
                    after: async (user) => {
                        // Whenever a new CUSTOMER signs up, provision their Customer record
                        // and auto-link any pending stubs created by an agent beforehand.
                        //
                        // NOTE (attribution timing): per masterplan/04-auth-and-otp-plan.md,
                        // attribution would ideally run only after phone verification, so we
                        // only match against verified humans/phones. The `phoneNumber` plugin
                        // *does* expose a `callbackOnVerification` hook (wired below) and we
                        // re-run `linkPendingCustomers` there against the now-verified phone.
                        // We deliberately do NOT remove this user.create.after call though:
                        // it's also responsible for provisioning a fresh `Customer` record
                        // when no pending stub exists at all, which must still happen at
                        // signup time (a user who never verifies their phone should still end
                        // up with a Customer row). So this hook stays as-is, and verification
                        // re-attribution is additive on top of it.
                        if (user.role === "CUSTOMER") {
                            const db = getDb();
                            const phone = (user as any).phone ?? null;

                            // Try to link an existing pending stub first
                            const { linked } = await linkPendingCustomers(user.id, user.email, phone);

                            if (linked === 0) {
                                // No pending stub — create a fresh Customer record
                                await db.customer.create({
                                    data: {
                                        userId: user.id,
                                        referralSource: "SELF",
                                    }
                                });
                            }
                            // If linked > 0, the stub now has userId set — no new record needed
                        }
                    }
                }
            }
        },

        plugins: [
            emailOTP({
                otpLength: 6,
                expiresIn: 300, // 5 min — left generous for a future global rate limiter to layer on top of
                disableSignUp: true, // OTP sign-in must not silently create an account for an unregistered email
                async sendVerificationOTP({ email, otp, type }) {
                    const { subject, html } = otpEmailTemplate(otp, type);
                    await sendEmail(email, subject, html);
                },
            }),
            phoneNumber({
                otpLength: 6,
                expiresIn: 300,
                // WhatsApp messaging costs less per message than SMS (including on
                // MSG91, the provider used for both), so it's tried first; SMS is the
                // fallback if WhatsApp delivery fails for any reason (no WhatsApp
                // account on that number, MSG91 WhatsApp config missing/rejected,
                // network error, etc.) so OTP delivery doesn't silently fail end-to-end.
                async sendOTP({ phoneNumber, code }) {
                    try {
                        await sendWhatsAppOtp(phoneNumber, code);
                        return;
                    } catch {
                        // WhatsApp not configured or failed — try SMS
                    }
                    try {
                        await sendSms(phoneNumber, code);
                        return;
                    } catch {
                        // SMS also not configured or failed
                    }
                    // Neither SMS channel is configured — fall back to email so the
                    // user can still complete phone verification without a messaging provider.
                    try {
                        const db = getDb();
                        const user = await db.user.findFirst({ where: { phone: phoneNumber } });
                        if (user?.email) {
                            const subject = "Your phone verification code";
                            const html = `<p>Your phone verification code is: <strong>${code}</strong></p><p>This code expires in 5 minutes.</p>`;
                            await sendEmail(user.email, subject, html);
                            return;
                        }
                    } catch {
                        // Email fallback also failed — log for dev
                    }
                    console.log(`[otp:dev] *** Phone OTP for ${phoneNumber}: ${code} ***`);
                },
                // Reuse the existing `phone` column instead of provisioning a new
                // `phoneNumber` column — confirmed via the installed plugin's schema
                // (better-auth/dist/plugins/phone-number/schema.mjs) that `schema.user.fields`
                // accepts a string remap consumed by `mergeSchema` as `fieldName`, which the
                // Prisma adapter uses as the actual DB column name.
                schema: {
                    user: {
                        fields: {
                            phoneNumber: "phone",
                        },
                    },
                },
                // Run lead/agent attribution against the now-verified phone number, per
                // masterplan/04-auth-and-otp-plan.md's "attribute only verified humans"
                // recommendation. This is additive to (not a replacement for) the
                // user.create.after hook above.
                callbackOnVerification: async ({ phoneNumber, user }) => {
                    if ((user as any).role === "CUSTOMER") {
                        await linkPendingCustomers(user.id, user.email, phoneNumber);
                    }
                },
            }),
        ],
    });
}

let authInstance: ReturnType<typeof createAuthInstance> | null = null;

function initializeAuth() {
    if (authInstance) return authInstance;
    authInstance = createAuthInstance();
    return authInstance;
}

export function getAuth() {
    return initializeAuth();
}