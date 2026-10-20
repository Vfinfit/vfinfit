const fs = require('fs');
const { randomUUID } = require('crypto');
const { createClient } = require('@supabase/supabase-js');

for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const CATALOG_PRICES = {
  'Income Tax Return (ITR Filing)': 1499,
  'Tax Planning & Savings': 1999,
  'PAN Card Services': 299,
  'Aadhaar – PAN Linking': 499,
  'TDS Refund Assistance': 999,
  'Salary / Freelance Tax Filing': 1499,
  'Capital Gain Calculation': 2499,
  'Income Tax Notice Handling': 3499,
  'Loan File Preparation': 2999,
  'Investment Basic Guidance': 999,
  'GST Registration & Returns': 2999,
  'MSME / Udyam Registration': 999,
  'Company / LLP / OPC Registration': 7999,
  'Partnership Firm Registration': 3999,
  'Book-Keeping & Accounting': 4999,
  'ROC Compliance & Annual Filing': 6999,
  'TDS Returns': 2499,
  'Payroll Management': 3499,
  'Trade License / Shop Act': 2499,
  'Import Export Code (IEC)': 2999,
  'Financial Statements (P&L / Balance Sheet)': 4999,
  'Business Tax Planning': 5999,
  'CA Audit & Certification': 12500,
  'Digital Signature (DSC)': 1499,
  'Startup Consultation': 3499,
  'Project Report (DPR)': 7499,
  'Trademark Registration': 4500,
  'Loan Assistance': 3999,
  'Business Growth Guidance': 4999,
  'Document Drafting': 1999,
  'Basic Insurance & Investment Support': 999,
  'GST Filing (retired — use GST Registration & Returns)': 2999,
  'General Document Upload': 499
};

async function seed() {
  const { data: services, error: sErr } = await admin.from('service').select('id, name');
  if (sErr) throw sErr;

  const { data: existingPricing, error: pErr } = await admin.from('service_pricing').select('*');
  if (pErr) throw pErr;

  const pricedServiceIds = new Set(existingPricing.filter(p => p.isActive).map(p => p.serviceId));

  const toInsert = [];
  const now = new Date().toISOString();

  for (const s of services) {
    if (!pricedServiceIds.has(s.id)) {
      const price = CATALOG_PRICES[s.name] || 1499;
      toInsert.push({
        id: randomUUID(),
        serviceId: s.id,
        basePrice: price,
        currency: 'INR',
        label: 'Standard',
        isActive: true,
        validFrom: now,
        validTo: null,
        createdAt: now,
        updatedAt: now
      });
    }
  }

  console.log(`Inserting ${toInsert.length} missing service_pricing rows...`);
  if (toInsert.length > 0) {
    const { data: inserted, error: insErr } = await admin.from('service_pricing').insert(toInsert).select('id, serviceId, basePrice');
    if (insErr) {
      console.error('Insert error:', insErr);
    } else {
      console.log(`Successfully inserted ${inserted.length} service_pricing rows!`);
    }
  }

  // Verify total active pricing count
  const { data: allPriced } = await admin.from('service_pricing').select('id, basePrice, isActive, service:serviceId(name)');
  console.log(`Total active service_pricing in DB: ${allPriced?.length}`);
}

seed().catch(console.error);
