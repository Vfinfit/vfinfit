const fs = require('fs');

for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const cf = require('../ai-agent/server/server/cashfree');

async function test() {
  const orderId = 'TEST_' + Date.now();
  const order = await cf.provider('/orders', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      order_amount: 299,
      order_currency: 'INR',
      customer_details: {
        customer_id: 'cust_test_1',
        customer_name: 'Variz Singh',
        customer_email: 'singh.variz31@gmail.com',
        customer_phone: '9155790632'
      },
      order_meta: {
        return_url: 'https://www.vfinfit.com/client?cashfree_order_id=' + orderId
      }
    })
  });
  console.log('Order created:', order.order_id);
  console.log('Session ID:', order.payment_session_id);

  // Send exact form post that Cashfree SDK sends
  const body = new URLSearchParams({
    payment_session_id: order.payment_session_id,
    x_request_id: 'x_request_id_form_atom',
    form_id: 'form_id_atom',
    platform: 'jsxx-c-2026.10.05-x-d-c-151-w-10.0',
    checkForPayFast: 'false',
    time_spent_on_page: '9752'
  }).toString();

  const viewRes = await fetch('https://api.cashfree.com/pg/view/sessions/checkout', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'origin': 'https://www.vfinfit.com',
      'referer': 'https://www.vfinfit.com/',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    },
    body
  });

  console.log('View status:', viewRes.status);
  const text = await viewRes.text();
  console.log('--- FULL RESPONSE HTML ---');
  console.log(text);
}

test().catch(console.error);
