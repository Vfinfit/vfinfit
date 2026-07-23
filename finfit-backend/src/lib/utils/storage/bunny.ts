// Bunny.net storage client — replaces the AWS S3 SDK usage that previously
// lived in src/modules/uploads/upload.service.ts. No SDK required: Bunny's
// Edge Storage API is plain HTTPS PUT/DELETE with an `AccessKey` header, and
// reads are served through a Pull Zone CDN (optionally with token auth for
// private files). See masterplan/05-bunny-storage-plan.md for the full spec
// this implementation follows.
import crypto from "crypto"

function storageBase(): string {
    const host = process.env.BUNNY_STORAGE_HOST
    const zone = process.env.BUNNY_STORAGE_ZONE
    return `https://${host}/${zone}`
}

function storageKey(): string {
    return process.env.BUNNY_STORAGE_PASSWORD || ""
}

/** Uploads (or overwrites) an object in the Bunny Storage Zone at `path`. */
export async function putObject(path: string, body: Buffer, contentType: string): Promise<void> {
    const res = await fetch(`${storageBase()}/${path}`, {
        method: "PUT",
        headers: {
            AccessKey: storageKey(),
            "Content-Type": contentType,
        },
        body,
    } as RequestInit)

    if (!res.ok) {
        throw new Error(`Bunny PUT ${path} failed: ${res.status} ${res.statusText}`)
    }
}

/** Deletes an object from the Bunny Storage Zone. A 404 (already gone) is treated as success. */
export async function deleteObject(path: string): Promise<void> {
    const res = await fetch(`${storageBase()}/${path}`, {
        method: "DELETE",
        headers: { AccessKey: storageKey() },
    })

    if (!res.ok && res.status !== 404) {
        throw new Error(`Bunny DELETE ${path} failed: ${res.status} ${res.statusText}`)
    }
}

/**
 * Builds a Bunny Pull Zone CDN URL with token authentication for private
 * file access. Per masterplan/05-bunny-storage-plan.md:
 *   hashInput = authKey + "/" + path + expires
 *   token = base64url(sha256(hashInput))
 *
 * NOTE: verify this exact hashing/ordering against Bunny's current "URL
 * Token Authentication" documentation before relying on this in production —
 * this implementation follows the master plan's documented approach exactly
 * but has not been verified against live Bunny docs.
 */
export function signedUrl(path: string, expiresInSec = 3600): string {
    const expires = Math.floor(Date.now() / 1000) + expiresInSec
    const authKey = process.env.BUNNY_CDN_TOKEN_KEY || ""
    const hashInput = authKey + `/${path}` + expires
    const token = crypto
        .createHash("sha256")
        .update(hashInput)
        .digest("base64")
        .replace(/\n/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=/g, "")

    return `https://${process.env.BUNNY_PULLZONE}.b-cdn.net/${path}?token=${token}&expires=${expires}`
}
