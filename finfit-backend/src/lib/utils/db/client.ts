import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../../../../prisma/generated/prisma";

const globalForPrisma = globalThis as unknown as {
    prisma?: PrismaClient
};

// On serverless (Vercel), a warm Lambda/container reuses module scope across
// invocations. We MUST cache the client on globalThis in EVERY environment —
// not just non-production — or every invocation in a warm container risks
// opening a fresh pg.Pool, exhausting the database's connection limit.
//
// DATABASE_URL must point at a POOLED connection string (PgBouncer / Supabase
// pooler / Neon pooled endpoint, transaction mode). Keep this pool tiny per
// instance — the pooler in front of Postgres handles fan-out, not us.
function initializeDb(): PrismaClient {
    if (globalForPrisma.prisma) return globalForPrisma.prisma;

    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        throw new Error("DATABASE_URL is not defined in the environment variables. Ensure your .env file is loaded.");
    }

    const pool = new Pool({ connectionString, max: 3 });
    const adapter = new PrismaPg(pool);

    const client = new PrismaClient({
        adapter,
        log: ["error", "warn"]
    });

    globalForPrisma.prisma = client;
    return client;
}

export function getDb(): PrismaClient {
    return initializeDb();
}

// ESM-compatible lazy `db` export — delegates every operation to initializeDb()
// so `import { db }` works correctly even though the client is initialized lazily.
export const db: PrismaClient = new Proxy({} as PrismaClient, {
    get(_target, prop) {
        return (initializeDb() as any)[prop];
    }
});