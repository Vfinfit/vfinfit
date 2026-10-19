/**
 * One-off script to create an ADMIN user in Supabase Auth + sync to the
 * Prisma `user` table via Supabase REST.
 *
 * Run from the backend/src directory:
 *   node prisma/create-admin.mjs
 */

import { readFileSync } from "fs";

// ── Load env from .env.local ─────────────────────────────────────────────────
const envText = readFileSync(new URL("../.env.seed", import.meta.url), "utf8");
const env = Object.fromEntries(
  envText
    .split("\n")
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => {
      const idx = l.indexOf("=");
      const key = l.slice(0, idx);
      let val = l.slice(idx + 1).trim();
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
      return [key, val];
    })
);

const SUPABASE_URL = env.SUPABASE_URL?.replace(/\/+$/, "");
const SERVICE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY missing in environment");
}

// ── Admin credentials ────────────────────────────────────────────────────────
const ADMIN_EMAIL = env.ADMIN_EMAIL;
const ADMIN_PASSWORD = env.ADMIN_PASSWORD;
const ADMIN_NAME = env.ADMIN_NAME || "VFinFit Admin";
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be supplied through the ignored .env.seed file");
}

// ── Helper: call Supabase Admin Auth API ─────────────────────────────────────
async function authAdmin(method, path, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/${path}`, {
    method,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text().catch(() => "");
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`Auth Admin ${method} ${path} → ${res.status}: ${text.slice(0, 400)}`);
  return json;
}

// ── Helper: call Supabase REST (PostgREST) ───────────────────────────────────
async function sb(method, table, { body, query } = {}) {
  const url = `${SUPABASE_URL}/rest/v1/${table}${query ? `?${query}` : ""}`;
  const res = await fetch(url, {
    method,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation,resolution=merge-duplicates",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) throw new Error(`${method} ${table} → ${res.status}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : null;
}

async function main() {
  const now = new Date().toISOString();

  // ── 1. Create user in Supabase Auth ─────────────────────────────────────────
  console.log(`\nCreating Supabase Auth user: ${ADMIN_EMAIL} …`);
  let authUser;
  try {
    authUser = await authAdmin("POST", "users", {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,          // skip email verification
      user_metadata: { name: ADMIN_NAME },
      app_metadata: { role: "ADMIN" },
    });
    console.log(`  ✓ Auth user created  id=${authUser.id}`);
  } catch (err) {
    if (err.message.includes("already been registered") || err.message.includes("already exists")) {
      console.log("  ⚠  Auth user already exists — fetching existing user…");
      // List users and find by email
      const { users } = await authAdmin("GET", `users?page=1&per_page=1000`);
      authUser = users?.find((u) => u.email === ADMIN_EMAIL);
      if (!authUser) throw new Error("Could not find existing auth user");
      console.log(`  ✓ Found existing auth user  id=${authUser.id}`);
    } else {
      throw err;
    }
  }

  const userId = authUser.id;

  // ── 2. Upsert into Prisma `user` table with role = ADMIN ─────────────────────
  console.log(`\nUpserting user record in DB with role=ADMIN …`);
  await sb("POST", "user", {
    body: {
      id: userId,
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      role: "ADMIN",
      emailVerified: true,
      phoneNumberVerified: false,
      createdAt: now,
      updatedAt: now,
    },
  });
  console.log("  ✓ user row upserted with role=ADMIN");

  // ── Done ─────────────────────────────────────────────────────────────────────
  console.log("\n╔══════════════════════════════════════╗");
  console.log("║        ADMIN ACCOUNT CREATED         ║");
  console.log("╠══════════════════════════════════════╣");
  console.log(`║  Email    : ${ADMIN_EMAIL.padEnd(26)}║`);
  console.log("║  Password : stored in ignored env   ║");
  console.log(`║  Role     : ADMIN                    ║`);
  console.log(`║  User ID  : ${userId.slice(0, 26)}║`);
  console.log("╚══════════════════════════════════════╝\n");
}

main().catch((e) => {
  console.error("\n✗ FAILED:", e.message);
  process.exit(1);
});
