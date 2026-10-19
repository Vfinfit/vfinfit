import { createClient, SupabaseClient } from "@supabase/supabase-js";

// ─────────────────────────────────────────────────────────────
// Supabase Auth — replaces better-auth singleton.
//
// The Supabase client is initialised lazily (once) from env vars.
// Two clients are exposed:
//   • `getSupabaseAdmin()` — service-role client for webhook validation,
//     user lookups, and admin actions (never exposed to the browser).
//   • `verifyToken(jwt)` — validates an access-token sent from the
//     frontend via `Authorization: Bearer <jwt>`.
// ─────────────────────────────────────────────────────────────

let adminClient: SupabaseClient | null = null;

function initializeSupabase(): SupabaseClient {
    if (adminClient) return adminClient;

    const url = process.env.SUPABASE_URL;
    const serviceKey =
        process.env.SUPABASE_SECRET_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_SERVICE_KEY;

    if (!url || !serviceKey) {
        throw new Error(
            "SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) must be set in the environment."
        );
    }

    adminClient = createClient(url, serviceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });

    return adminClient;
}

export function getSupabaseAdmin(): SupabaseClient {
    return initializeSupabase();
}

/**
 * Verify a Supabase JWT and return the authenticated user.
 * Returns `null` if the token is invalid or expired.
 */
export async function verifyToken(jwt: string) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(jwt);
    if (error || !data?.user) return null;
    return data.user;
}