/**
 * scripts/seed-5-clients.cjs
 *
 * Seeds 5 clients, applications, and invoices:
 * 1. singh.variz31@gmail.com (Variz Singh)
 * 2. tanishkasingh3122@gmail.com (Tanishka Singh)
 * 3. aravind.sharma@vfinfit.in (Aravind Sharma)
 * 4. priya.nair@vfinfit.in (Priya Nair)
 * 5. rohit.verma@vfinfit.in (Rohit Verma)
 */

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://soxsxeubcnmkmilgkhus.supabase.co';
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

if (!SERVICE_ROLE_KEY) {
  console.error('FATAL: SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY environment variable required.');
  process.exit(1);
}

const sb = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const CLIENTS = [
  {
    name: 'Variz Singh',
    email: 'singh.variz31@gmail.com',
    phone: '+91 9155790632',
    address: 'Plot 42, Bailey Road, Anandpuri',
    city: 'Patna',
    pincode: '800001',
    stateCode: 'BR',
    stateName: 'Bihar',
    serviceId: '940cd0e3-eb5f-4ef0-b38b-47e97aab2908', // Company / LLP / OPC Registration
    notes: 'Incorporation of private limited company for financial technology and advisory services.',
    status: 'PAYMENT_PENDING',
    statusReason: 'Documentation approved. Invoice issued for government ROC fees and professional filing.',
    invoice: {
      number: 'VF-2026-0001001',
      items: [
        { description: 'Name Approval (RUN) & ROC Filing Assistance', quantity: 1, unit_minor: 750000 },
        { description: 'SPICe+ Incorporation & MOA/AOA Drafting', quantity: 1, unit_minor: 1200000 },
        { description: 'Digital Signature Certificate (DSC Class 3 - 2 Directors)', quantity: 2, unit_minor: 250000 }
      ],
      subtotal_minor: 2450000,
      discount_minor: 200000,
      tax_minor: 405000,
      total_minor: 2655000,
      tax_bps: 1800,
      coupon_code: 'WELCOME2026'
    },
    receipt: null // Outstanding balance
  },
  {
    name: 'Tanishka Singh',
    email: 'tanishkasingh3122@gmail.com',
    phone: '+91 9835012345',
    address: 'Tower B-402, Green Park Avenue, Kankarbagh',
    city: 'Patna',
    pincode: '800020',
    stateCode: 'BR',
    stateName: 'Bihar',
    serviceId: '0e5627f2-fd8c-4b51-9a6b-996a65b682c7', // Trademark Registration
    notes: 'Brand trademark registration under Class 35 & Class 42 for retail and online platforms.',
    status: 'PROCESSING',
    statusReason: 'Payment received in full. Trademark search completed; preparing application for government filing.',
    invoice: {
      number: 'VF-2026-0001002',
      items: [
        { description: 'Comprehensive Trademark Search & Classification (Class 35 & 42)', quantity: 1, unit_minor: 350000 },
        { description: 'TM Application Drafting & Govt Filing (Individual/Startup)', quantity: 2, unit_minor: 450000 }
      ],
      subtotal_minor: 1250000,
      discount_minor: 100000,
      tax_minor: 207000,
      total_minor: 1357000,
      tax_bps: 1800,
      coupon_code: null
    },
    receipt: {
      number: 'RC-2026-0001002',
      amount_minor: 1357000,
      method: 'UPI',
      reference: 'UPI/20260914/8937102941'
    }
  },
  {
    name: 'Aravind Sharma',
    email: 'aravind.sharma@vfinfit.in',
    phone: '+91 9431098765',
    address: '12, Ashiana-Digha Road, Rukanpura',
    city: 'Patna',
    pincode: '800014',
    stateCode: 'BR',
    stateName: 'Bihar',
    serviceId: '99e12740-0f01-4be6-b2ed-66df35d154dc', // Income Tax Return (ITR Filing)
    notes: 'ITR-3 filing with business income, capital gains, and foreign asset disclosure for AY 2026-27.',
    status: 'COMPLETED',
    statusReason: 'Filing verified and acknowledgement receipt (ITR-V) delivered to tax vault.',
    invoice: {
      number: 'VF-2026-0001003',
      items: [
        { description: 'Comprehensive ITR-3 Business & Capital Gains Preparation', quantity: 1, unit_minor: 499900 },
        { description: 'Form 26AS, AIS & TIS Reconciliation', quantity: 1, unit_minor: 150000 }
      ],
      subtotal_minor: 649900,
      discount_minor: 50000,
      tax_minor: 107982,
      total_minor: 707882,
      tax_bps: 1800,
      coupon_code: null
    },
    receipt: {
      number: 'RC-2026-0001003',
      amount_minor: 707882,
      method: 'BANK_TRANSFER',
      reference: 'NEFT-HDFC-9912048123'
    }
  },
  {
    name: 'Priya Nair',
    email: 'priya.nair@vfinfit.in',
    phone: '+91 9845123987',
    address: 'Suite 305, Crystal Heights, Exhibition Road',
    city: 'Patna',
    pincode: '800001',
    stateCode: 'BR',
    stateName: 'Bihar',
    serviceId: 'ecb6b4d7-340a-4571-810e-841c8bce9fa5', // GST Registration & Returns
    notes: 'New GST registration for interstate e-commerce trade and quarterly GSTR-1/3B filing package.',
    status: 'PAYMENT_PENDING',
    statusReason: 'GST application prepared. Invoice generated for registration and initial filing retainer.',
    invoice: {
      number: 'VF-2026-0001004',
      items: [
        { description: 'GST Registration & Principal Place Verification Assistance', quantity: 1, unit_minor: 249900 },
        { description: 'Annual GST Compliance & Returns Filing Retainer (Quarterly)', quantity: 4, unit_minor: 200000 }
      ],
      subtotal_minor: 1049900,
      discount_minor: 100000,
      tax_minor: 170982,
      total_minor: 1120882,
      tax_bps: 1800,
      coupon_code: 'FESTIVEGST'
    },
    receipt: null // Outstanding balance
  },
  {
    name: 'Rohit Verma',
    email: 'rohit.verma@vfinfit.in',
    phone: '+91 9771234567',
    address: 'B-19, Patliputra Industrial Estate',
    city: 'Patna',
    pincode: '800013',
    stateCode: 'BR',
    stateName: 'Bihar',
    serviceId: '3de66bb4-21ba-4a5b-a431-ee9a10f2df4a', // CA Audit & Certification
    notes: 'Statutory Tax Audit under Section 44AB and Net Worth Certification for credit facility.',
    status: 'PROCESSING',
    statusReason: 'Partial advance received. Preliminary books verification underway.',
    invoice: {
      number: 'VF-2026-0001005',
      items: [
        { description: 'Tax Audit under Section 44AB with Form 3CA/3CD Filing', quantity: 1, unit_minor: 1800000 },
        { description: 'CA Net Worth Certification & Bank Financial Ratios', quantity: 1, unit_minor: 500000 }
      ],
      subtotal_minor: 2300000,
      discount_minor: 200000,
      tax_minor: 378000,
      total_minor: 2478000,
      tax_bps: 1800,
      coupon_code: null
    },
    receipt: {
      number: 'RC-2026-0001005',
      amount_minor: 1000000, // Partial payment (10,000 of 24,780)
      method: 'UPI',
      reference: 'UPI/20260915/7821049215'
    }
  }
];

