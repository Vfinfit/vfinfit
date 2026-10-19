/**
 * scripts/reset-and-seed-accounts.cjs
 *
 * 1. Safely deletes all dependent records from Supabase tables referencing users/requests/customers/kiosks.
 * 2. Deletes all pre-existing Supabase Auth accounts.
 * 3. Provisions exactly 3 dedicated accounts:
 *    - Admin:  admin@vfinfit.in  / admin@1234  (Role: ADMIN)
 *    - Kiosk:  kiosk@vfinfit.in  / kiosk@1234  (Role: AGENT)
 *    - Client: client@vfinfit.in / client@1234 (Role: CUSTOMER)
 * 4. Seeds their linked rows in `user`, `kiosk`, and `customer` tables.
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

async function safeDelete(tableName, column = 'id', val = '00000000-0000-0000-0000-000000000000') {
  try {
    const { error } = await sb.from(tableName).delete().neq(column, val);
    if (error) {
      console.log(`[clean] Note on ${tableName}:`, error.message);
    } else {
      console.log(`[clean] Emptied ${tableName}`);
    }
  } catch (err) {
    console.log(`[clean] Skip ${tableName}:`, err.message);
  }
}

async function main() {
  console.log('=== Step 1: Cleaning Dependent Relational Records ===');

  await safeDelete('service_request_document', 'id');
  await safeDelete('service_deliverable', 'id');
  await safeDelete('application_history', 'id');
  await safeDelete('document_submission_history', 'id');
  await safeDelete('document_field_value', 'id');
  await safeDelete('payment', 'id');
  await safeDelete('billing_invoices', 'id');
  await safeDelete('billing_receipts', 'id');
  await safeDelete('billing_payment_attempts', 'id');
  await safeDelete('wallet_transaction', 'id');
  await safeDelete('withdrawal_request', 'id');
  await safeDelete('commission', 'id');
  await safeDelete('invoices', 'id');
  await safeDelete('clients', 'id');
  await safeDelete('agent_wallet', 'id', 'dummy_val');
  await safeDelete('portal_notifications', 'id');
  await safeDelete('portal_audit_events', 'id');
  await safeDelete('portal_pending_registrations', 'email', '__never__');
  await safeDelete('portal_session_revocations', 'user_id', '__never__');
  await safeDelete('portal_delivery_outbox', 'id');
  await safeDelete('portal_email_outbox', 'id');
  await safeDelete('portal_email_events', 'id');
  await safeDelete('extension_sessions', 'user_id', '__never__');
  await safeDelete('notification', 'id');
  await safeDelete('audit_log', 'id');
  await safeDelete('service_request', 'id');
  await safeDelete('kiosk', 'id');
  await safeDelete('customer', 'id');
  await safeDelete('employee_profiles', 'user_id', '__never__');
  await safeDelete('employees', 'id');
  await safeDelete('employee', 'id');
  await safeDelete('profiles', 'id');
  await safeDelete('user', 'email', '__never__');

  console.log('\n=== Step 2: Deleting All Pre-Existing Supabase Auth Accounts ===');
  try {
    const { data, error } = await sb.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (error) throw error;
    const authUsers = data.users || [];
    console.log(`Found ${authUsers.length} existing Supabase Auth accounts to delete.`);
    for (const u of authUsers) {
      const { error: delErr } = await sb.auth.admin.deleteUser(u.id);
      if (delErr) {
        console.warn(`Could not delete user ${u.email} (${u.id}):`, delErr.message);
      } else {
        console.log(`Deleted Auth user: ${u.email}`);
      }
    }
  } catch (err) {
    console.error('Error listing/deleting auth users:', err.message);
  }

  console.log('\n=== Step 3: Provisioning 3 Dedicated System Accounts ===');
  const now = new Date().toISOString();

  // 1. Admin Account
  console.log('Creating Admin account: admin@vfinfit.in...');
  const { data: adminAuth, error: adminErr } = await sb.auth.admin.createUser({
    email: 'admin@vfinfit.in',
    password: 'admin@1234',
    email_confirm: true,
    user_metadata: {
      full_name: 'VFinFit Admin',
      name: 'VFinFit Admin',
      role: 'ADMIN',
    },
    app_metadata: {
      role: 'ADMIN',
      provider: 'email',
    },
  });

  if (adminErr) {
    console.error('Failed to create Admin Auth account:', adminErr);
    process.exit(1);
  }
  const adminId = adminAuth.user.id;
  console.log(`Admin Auth created with ID: ${adminId}`);

  const { error: adminDbErr } = await sb.from('user').insert({
    id: adminId,
    name: 'VFinFit Admin',
    email: 'admin@vfinfit.in',
    role: 'ADMIN',
    status: 'ACTIVE',
    emailVerified: true,
    phoneNumberVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  if (adminDbErr) console.error('Admin DB insert error:', adminDbErr.message);
  else console.log('Admin DB row created in "user" table.');

  // 2. Kiosk Account
  console.log('\nCreating Kiosk account: kiosk@vfinfit.in...');
  const { data: kioskAuth, error: kioskErr } = await sb.auth.admin.createUser({
    email: 'kiosk@vfinfit.in',
    password: 'kiosk@1234',
    email_confirm: true,
    user_metadata: {
      full_name: 'VFinFit Kiosk Operator',
      name: 'VFinFit Kiosk Operator',
      role: 'AGENT',
    },
    app_metadata: {
      role: 'AGENT',
      provider: 'email',
    },
  });

  if (kioskErr) {
    console.error('Failed to create Kiosk Auth account:', kioskErr);
    process.exit(1);
  }
  const kioskUserId = kioskAuth.user.id;
  console.log(`Kiosk Auth created with ID: ${kioskUserId}`);

  const { error: kioskDbErr } = await sb.from('user').insert({
    id: kioskUserId,
    name: 'VFinFit Kiosk Operator',
    email: 'kiosk@vfinfit.in',
    role: 'AGENT',
    status: 'ACTIVE',
    emailVerified: true,
    phoneNumberVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  if (kioskDbErr) console.error('Kiosk user DB insert error:', kioskDbErr.message);
  else console.log('Kiosk user DB row created in "user" table.');

  const kioskId = crypto.randomUUID();
  const { error: kioskRecordErr } = await sb.from('kiosk').insert({
    id: kioskId,
    agentId: kioskUserId,
    city: 'Patna Central',
    address: 'VFinFit Kiosk Center 01, Fraser Road, Patna',
    latitude: '25.5941',
    longitude: '85.1376',
    createdAt: now,
    updatedAt: now,
  });
  if (kioskRecordErr) console.error('Kiosk record insert error:', kioskRecordErr.message);
  else console.log(`Kiosk entity created in "kiosk" table with ID: ${kioskId}`);

  // 3. Client Account
  console.log('\nCreating Client account: client@vfinfit.in...');
  const { data: clientAuth, error: clientErr } = await sb.auth.admin.createUser({
    email: 'client@vfinfit.in',
    password: 'client@1234',
    email_confirm: true,
    user_metadata: {
      full_name: 'VFinFit Client',
      name: 'VFinFit Client',
      role: 'CUSTOMER',
      phone: '9876543210',
    },
    app_metadata: {
      role: 'CUSTOMER',
      provider: 'email',
    },
  });

  if (clientErr) {
    console.error('Failed to create Client Auth account:', clientErr);
    process.exit(1);
  }
  const clientUserId = clientAuth.user.id;
  console.log(`Client Auth created with ID: ${clientUserId}`);

  const { error: clientDbErr } = await sb.from('user').insert({
    id: clientUserId,
    name: 'VFinFit Client',
    email: 'client@vfinfit.in',
    phone: '9876543210',
    role: 'CUSTOMER',
    status: 'ACTIVE',
    emailVerified: true,
    phoneNumberVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  if (clientDbErr) console.error('Client user DB insert error:', clientDbErr.message);
  else console.log('Client user DB row created in "user" table.');

  const customerId = crypto.randomUUID();
  const { error: customerRecordErr } = await sb.from('customer').insert({
    id: customerId,
    userId: clientUserId,
    name: 'VFinFit Client',
    email: 'client@vfinfit.in',
    phone: '9876543210',
    address: 'Boring Road, Anandpuri',
    city: 'Patna',
    pincode: '800001',
    stateCode: 'BR',
    stateName: 'Bihar',
    referralSource: 'AGENT',
    referredByKioskId: kioskId,
    createdAt: now,
    updatedAt: now,
  });
  if (customerRecordErr) console.error('Customer record insert error:', customerRecordErr.message);
  else console.log(`Customer entity created in "customer" table with ID: ${customerId}`);

  console.log('\n=== Summary of Seeded Accounts ===');
  console.log('1. Admin:  admin@vfinfit.in  / admin@1234  (Role: ADMIN)    -> /admin');
  console.log('2. Kiosk:  kiosk@vfinfit.in  / kiosk@1234  (Role: AGENT)    -> /kiosk');
  console.log('3. Client: client@vfinfit.in / client@1234 (Role: CUSTOMER) -> /client');
  console.log('\nSetup completed successfully!');
}

main().catch(err => {
  console.error('Fatal error in reset script:', err);
  process.exit(1);
});
