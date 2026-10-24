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

test('TEST 1 & 2: Successful Cashfree payment advances application PAYMENT_PENDING -> PROCESSING with receipt', async () => {
  const reqId = randomUUID();
  const invId = randomUUID();
  const customerUserId = randomUUID();
  
  let appStatus = 'PAYMENT_PENDING';
  let historyWritten = [];
  let notificationWritten = [];
  let receiptCreated = false;
  let attemptStatus = 'ACTIVE';

  const mockStore = {
    call: async (path, options = {}) => {
      if (path === '/rest/v1/rpc/portal_reconcile_cashfree_payment') {
        attemptStatus = 'PAID';
        receiptCreated = true;
        return {
          attempt: { id: randomUUID(), status: 'PAID' },
          receipt: { id: randomUUID(), number: 'RC-2026-0000099', amount_minor: 149900 }
        };
      }
      if (path === '/rest/v1/application_history') {
        const body = JSON.parse(options.body);
        historyWritten.push(body);
        return [body];
      }
      if (path === '/rest/v1/portal_notifications') {
        const body = JSON.parse(options.body);
        notificationWritten.push(body);
        return [body];
      }
      return {};
    },
    rows: async (query) => {
      if (query.startsWith('service_request?')) {
        return [{ id: reqId, status: appStatus, customerId: 'cust-1' }];
      }
      if (query.startsWith('billing_invoices?')) {
        return [{ id: invId, request_id: reqId, total_minor: 149900 }];
      }
      if (query.startsWith('billing_receipts?')) {
        return receiptCreated ? [{ id: 'rc-1', invoice_id: invId, amount_minor: 149900 }] : [];
      }
      return [];
    },
    patch: async (query, value) => {
      if (query.includes('service_request')) {
        assert.equal(value.status, 'PROCESSING');
        assert.equal(value.review_started_at, undefined, 'Must not write non-existent review_started_at');
        appStatus = value.status;
        return [{ id: reqId, status: appStatus }];
      }
      return [];
    }
  };

  const attempt = {
    id: randomUUID(),
    order_id: 'VFIN_TEST_ORDER_1',
    request_id: reqId,
    invoice_id: invId,
    customer_user_id: customerUserId,
    amount_minor: 149900,
    status: 'ACTIVE'
  };

  const payment = {
    payment_status: 'SUCCESS',
    order_status: 'PAID',
    payment_amount: 1499.00,
    payment_currency: 'INR',
    cf_payment_id: 'cf_pay_test_001'
  };

  const res = await cf.settle(mockStore, attempt, payment);
  assert.equal(receiptCreated, true, 'Receipt must be generated');
  assert.equal(appStatus, 'PROCESSING', 'Application must advance to PROCESSING');
  assert.equal(res.applicationStatus, 'PROCESSING');
  assert.equal(historyWritten.length, 1, 'Audit history must be recorded');
  assert.equal(historyWritten[0].previous_status, 'PAYMENT_PENDING');
  assert.equal(historyWritten[0].new_status, 'PROCESSING');
  assert.equal(notificationWritten.length, 1, 'Portal notification must be queued');
  assert.equal(notificationWritten[0].event_key, `PAYMENT_PROCESSING:${reqId}`);
});

test('TEST 3 & 4 & 9: Duplicate webhook / verification is safe and idempotent', async () => {
  const reqId = randomUUID();
  const invId = randomUUID();
  const customerUserId = randomUUID();

  let patchCount = 0;
  let historyCount = 0;
  let rpcCallCount = 0;

  const mockStore = {
    call: async (path) => {
      if (path === '/rest/v1/rpc/portal_reconcile_cashfree_payment') {
        rpcCallCount++;
        return { attempt: { status: 'PAID' }, receipt: { id: 'rc-1' } };
      }
      if (path === '/rest/v1/application_history') {
        historyCount++;
        return [];
      }
      return {};
    },
    rows: async (query) => {
      if (query.startsWith('service_request?')) {
        // Already PROCESSING
        return [{ id: reqId, status: 'PROCESSING', customerId: 'cust-1' }];
      }
      return [];
    },
    patch: async () => {
      patchCount++;
      return [];
    }
  };

  const alreadyPaidAttempt = {
    id: randomUUID(),
    order_id: 'VFIN_TEST_ORDER_DUP',
    request_id: reqId,
    invoice_id: invId,
    customer_user_id: customerUserId,
    amount_minor: 149900,
    status: 'PAID' // Already settled
  };

  const payment = {
    payment_status: 'SUCCESS',
    payment_amount: 1499.00,
    payment_currency: 'INR',
    cf_payment_id: 'cf_pay_test_001'
  };

  // Call settle twice
  const res1 = await cf.settle(mockStore, alreadyPaidAttempt, payment);
  const res2 = await cf.settle(mockStore, alreadyPaidAttempt, payment);

  assert.equal(rpcCallCount, 0, 'Must NOT re-execute reconciliation RPC on already PAID attempt');
  assert.equal(patchCount, 0, 'Must NOT re-patch application when already in PROCESSING');
  assert.equal(historyCount, 0, 'Must NOT insert duplicate application history');
  assert.equal(res1.applicationStatus, 'PROCESSING');
  assert.equal(res2.applicationStatus, 'PROCESSING');
});

