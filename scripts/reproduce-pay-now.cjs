const fs = require('fs');
const http = require('http');
const { createClient } = require('@supabase/supabase-js');

for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
const app = require('../ai-agent/server/server/index.js');

async function main() {
  console.log('=== REPRODUCING PAY NOW WORKFLOW ===');
  
  // 1. Find unpaid invoice
  const { data: invoices, error: invErr } = await admin.from('billing_invoices')
    .select('*, customer:customer_id(*), request:request_id(*)')
    .eq('id', 'b87369e3-d41a-4c1a-a353-37e4ad496cc4');

  if (!invoices || !invoices.length) {
    console.log('Target invoice not found.');
    return;
  }
  const invoice = invoices[0];
  console.log('Target Invoice:', {
    id: invoice.id,
    number: invoice.number,
    total_minor: invoice.total_minor,
    request_id: invoice.request_id,
    customer_id: invoice.customer_id,
    request_status: invoice.request?.status,
    customer_name: invoice.customer?.name,
    customer_email: invoice.customer?.email,
    customer_userId: invoice.customer?.userId
  });

  // 2. Identify client user and obtain Auth JWT
  let userEmail = invoice.customer?.email;
  // If customer has a linked userId, check user email
  if (invoice.customer?.userId) {
    const { data: u } = await admin.from('user').select('*').eq('id', invoice.customer.userId).single();
    if (u) userEmail = u.email;
  }
  console.log('Client User Email for Auth:', userEmail);

  // Generate session for this client
  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: userEmail
  });
  if (!linkData?.properties?.hashed_token) {
    console.log('Error generating link:', linkErr);
    // Maybe client user doesn't exist in auth yet? Check auth users
    const { data: authUsers } = await admin.auth.admin.listUsers();
    console.log('Matching auth user:', authUsers?.users?.find(u => u.email === userEmail));
    return;
  }

  const pub = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
  const otpRes = await pub.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: 'magiclink'
  });
  const clientToken = otpRes.data?.session?.access_token;
  console.log('Client JWT acquired! Length:', clientToken?.length);

  // 3. Start server
  const server = http.createServer(app);
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  console.log('Test server listening on port:', port);

  try {
    // 4. Test calling order creation endpoint:
    // Route 1: POST /api/portal/requests/:id/billing/:invoiceId/cashfree/order
    const url1 = `http://127.0.0.1:${port}/api/portal/requests/${invoice.request_id}/billing/${invoice.id}/cashfree/order`;
    console.log('\n--- Calling Route 1: ---', url1);
    const resp1 = await fetch(url1, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${clientToken}`,
        'Origin': 'http://localhost:3000'
      },
      body: '{}'
    });
    console.log('Route 1 HTTP Status:', resp1.status);
    const text1 = await resp1.text();
    console.log('Route 1 Response Body:', text1);

    // Route 2: POST /api/cashfree/simple-order
    const url2 = `http://127.0.0.1:${port}/api/cashfree/simple-order`;
    console.log('\n--- Calling Route 2 (simple-order): ---', url2);
    const resp2 = await fetch(url2, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${clientToken}`,
        'Origin': 'http://localhost:3000'
      },
      body: JSON.stringify({
        invoiceId: invoice.id,
        amount: invoice.total_minor / 100
      })
    });
    console.log('Route 2 HTTP Status:', resp2.status);
    const text2 = await resp2.text();
    console.log('Route 2 Response Body:', text2);

  } finally {
    server.close();
  }
}

main().catch(console.error);
