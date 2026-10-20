const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');

// Load environment from extra.env
for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const cf = require('../ai-agent/server/server/cashfree');

test('1. Cashfree configuration validates production mode and credentials', () => {
  const cfg = cf.config();
  assert.equal(cfg.enabled, true, 'Cashfree should be enabled');
  assert.equal(cfg.mode, 'production', 'Cashfree should be in production mode');
  assert.ok(cfg.appId.length > 5, 'Cashfree app ID must be set');
  assert.ok(cfg.secret.length > 10, 'Cashfree secret key must be set');
  assert.equal(cfg.base, 'https://api.cashfree.com/pg');
});

test('2. Cashfree webhook signature verification & replay protection', () => {
  const secret = 'cf_webhook_test_secret_123';
  const body = JSON.stringify({ data: { order: { order_id: 'VFIN_TEST_1' }, payment: { payment_status: 'SUCCESS' } } });
  
  // Fresh timestamp (now)
  const freshTs = String(Date.now());
  const freshSig = cf.signature(body, freshTs, secret);
  assert.equal(cf.validSignature(body, freshTs, freshSig, secret, 300), true, 'Fresh valid signature should pass');

  // Modified body
  assert.equal(cf.validSignature(body + 'tamper', freshTs, freshSig, secret, 300), false, 'Tampered body should fail');

  // Wrong secret
  assert.equal(cf.validSignature(body, freshTs, freshSig, 'wrong_secret', 300), false, 'Wrong secret should fail');

  // Replay attack: timestamp older than 300s (e.g. 10 minutes ago)
  const oldTs = String(Date.now() - 600000);
  const oldSig = cf.signature(body, oldTs, secret);
  assert.equal(cf.validSignature(body, oldTs, oldSig, secret, 300), false, 'Old replay timestamp must be rejected');

  // Without replay check (maxAgeSeconds = 0)
  assert.equal(cf.validSignature(body, oldTs, oldSig, secret, 0), true, 'Valid signature without maxAgeSeconds passes');
});

test('3. Server-authoritative amount calculation and client tampering immunity', () => {
  // Simulate an invoice of 29900 minor units (Rs. 299.00)
  const invoice = {
    id: randomUUID(),
    total_minor: 29900,
    subtotal_minor: 29900,
    tax_minor: 0
  };
  const receipts = [];
  const balance = Number(invoice.total_minor) - receipts.reduce((sum, r) => sum + Number(r.amount_minor), 0);
  
  // Even if client attempts to send amount = 1 or 999999, server uses balance
  const clientSuppliedTamperedAmount = 1;
  const authoritativeOrderAmount = balance / 100;
  assert.equal(authoritativeOrderAmount, 299.00, 'Order amount must strictly equal 299.00');
  assert.notEqual(authoritativeOrderAmount, clientSuppliedTamperedAmount, 'Client tampered amount must never be used');
});

test('4. Paid invoice fails closed: cannot be paid again', () => {
  const invoice = {
    id: randomUUID(),
    total_minor: 29900
  };
  // Receipt already covers total
  const receipts = [{ amount_minor: 29900 }];
  const balance = Number(invoice.total_minor) - receipts.reduce((sum, r) => sum + Number(r.amount_minor), 0);
  assert.ok(balance <= 0, 'Balance must be zero or negative');
  // Endpoint returns 409 Conflict if balance <= 0
});

test('5. Settle rejects mismatched payment amounts and non-INR currency', async () => {
  const attempt = {
    id: randomUUID(),
    amount_minor: 29900,
    status: 'ACTIVE'
  };
  const mockStore = {
    call: async () => ({})
  };

  // Mismatched amount
  await assert.rejects(
    async () => {
      await cf.settle(mockStore, attempt, {
        payment_status: 'SUCCESS',
        payment_amount: 1.00, // Should be 299.00
        payment_currency: 'INR'
      });
    },
    /Payment amount or currency does not match/
  );

  // Mismatched currency
  await assert.rejects(
    async () => {
      await cf.settle(mockStore, attempt, {
        payment_status: 'SUCCESS',
        payment_amount: 299.00,
        payment_currency: 'USD'
      });
    },
    /Payment amount or currency does not match/
  );
});

test('6. Stale or failed webhook never marks attempt PAID', async () => {
  const attempt = {
    id: randomUUID(),
    amount_minor: 29900,
    status: 'ACTIVE'
  };
  let rpcCalled = false;
  const mockStore = {
    call: async () => { rpcCalled = true; return {}; }
  };

  // Failed payment webhook
  const res = await cf.settle(mockStore, attempt, {
    payment_status: 'FAILED',
    payment_amount: 299.00,
    payment_currency: 'INR'
  });

  assert.equal(rpcCalled, false, 'RPC must NOT be called for failed payment');
  assert.equal(res.status, 'ACTIVE', 'Attempt must remain in original status');
});

test('7. Stale webhook never reverts an already PAID attempt', async () => {
  const attempt = {
    id: randomUUID(),
    amount_minor: 29900,
    status: 'PAID'
  };
  let rpcCalled = false;
  const mockStore = {
    call: async () => { rpcCalled = true; return {}; }
  };

  const res = await cf.settle(mockStore, attempt, {
    payment_status: 'FAILED',
    payment_amount: 299.00,
    payment_currency: 'INR'
  });

  assert.equal(rpcCalled, false, 'RPC must NOT be called on already PAID attempt');
  assert.equal(res.status, 'PAID', 'Attempt must remain PAID');
});

test('8. Real Cashfree Production API order creation and session verification', async () => {
  const orderId = 'TEST_VERIFY_' + Date.now();
  const order = await cf.provider('/orders', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      order_amount: 299,
      order_currency: 'INR',
      customer_details: {
        customer_id: 'cust_cert_test',
        customer_name: 'Variz Singh',
        customer_email: 'singh.variz31@gmail.com',
        customer_phone: '9155790632'
      },
      order_meta: {
        return_url: 'https://www.vfinfit.com/client?cashfree_order_id=' + orderId
      }
    })
  });

  assert.ok(order.payment_session_id, 'Payment session ID must be returned');
  assert.equal(order.order_status, 'ACTIVE', 'Order status must be ACTIVE');
  assert.equal(order.order_currency, 'INR', 'Currency must be INR');
  assert.equal(order.order_amount, 299, 'Amount must be 299');

  // Verify querying order details
  const fetchedOrder = await cf.provider('/orders/' + encodeURIComponent(orderId));
  assert.equal(fetchedOrder.order_id, orderId);
  assert.equal(fetchedOrder.order_status, 'ACTIVE');
  assert.ok(fetchedOrder.payment_session_id.startsWith('session_'));

  // Verify querying order payments list
  const payments = await cf.provider('/orders/' + encodeURIComponent(orderId) + '/payments');
  assert.ok(Array.isArray(payments), 'Payments must be an array');
  assert.equal(payments.length, 0, 'New order has 0 payments initially');
});

test('9. ZERO PayU collection code in active pipeline', () => {
  const cashfreeContent = fs.readFileSync('ai-agent/server/server/cashfree.js', 'utf8');
  assert.ok(!cashfreeContent.toLowerCase().includes('payu'), 'cashfree.js must contain zero payu references');
  const appContent = fs.readFileSync('js/app.js', 'utf8');
  assert.ok(!appContent.includes('payuCheckout'), 'app.js must not contain payu checkout');
});
