// One-off dummy-data seed for manually testing dashboard functionality.
// Uses Supabase's PostgREST API directly (service_role key) instead of
// Prisma, since only SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are available
// here (DATABASE_URL is a Vercel "Sensitive" var and can't be exported).
//
// Run: node prisma/seed-dummy-rest.mjs   (from apps/backend)
//
// NOT idempotent for most sections (plain inserts) — safe to run once. The
// customer section IS guarded: real-email customers are only created if no
// row with that email already exists, so re-running won't duplicate them.

import { readFileSync } from "fs";
import { randomUUID } from "crypto";

const envText = readFileSync(new URL("../.env.seed", import.meta.url), "utf8");
const env = Object.fromEntries(
    envText.split("\n").filter(l => /^[A-Z_]+=/.test(l)).map(l => {
        const idx = l.indexOf("=");
        const key = l.slice(0, idx);
        let val = l.slice(idx + 1).trim();
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
        return [key, val];
    })
);

const SUPABASE_URL = env.SUPABASE_URL.replace(/\/+$/, "");
const SERVICE_KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY;
if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY missing in environment");

async function sb(method, table, { body, query } = {}) {
    const url = `${SUPABASE_URL}/rest/v1/${table}${query ? `?${query}` : ""}`;
    const res = await fetch(url, {
        method,
        headers: {
            apikey: SERVICE_KEY,
            Authorization: `Bearer ${SERVICE_KEY}`,
            "Content-Type": "application/json",
            Prefer: method === "POST" ? "return=representation,resolution=ignore-duplicates" : "return=representation",
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(`${method} ${table} -> ${res.status}: ${t.slice(0, 400)}`);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
}

const TAG = "DUMMY_SEED";
const REAL_EMAILS = [
    "punamkumari141973@gmail.com",
    "singh.variz31@gmail.com",
    "petalslittle00@gmail.com",
    "24bcs10978@gmail.com",
    "ease.aitomation.ai@gmail.com",
    "varizsingh31@gmail.com",
];
const DUMMY_NAMES = ["Ravi Kumar", "Sneha Patel", "Arjun Mehta", "Divya Nair", "Rohan Gupta", "Ishita Sharma", "Karan Verma", "Meera Iyer", "Aditya Rao", "Pooja Singh"];
const CITIES = ["Delhi", "Mumbai", "Bangalore", "Chennai", "Kolkata", "Pune", "Hyderabad", "Ahmedabad", "Jaipur", "Lucknow"];
const pick = (arr, i) => arr[i % arr.length];
const now = () => new Date().toISOString();
const ts = () => ({ createdAt: now(), updatedAt: now() });

async function findOrCreate(table, whereQuery, body) {
    const existing = await sb("GET", table, { query: whereQuery });
    if (existing?.[0]) return existing[0];
    const [created] = await sb("POST", table, { body: { ...body, ...ts() } });
    return created;
}

async function main() {
    console.log("Seeding dummy data via Supabase REST...");

    // ── AGENT USERS + KIOSKS ──
    const agents = [];
    for (let i = 0; i < 10; i++) {
        const email = `dummy.agent${i + 1}@mrfinfit-seed.test`;
        const user = await findOrCreate("user", `select=id,name,email&email=eq.${encodeURIComponent(email)}`, {
            id: randomUUID(), name: `${pick(DUMMY_NAMES, i)} (Agent)`, email, role: "AGENT", phone: `+91 90000${String(10000 + i).slice(-5)}`,
        });
        const kiosk = await findOrCreate("kiosk", `select=id,agentId&agentId=eq.${user.id}`, {
            id: randomUUID(), agentId: user.id, city: pick(CITIES, i), address: `${TAG} Kiosk #${i + 1}, ${pick(CITIES, i)}`, latitude: (20 + i * 0.5).toFixed(4), longitude: (77 + i * 0.5).toFixed(4),
        });
        agents.push({ user, kiosk });
    }
    console.log(`  agents+kiosks: ${agents.length}`);

    // ── ADMIN USERS ──
    for (let i = 0; i < 4; i++) {
        const email = `dummy.admin${i + 1}@mrfinfit-seed.test`;
        await findOrCreate("user", `select=id&email=eq.${encodeURIComponent(email)}`, {
            id: randomUUID(), name: `${pick(DUMMY_NAMES, i + 4)} (Admin)`, role: "ADMIN", email, phone: `+91 91111${String(10000 + i).slice(-5)}`,
        });
    }
    console.log("  admin users: 4");

    // ── SERVICES ──
    const serviceDefs = ["Income Tax Filing (ITR-1)", "Income Tax Filing (ITR-4)", "GST Registration", "GST Monthly Return", "Private Limited Incorporation", "MSME/Udyam Registration", "PAN Card Application", "Trademark Registration", "PF/ESI Registration", "Digital Signature Certificate"];
    const services = [];
    for (let i = 0; i < 10; i++) {
        const [service] = await sb("POST", "service", { body: { id: randomUUID(), name: serviceDefs[i], description: `${TAG} — sample service for testing`, isActive: true, ...ts() } });
        await sb("POST", "service_pricing", { body: { id: randomUUID(), serviceId: service.id, basePrice: 999 + i * 500, label: i % 2 === 0 ? "Standard" : "Express", ...ts() } });
        services.push(service);
    }
    console.log(`  services: ${services.length}`);

    // ── DOCUMENT TYPES / SCHEMAS ──
    const docTypeDefs = ["Aadhaar Card", "PAN Card", "Passport Photo", "Address Proof", "Bank Statement", "Rent Agreement", "Business Registration Proof", "Income Slip", "Electricity Bill", "Signature"];
    for (let i = 0; i < 10; i++) {
        const [dt] = await sb("POST", "document_type", { body: { id: randomUUID(), name: docTypeDefs[i], description: `${TAG} — sample document type`, ...ts() } });
        await sb("POST", "document_field", { body: { id: randomUUID(), documentTypeId: dt.id, name: "primary_field", label: docTypeDefs[i], fieldType: "FILE", required: true, ...ts() } });
    }
    console.log("  document types/schemas: 10");

    // ── TAXES ──
    const taxDefs = [["GST 18%", 18], ["GST 12%", 12], ["GST 5%", 5], ["GST 28%", 28], ["CGST 9%", 9], ["SGST 9%", 9], ["IGST 18%", 18], ["TDS 10%", 10], ["Professional Tax", 2.5], ["Cess 1%", 1]];
    for (let i = 0; i < 10; i++) {
        await sb("POST", "tax", { body: { id: randomUUID(), name: taxDefs[i][0], rate: taxDefs[i][1], description: `${TAG} — sample tax rate`, ...ts() } });
    }
    console.log("  taxes: 10");

    // ── OFFERS ──
    const validTo = new Date(new Date().getFullYear() + 1, new Date().getMonth(), new Date().getDate());
    for (let i = 0; i < 10; i++) {
        await sb("POST", "offer", {
            body: { id: randomUUID(), name: `Seed Offer ${i + 1}`, description: `${TAG} — sample offer`, code: `DUMMY${i + 1}0`, discountType: i % 2 === 0 ? "PERCENTAGE" : "FLAT", discountValue: i % 2 === 0 ? 10 + i : 100 + i * 50, validFrom: now(), validTo: validTo.toISOString(), isActive: true, ...ts() },
        });
    }
    console.log("  offers: 10");

    // ── CUSTOMERS (first 6 real emails, rest dummy) ──
    const customers = [];
    for (let i = 0; i < 10; i++) {
        const isReal = i < REAL_EMAILS.length;
        const email = isReal ? REAL_EMAILS[i] : `dummy.customer${i + 1}@mrfinfit-seed.test`;
        const name = isReal ? `${pick(DUMMY_NAMES, i)} (Test Account)` : pick(DUMMY_NAMES, i);
        const kiosk = agents[i % agents.length].kiosk;

        const customer = await findOrCreate("customer", `select=id,name,email&email=eq.${encodeURIComponent(email)}`, {
            id: randomUUID(), name, email, phone: `+91 98765${String(10000 + i).slice(-5)}`, referralSource: i % 3 === 0 ? "SELF" : "AGENT", referredByKioskId: i % 3 === 0 ? null : kiosk.id,
        });
        customers.push(customer);
    }
    console.log(`  customers: ${customers.length} (${REAL_EMAILS.length} real emails, ${10 - REAL_EMAILS.length} dummy)`);

    // ── SERVICE REQUESTS + PAYMENTS + COMMISSIONS ──
    const statuses = ["PENDING", "IN_REVIEW", "DOCUMENTS_REQUIRED", "PROCESSING", "COMPLETED", "REJECTED", "PENDING", "PROCESSING", "COMPLETED", "PENDING"];
    const rule = await findOrCreate("commission_rule", `select=id&serviceId=eq.${services[0].id}`, {
        id: randomUUID(), serviceId: services[0].id, primaryType: "PERCENTAGE", primaryValue: 15,
    });

    for (let i = 0; i < 10; i++) {
        const customer = customers[i];
        const service = services[i];
        const kiosk = agents[i % agents.length].kiosk;
        const status = statuses[i];
        const basePrice = 999 + i * 500;

        const [sr] = await sb("POST", "service_request", {
            body: { id: randomUUID(), customerId: customer.id, serviceId: service.id, status, submittedByKioskId: kiosk.id, notes: `${TAG} — sample service request`, ...ts() },
        });

        const paymentStatus = status === "COMPLETED" ? "COMPLETED" : "PENDING";
        await sb("POST", "payment", {
            body: { id: randomUUID(), serviceRequestId: sr.id, customerId: customer.id, baseAmount: basePrice, taxAmount: Math.round(basePrice * 0.18), totalAmount: basePrice + Math.round(basePrice * 0.18), method: "UPI", status: paymentStatus, paidAt: paymentStatus === "COMPLETED" ? now() : null, ...ts() },
        });

        if (status === "COMPLETED") {
            await sb("POST", "commission", {
                body: { id: randomUUID(), agentId: agents[i % agents.length].user.id, customerId: customer.id, serviceRequestId: sr.id, role: "PRIMARY", commissionRuleId: rule.id, amount: Math.round(basePrice * 0.15), status: i % 2 === 0 ? "PAID" : "PENDING", note: `${TAG} — sample commission`, ...ts() },
            });
        }
    }
    console.log("  service requests + payments: 10 (commissions on the COMPLETED ones)");

    // ── INTERNAL TASKS ──
    const admins = await sb("GET", "user", { query: `select=id&role=eq.ADMIN&limit=1` });
    const adminId = admins?.[0]?.id || agents[0].user.id;
    const taskStatuses = ["todo", "in_progress", "done"];
    for (let i = 0; i < 10; i++) {
        const agent = agents[i % agents.length].user;
        await sb("POST", "task", {
            body: { id: randomUUID(), title: `${TAG}: Follow up on ${pick(serviceDefs, i)}`, description: `${TAG} — sample internal task`, status: taskStatuses[i % 3], assignedToUserId: agent.id, assignedByUserId: adminId, ...ts() },
        });
    }
    console.log("  tasks: 10");

    console.log(`\nDone. Real-email test accounts (customer records only, no login created): ${REAL_EMAILS.join(", ")}`);
}

main().catch((e) => {
    console.error("SEED FAILED:", e.message);
    process.exit(1);
});