async function seed() {
  console.log('=== Seeding 5 Dummy Clients, Applications, and Invoices ===\n');

  // Find an admin user to act as actor_id
  const { data: admins, error: adminErr } = await sb.from('user').select('id').eq('role', 'ADMIN').limit(1);
  if (adminErr || !admins?.length) {
    throw new Error('No active admin found to associate invoices.');
  }
  const adminId = admins[0].id;
  console.log(`Using Admin ID: ${adminId}\n`);

  for (const item of CLIENTS) {
    console.log(`--- Processing Client: ${item.name} (${item.email}) ---`);

    // 1. Auth user
    let authUserId;
    const { data: existingAuth } = await sb.auth.admin.listUsers();
    const foundAuth = existingAuth?.users?.find(u => u.email?.toLowerCase() === item.email.toLowerCase());

    if (foundAuth) {
      authUserId = foundAuth.id;
      console.log(`  [auth] Existing Auth user found: ${authUserId}`);
    } else {
      const { data: newAuth, error: createAuthErr } = await sb.auth.admin.createUser({
        email: item.email,
        password: 'Client@1234',
        email_confirm: true,
        user_metadata: {
          full_name: item.name,
          name: item.name,
          role: 'CUSTOMER',
          phone: item.phone
        },
        app_metadata: {
          role: 'CUSTOMER',
          provider: 'email'
        }
      });
      if (createAuthErr) {
        console.error(`  [auth] Error creating auth user for ${item.email}:`, createAuthErr.message);
        continue;
      }
      authUserId = newAuth.user.id;
      console.log(`  [auth] Created new Auth user: ${authUserId}`);
    }

    // 2. User table
    const now = new Date().toISOString();
    const { data: existingUser } = await sb.from('user').select('id').eq('id', authUserId).maybeSingle();
    if (!existingUser) {
      const { error: userInsertErr } = await sb.from('user').insert({
        id: authUserId,
        name: item.name,
        email: item.email,
        phone: item.phone,
        role: 'CUSTOMER',
        status: 'ACTIVE',
        emailVerified: true,
        phoneNumberVerified: true,
        createdAt: now,
        updatedAt: now
      });
      if (userInsertErr) {
        console.error(`  [user] Error creating user row:`, userInsertErr.message);
      } else {
        console.log(`  [user] Created user row`);
      }
    } else {
      console.log(`  [user] User row already exists`);
    }

    // 3. Customer table
    let customerId;
    const { data: existingCustomer } = await sb.from('customer').select('id').eq('userId', authUserId).maybeSingle();
    if (existingCustomer) {
      customerId = existingCustomer.id;
      console.log(`  [customer] Existing customer found: ${customerId}`);
    } else {
      customerId = crypto.randomUUID();
      const { error: custInsertErr } = await sb.from('customer').insert({
        id: customerId,
        userId: authUserId,
        name: item.name,
        email: item.email,
        phone: item.phone,
        address: item.address,
        city: item.city,
        pincode: item.pincode,
        stateCode: item.stateCode,
        stateName: item.stateName,
        referralSource: 'SELF',
        createdAt: now,
        updatedAt: now
      });
      if (custInsertErr) {
        console.error(`  [customer] Error inserting customer row:`, custInsertErr.message);
        continue;
      }
      console.log(`  [customer] Created customer entity: ${customerId}`);
    }

    // 4. Service Request (Application)
    let requestId;
    const { data: existingReq } = await sb.from('service_request').select('id').eq('customerId', customerId).maybeSingle();
    if (existingReq) {
      requestId = existingReq.id;
      console.log(`  [request] Existing request found: ${requestId}`);
    } else {
      requestId = crypto.randomUUID();
      const { error: reqErr } = await sb.from('service_request').insert({
        id: requestId,
        serviceId: item.serviceId,
        customerId: customerId,
        notes: item.notes,
        status: item.status,
        status_reason: item.statusReason,
        document_schema: [],
        createdAt: now,
        updatedAt: now
      });
      if (reqErr) {
        console.error(`  [request] Error creating request:`, reqErr.message);
        continue;
      }
      console.log(`  [request] Created service application: ${requestId} (Status: ${item.status})`);

      // 4b. Application History
      await sb.from('application_history').insert([
        {
          request_id: requestId,
          actor_id: authUserId,
          previous_status: null,
          new_status: 'SUBMITTED',
          reason: 'Application submitted by client online.',
          created_at: new Date(Date.now() - 86400000 * 2).toISOString()
        },
        {
          request_id: requestId,
          actor_id: adminId,
          previous_status: 'SUBMITTED',
          new_status: item.status,
          reason: item.statusReason,
          created_at: now
        }
      ]);
      console.log(`  [history] Recorded application lifecycle history audit trail`);
    }

    // 5. Billing Invoice
    const invoiceId = crypto.randomUUID();
    const { data: existingInv } = await sb.from('billing_invoices').select('id, number').eq('request_id', requestId).maybeSingle();
    let currentInvoiceId = existingInv?.id;

    if (existingInv) {
      console.log(`  [invoice] Existing invoice found: ${existingInv.number}`);
    } else {
      const customerSnapshot = {
        name: item.name,
        email: item.email,
        phone: item.phone,
        address: item.address,
        city: item.city
      };

      const { error: invErr } = await sb.from('billing_invoices').insert({
        id: invoiceId,
        number: item.invoice.number,
        request_id: requestId,
        customer_id: customerId,
        actor_id: adminId,
        customer_snapshot: customerSnapshot,
        items: item.invoice.items,
        subtotal_minor: item.invoice.subtotal_minor,
        discount_minor: item.invoice.discount_minor,
        tax_minor: item.invoice.tax_minor,
        total_minor: item.invoice.total_minor,
        tax_bps: item.invoice.tax_bps,
        coupon_code: item.invoice.coupon_code,
        created_at: now
      });

      if (invErr) {
        console.error(`  [invoice] Error creating billing invoice:`, invErr.message);
        continue;
      }
      currentInvoiceId = invoiceId;
      console.log(`  [invoice] Created invoice ${item.invoice.number} (Total: ₹${(item.invoice.total_minor / 100).toLocaleString('en-IN')})`);

      // 6. Billing Receipt (if paid or partially paid)
      if (item.receipt) {
        const receiptId = crypto.randomUUID();
        const { error: rcErr } = await sb.from('billing_receipts').insert({
          id: receiptId,
          number: item.receipt.number,
          invoice_id: currentInvoiceId,
          actor_id: adminId,
          amount_minor: item.receipt.amount_minor,
          method: item.receipt.method,
          reference: item.receipt.reference,
          created_at: now
        });
        if (rcErr) {
          console.error(`  [receipt] Error creating receipt:`, rcErr.message);
        } else {
          console.log(`  [receipt] Issued confirmed receipt ${item.receipt.number} (Amount: ₹${(item.receipt.amount_minor / 100).toLocaleString('en-IN')})`);
        }
      }

      // 7. In-app portal notification
      await sb.from('portal_notifications').insert({
        id: crypto.randomUUID(),
        recipient_user_id: authUserId,
        event_type: 'INVOICE_ISSUED',
        title: `Invoice ${item.invoice.number} issued`,
        body: `Your official invoice for ${item.invoice.items[0].description} has been generated. Total: ₹${(item.invoice.total_minor / 100).toLocaleString('en-IN')}.`,
        request_id: requestId,
        created_at: now
      });
      console.log(`  [notification] Queued in-app portal notification`);
    }

    console.log('');
  }

  console.log('=== Seeding Completed Successfully! ===\n');
  console.log('Login credentials for each client:');
  CLIENTS.forEach((c, i) => {
    console.log(`${i + 1}. ${c.name}: ${c.email} / Client@1234`);
  });
}

seed().catch(err => {
  console.error('Fatal error in seed script:', err);
  process.exit(1);
});
