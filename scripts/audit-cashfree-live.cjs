const fs = require('fs');

for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const cf = require('../ai-agent/server/server/cashfree');
console.log('CF Config:', cf.config());

async function check() {
  try {
    console.log('Testing Cashfree provider endpoint...');
    const res = await fetch('https://api.cashfree.com/pg/orders/TEST_ORDER_NONEXISTENT', {
      headers: {
        'x-api-version': '2025-01-01',
        'x-client-id': process.env.CASHFREE_APP_ID,
        'x-client-secret': process.env.CASHFREE_SECRET_KEY
      }
    });
    const data = await res.json();
    console.log('Cashfree API HTTP status:', res.status);
    console.log('Cashfree API response:', data);
  } catch (err) {
    console.error('Cashfree check failed:', err);
  }
}

check();
