const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment from backend/.env.seed or fallback
let SUPABASE_URL = 'https://soxsxeubcnmkmilgkhus.supabase.co';
let SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNveHN4ZXViY25ta21pbGdraHVzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NDExNDA2NCwiZXhwIjoyMDk5NjkwMDY0fQ.PHp-5QWlbI8N5xshje6tXCFXH3L2s35fHhAYAhZs2fc';

try {
  const envPath = path.resolve(__dirname, '../backend/.env.seed');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      if (line.startsWith('SUPABASE_URL=')) SUPABASE_URL = line.split('=')[1].trim().replace(/^["']|["']$/g, '');
      if (line.startsWith('SUPABASE_SERVICE_ROLE_KEY=')) SERVICE_KEY = line.split('=')[1].trim().replace(/^["']|["']$/g, '');
    }
  }
} catch (e) {}

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const ACCOUNTS = [
  {
    email: 'admin@finfit.in',
    password: 'FinFit@Admin2025!',
    name: 'FinFit Head Admin',
    role: 'ADMIN',
  },
  {
    email: 'kiosk_patna@finfit.in',
    password: 'FinFit@Kiosk2025!',
    name: 'Patna Kiosk Operator',
    role: 'AGENT',
    kioskName: 'Patna Maurya Lok Kiosk',
    kioskCode: 'PATNA-01'
  },
  {
    email: 'client_test@finfit.in',
    password: 'FinFit@Client2025!',
    name: 'Rahul Client Test',
    role: 'CUSTOMER',
    phone: '9876543210'
  }
];

async function seed() {
  console.log('--- Ensuring 3 Authoritative Test Accounts in Supabase ---');

  for (const acc of ACCOUNTS) {
    let authId = null;

    // 1. Check or Create in Supabase Auth
    const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) throw listError;

    const existing = usersData.users.find(u => u.email === acc.email);
    if (existing) {
      authId = existing.id;
      // Ensure password and metadata
      await supabaseAdmin.auth.admin.updateUserById(authId, {
        password: acc.password,
        email_confirm: true,
        user_metadata: { name: acc.name, role: acc.role }
      });
      console.log(`[AUTH] Existing user updated: ${acc.email} (ID: ${authId})`);
    } else {
      const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email: acc.email,
        password: acc.password,
        email_confirm: true,
        user_metadata: { name: acc.name, role: acc.role }
      });
      if (createError) throw createError;
      authId = created.user.id;
      console.log(`[AUTH] New user created: ${acc.email} (ID: ${authId})`);
    }

    // 2. Upsert in DB 'user' table
    const { error: userTableErr } = await supabaseAdmin
      .from('user')
      .upsert({
        id: authId,
        name: acc.name,
        email: acc.email,
        role: acc.role,
        emailVerified: true,
        updatedAt: new Date().toISOString()
      });

    if (userTableErr) {
      console.warn(`[DB USER WARNING] ${userTableErr.message}`);
    } else {
      console.log(`[DB USER] Upserted ${acc.email} with role=${acc.role}`);
    }

    // 3. Provision Kiosk or Customer profile
    if (acc.role === 'AGENT') {
      // Check existing kiosk for this user
      const { data: existingKiosk } = await supabaseAdmin
        .from('kiosk')
        .select('*')
        .eq('userId', authId)
        .maybeSingle();

      if (!existingKiosk) {
        await supabaseAdmin.from('kiosk').insert({
          id: `kiosk_patna_01`,
          code: acc.kioskCode,
          name: acc.kioskName,
          city: 'Patna',
          address: 'Maurya Lok Complex, Block A, Patna',
          userId: authId,
          active: true,
          updatedAt: new Date().toISOString()
        });
        console.log(`[DB KIOSK] Created kiosk profile for ${acc.email}`);
      }
    } else if (acc.role === 'CUSTOMER') {
      const { data: existingCust } = await supabaseAdmin
        .from('customer')
        .select('*')
        .eq('userId', authId)
        .maybeSingle();

      if (!existingCust) {
        await supabaseAdmin.from('customer').insert({
          id: `cust_${authId.replace(/-/g, '').slice(0, 12)}`,
          name: acc.name,
          email: acc.email,
          phone: acc.phone,
          userId: authId,
          updatedAt: new Date().toISOString()
        });
        console.log(`[DB CUSTOMER] Created customer profile for ${acc.email}`);
      }
    }
  }

  console.log('\n✓ Test accounts ready:');
  console.log('1. ADMIN : admin@finfit.in / FinFit@Admin2025!');
  console.log('2. KIOSK : kiosk_patna@finfit.in / FinFit@Kiosk2025!');
  console.log('3. CLIENT: client_test@finfit.in / FinFit@Client2025!\n');
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
