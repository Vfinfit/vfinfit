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
  const server = http.createServer(app);
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  process.env.ENFORCE_ADMIN_MFA = 'false';

  try {
    const { data: linkData } = await admin.auth.admin.generateLink({ type: 'magiclink', email: 'admin@finfit.in' });
    const pub = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
    const { data: { session } } = await pub.auth.verifyOtp({ token_hash: linkData.properties.hashed_token, type: 'magiclink' });

    const resp = await fetch(`http://127.0.0.1:${port}/api/portal/data`, {
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Origin': 'http://localhost:3000'
      }
    });

    const data = await resp.json();
    console.log('HTTP Status:', resp.status);
    console.log('Total requests returned:', data.requests?.length);

    const target = (data.requests || []).find(r => r.id === '60b69353-f78e-40ab-93cc-00c3b840c9bd');
    console.log('Target Request in Portal Data:', {
      id: target?.id,
      service: target?.service?.name,
      status: target?.status,
      stageName: target?.stageName,
      progressPercent: target?.progressPercent,
      totalAmount: target?.totalAmount,
      amount: target?.amount,
      hasInvoice: target?.hasInvoice,
      invoiceNumber: target?.invoice?.number,
      invoiceTotalMinor: target?.invoice?.total_minor
    });

    if (target?.amount !== 299 || target?.totalAmount !== 299) {
      throw new Error(`Expected amount 299, got amount=${target?.amount}, totalAmount=${target?.totalAmount}`);
    }
    if (!target?.invoice || target?.invoice?.total_minor !== 29900) {
      throw new Error(`Expected invoice with total_minor 29900, got ${JSON.stringify(target?.invoice)}`);
    }

    console.log('\n>>> GET /api/portal/data VERIFIED 100% AUTHORITATIVE! <<<');
  } finally {
    server.close();
  }
}

main().catch(err => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