test('TEST 5: Wrong payment amount cannot advance application', async () => {
  const reqId = randomUUID();
  let patchCalled = false;
  const mockStore = {
    patch: async () => { patchCalled = true; }
  };

  const attempt = {
    id: randomUUID(),
    request_id: reqId,
    amount_minor: 149900,
    status: 'ACTIVE'
  };

  const tamperedPayment = {
    payment_status: 'SUCCESS',
    payment_amount: 1.00, // Tampered: 1.00 instead of 1499.00
    payment_currency: 'INR'
  };

  await assert.rejects(
    async () => {
      await cf.settle(mockStore, attempt, tamperedPayment);
    },
    /Payment amount or currency does not match/
  );

  assert.equal(patchCalled, false, 'Application must never be patched on wrong amount');
});

test('TEST 6 & 7: Failed or cancelled Cashfree payment never advances application', async () => {
  let patchCalled = false;
  let rpcCalled = false;
  const mockStore = {
    call: async () => { rpcCalled = true; },
    patch: async () => { patchCalled = true; }
  };

  const attempt = {
    id: randomUUID(),
    amount_minor: 149900,
    status: 'ACTIVE'
  };

  // Failed payment
  const resFailed = await cf.settle(mockStore, attempt, {
    payment_status: 'FAILED',
    payment_amount: 1499.00,
    payment_currency: 'INR'
  });
  assert.equal(rpcCalled, false);
  assert.equal(patchCalled, false);
  assert.equal(resFailed.status, 'ACTIVE');

  // Cancelled payment / USER_DROPPED
  const resCancelled = await cf.settle(mockStore, attempt, {
    payment_status: 'USER_DROPPED',
    order_status: 'ACTIVE',
    payment_amount: 1499.00,
    payment_currency: 'INR'
  });
  assert.equal(rpcCalled, false);
  assert.equal(patchCalled, false);
  assert.equal(resCancelled.status, 'ACTIVE');
});

test('TEST 8: One of multiple invoices unpaid keeps application in PAYMENT_PENDING', async () => {
  const reqId = randomUUID();
  const inv1 = randomUUID();
  const inv2 = randomUUID();
  let appStatus = 'PAYMENT_PENDING';

  const mockStore = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) {
        return [{ id: reqId, status: appStatus }];
      }
      if (query.startsWith('billing_invoices?')) {
        // Two invoices for this application: 749900 (Rs. 7499) + 100 (Rs. 1) = 750000
        return [
          { id: inv1, request_id: reqId, total_minor: 749900 },
          { id: inv2, request_id: reqId, total_minor: 100 }
        ];
      }
      if (query.startsWith('billing_receipts?')) {
        // Only inv2 was paid (100 minor units). inv1 is still unpaid.
        return [{ id: 'rc-1', invoice_id: inv2, amount_minor: 100 }];
      }
      return [];
    },
    patch: async (query, value) => {
      appStatus = value.status;
      return [{ id: reqId, status: appStatus }];
    }
  };

  const res = await cf.advanceApplicationIfPaid(mockStore, reqId, 'user-1');
  assert.equal(appStatus, 'PAYMENT_PENDING', 'Application MUST remain PAYMENT_PENDING because invoice 1 is unpaid');
  assert.equal(res.applicationStatus, 'PAYMENT_PENDING');
  assert.equal(res.transitioned, false);
  assert.equal(res.remainingBalanceMinor, '749900', 'Remaining balance must match exactly in paise');
});

