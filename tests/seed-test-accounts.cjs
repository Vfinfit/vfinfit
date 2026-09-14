const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Manual production utility. It refuses to run unless explicitly enabled and
// obtains every privileged value and test password from ignored environment.
for (const envPath of [path.resolve(__dirname, '../extra.env'), path.resolve(__dirname, '../backend/.env.seed')]) {
  if (!fs.existsSync(envPath)) continue;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
if (process.env.RUN_LIVE_AUTH_TESTS !== 'true' || !url || !serviceKey) {
  throw new Error('Set RUN_LIVE_AUTH_TESTS=true and supply Supabase credentials through an ignored environment file.');
}

const accounts = [
  { key: 'ADMIN', name: 'FinFit Test Admin', role: 'ADMIN' },
  { key: 'KIOSK', name: 'Patna Test Kiosk Operator', role: 'AGENT' },
  { key: 'CLIENT', name: 'VFinFit Test Client', role: 'CUSTOMER' },
].map(account => ({
  ...account,
  email: process.env['LIVE_TEST_' + account.key + '_EMAIL'],
  password: process.env['LIVE_TEST_' + account.key + '_PASSWORD'],
}));
if (accounts.some(account => !account.email || !account.password)) {
  throw new Error('Supply every LIVE_TEST_* email and password variable through an ignored environment file.');
}

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

async function seed() {
  const { data: listed, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) throw listError;

  for (const account of accounts) {
    const existing = listed.users.find(user => user.email?.toLowerCase() === account.email.toLowerCase());
    const authResult = existing
      ? await admin.auth.admin.updateUserById(existing.id, {
          password: account.password,
          email_confirm: true,
          user_metadata: { name: account.name },
          app_metadata: { ...(existing.app_metadata || {}), role: account.role },
        })
      : await admin.auth.admin.createUser({
          email: account.email,
          password: account.password,
          email_confirm: true,
          user_metadata: { name: account.name },
          app_metadata: { role: account.role },
        });
    if (authResult.error) throw authResult.error;
    const authId = authResult.data.user.id;

    const { error: userError } = await admin.from('user').upsert({
      id: authId,
      name: account.name,
      email: account.email.toLowerCase(),
      role: account.role,
      status: 'ACTIVE',
      emailVerified: true,
      updatedAt: new Date().toISOString(),
    });
    if (userError) throw userError;

    if (account.role === 'AGENT') {
      const { error } = await admin.from('kiosk').upsert({
        id: 'kiosk_patna_test',
        agentId: authId,
        longitude: '0',
        latitude: '0',
        city: 'Patna',
        address: 'Test kiosk',
        updatedAt: new Date().toISOString(),
      }, { onConflict: 'agentId' });
      if (error) throw error;
    }
    if (account.role === 'CUSTOMER') {
      const { error } = await admin.from('customer').upsert({
        id: 'customer_vfinfit_test',
        userId: authId,
        name: account.name,
        email: account.email.toLowerCase(),
        referralSource: 'SELF',
        updatedAt: new Date().toISOString(),
      }, { onConflict: 'userId' });
      if (error) throw error;
    }
    console.log('[READY] ' + account.role + ' ' + account.email);
  }
}

seed().catch(error => {
  console.error('Seed failed:', error.message);
  process.exit(1);
});
