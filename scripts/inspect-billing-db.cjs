const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);

async function inspect() {
  console.log('--- Inspecting billing_payment_attempts ---');
  const { data: attempts, error: attErr } = await admin.from('billing_payment_attempts').select('*').limit(5);
  console.log('billing_payment_attempts rows:', attempts, 'Error:', attErr);

  console.log('\n--- Inspecting billing_invoices ---');
  const { data: invoices, error: invErr } = await admin.from('billing_invoices').select('*').limit(5);
  console.log('billing_invoices count:', invoices?.length, 'Error:', invErr);
  if (invoices?.length) {
    console.log('Sample invoice:', {
      id: invoices[0].id,
      number: invoices[0].number,
      request_id: invoices[0].request_id,
      customer_id: invoices[0].customer_id,
      total_minor: invoices[0].total_minor,
      customer_snapshot: invoices[0].customer_snapshot
    });
  }

  console.log('\n--- Inspecting billing_receipts ---');
  const { data: receipts, error: rcptErr } = await admin.from('billing_receipts').select('*').limit(5);
  console.log('billing_receipts count:', receipts?.length, 'Error:', rcptErr);

  console.log('\n--- Checking RPC portal_reconcile_cashfree_payment ---');
  // Inspect if stored procedure exists
  const { data: rpcRes, error: rpcErr } = await admin.rpc('portal_reconcile_cashfree_payment', {
    p_attempt_id: '00000000-0000-0000-0000-000000000000',
    p_cf_payment_id: 'test',
    p_bank_reference: 'test'
  });
  console.log('portal_reconcile_cashfree_payment call test:', { data: rpcRes, error: rpcErr?.message });
}

inspect().catch(console.error);