test('TEST 8b: When all multiple invoices are fully paid, application transitions to PROCESSING', async () => {
  const reqId = randomUUID();
  const inv1 = randomUUID();
  const inv2 = randomUUID();
  let appStatus = 'PAYMENT_PENDING';
  let historyWritten = [];

  const mockStore = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) {
        return [{ id: reqId, status: appStatus }];
      }
      if (query.startsWith('billing_invoices?')) {
        return [
          { id: inv1, request_id: reqId, total_minor: 749900 },
          { id: inv2, request_id: reqId, total_minor: 100 }
        ];
      }
      if (query.startsWith('billing_receipts?')) {
        // Both invoices paid!
        return [
          { id: 'rc-1', invoice_id: inv1, amount_minor: 749900 },
          { id: 'rc-2', invoice_id: inv2, amount_minor: 100 }
        ];
      }
      return [];
    },
    patch: async (query, value) => {
      appStatus = value.status;
      return [{ id: reqId, status: appStatus }];
    },
    call: async (path, options = {}) => {
      if (path === '/rest/v1/application_history') {
        historyWritten.push(JSON.parse(options.body));
      }
      return {};
    }
  };

  const res = await cf.advanceApplicationIfPaid(mockStore, reqId, 'user-1');
  assert.equal(appStatus, 'PROCESSING', 'Application MUST advance to PROCESSING when all invoices are paid');
  assert.equal(res.transitioned, true);
  assert.equal(historyWritten.length, 1);
  assert.equal(historyWritten[0].new_status, 'PROCESSING');
});

test('TEST 10: Receipt generation failure does not mark application PROCESSING', async () => {
  const reqId = randomUUID();
  let patchCalled = false;

  const mockStore = {
    call: async (path) => {
      if (path === '/rest/v1/rpc/portal_reconcile_cashfree_payment') {
        throw new Error('Database constraint violation: duplicate reference');
      }
      return {};
    },
    patch: async () => {
      patchCalled = true;
    }
  };

  const attempt = {
    id: randomUUID(),
    request_id: reqId,
    amount_minor: 149900,
    status: 'ACTIVE'
  };

  await assert.rejects(
    async () => {
      await cf.settle(mockStore, attempt, {
        payment_status: 'SUCCESS',
        payment_amount: 1499.00,
        payment_currency: 'INR',
        cf_payment_id: 'cf_fail_test'
      });
    },
    /duplicate reference/
  );

  assert.equal(patchCalled, false, 'Application must NOT be patched if receipt generation fails');
});

test('TEST 16 & 17: Payment verification succeeds even if notification or email worker fails', async () => {
  const reqId = randomUUID();
  let appStatus = 'PAYMENT_PENDING';

  const mockStore = {
    call: async (path) => {
      if (path === '/rest/v1/rpc/portal_reconcile_cashfree_payment') {
        return { attempt: { status: 'PAID' }, receipt: { id: 'rc-1' } };
      }
      if (path === '/rest/v1/portal_notifications') {
        // Simulate notification service outage
        throw new Error('Notification network timeout 503');
      }
      if (path === '/rest/v1/application_history') {
        return [];
      }
      return {};
    },
    rows: async (query) => {
      if (query.startsWith('service_request?')) return [{ id: reqId, status: appStatus }];
      if (query.startsWith('billing_invoices?')) return [{ id: 'inv-1', request_id: reqId, total_minor: 149900 }];
      if (query.startsWith('billing_receipts?')) return [{ id: 'rc-1', invoice_id: 'inv-1', amount_minor: 149900 }];
      return [];
    },
    patch: async (query, value) => {
      appStatus = value.status;
      return [{ id: reqId, status: appStatus }];
    }
  };

  const attempt = {
    id: randomUUID(),
    request_id: reqId,
    amount_minor: 149900,
    status: 'ACTIVE',
    customer_user_id: 'user-notif-fail'
  };

  const res = await cf.settle(mockStore, attempt, {
    payment_status: 'SUCCESS',
    payment_amount: 1499.00,
    payment_currency: 'INR',
    cf_payment_id: 'cf_notif_test'
  });

  assert.equal(appStatus, 'PROCESSING', 'Financial & application state transition must succeed even if notification fails');
  assert.equal(res.applicationStatus, 'PROCESSING');
});

test('TEST 19 & 20: Zero frontend status mutation to PROCESSING and Zero PayU code', () => {
  const appJs = fs.readFileSync('js/app.js', 'utf8');
  assert.ok(!appJs.includes('application.status = "PROCESSING"'), 'Client must never mutate application.status directly');
  assert.ok(!appJs.includes("status: 'PROCESSING'"), 'Client must never patch status to PROCESSING');
  assert.ok(!appJs.includes('payuCheckout'), 'Zero PayU checkout in app.js');
  
  const cfJs = fs.readFileSync('ai-agent/server/server/cashfree.js', 'utf8');
  assert.ok(!cfJs.toLowerCase().includes('payu'), 'cashfree.js must contain zero payu references');
});
