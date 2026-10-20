const test = require('node:test');
const assert = require('node:assert/strict');
const { installPortal } = require('../ai-agent/server/server/portal');

const TEST_REQ_ID = '11111111-1111-4111-8111-111111111111';
const TEST_SERVICE_ID = '22222222-2222-4222-8222-222222222222';
const TEST_CUSTOMER_ID = '33333333-3333-4333-8333-333333333333';
const TEST_UNPRICED_REQ_ID = '44444444-4444-4444-8444-444444444444';
const TEST_UNPRICED_SERVICE_ID = '55555555-5555-4555-8555-555555555555';

function mockApp() {
  const routes = new Map();
  const app = {
    get: (p, h) => routes.set(`GET ${p}`, h),
    post: (p, h) => routes.set(`POST ${p}`, h),
    patch: (p, h) => routes.set(`PATCH ${p}`, h),
    put: (p, h) => routes.set(`PUT ${p}`, h),
    delete: (p, h) => routes.set(`DELETE ${p}`, h)
  };
  return { app, routes };
}

function mockRes() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

test('1. Admin approval endpoint requires ADMIN role', async () => {
  const { app, routes } = mockApp();
  const store = {
    rows: async () => [{ id: TEST_REQ_ID, customerId: TEST_CUSTOMER_ID, status: 'SUBMITTED', serviceId: TEST_SERVICE_ID }],
    call: async () => ({})
  };
  installPortal(app, { wrap: fn => fn, store });
  const handler = routes.get('POST /api/portal/requests/:id/approve');

  // Customer attempt: 403 Forbidden
  const clientRes = mockRes();
  await handler({ authUser: { id: 'usr-client', role: 'CUSTOMER' }, params: { id: TEST_REQ_ID } }, clientRes);
  assert.equal(clientRes.statusCode, 403);
  assert.match(clientRes.body.error, /Administrator/i);
});

test('2 & 3 & 6. Approval creates invoice, changes status to PAYMENT_PENDING, and returns portalApproval=true', async () => {
  const { app, routes } = mockApp();
  let statusUpdateCalled = false;
  let invoiceIssuedCalled = false;
  let notificationQueued = false;

  const mockReq = {
    id: TEST_REQ_ID,
    customerId: TEST_CUSTOMER_ID,
    serviceId: TEST_SERVICE_ID,
    status: 'SUBMITTED'
  };

  const store = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) return [mockReq];
      if (query.startsWith('billing_invoices?')) return [];
      if (query.startsWith('service?')) return [{ id: TEST_SERVICE_ID, name: 'Income Tax Return (ITR Filing)' }];
      if (query.startsWith('service_pricing?')) return [{ basePrice: 1499, isActive: true }];
      if (query.startsWith('customer?')) return [{ id: TEST_CUSTOMER_ID, userId: 'usr-cust-1', email: 'client@example.com', name: 'Client One' }];
      return [];
    },
    call: async (path, opts) => {
      if (path === '/rest/v1/rpc/portal_issue_invoice') {
        invoiceIssuedCalled = true;
        const body = JSON.parse(opts.body);
        return {
          id: body.invoice_id,
          number: 'VF-2026-0001234',
          total_minor: body.details.total_minor,
          subtotal_minor: body.details.subtotal_minor
        };
      }
      if (path === '/rest/v1/rpc/portal_update_request') {
        statusUpdateCalled = true;
        return { success: true };
      }
      if (path === '/rest/v1/portal_notifications') {
        notificationQueued = true;
        return { success: true };
      }
      return {};
    },
    patch: async () => []
  };

  installPortal(app, { wrap: fn => fn, store });
  const handler = routes.get('POST /api/portal/requests/:id/approve');

  const res = mockRes();
  await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: TEST_REQ_ID } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.portalApproval, true, 'Must return portalApproval: true');
  assert.equal(res.body.request.status, 'PAYMENT_PENDING', 'Request status must be PAYMENT_PENDING');
  assert.equal(res.body.request.workflow.stageNumber, 2, 'Stage must advance to Stage 2');
  assert.equal(invoiceIssuedCalled, true, 'portal_issue_invoice must be called');
  assert.equal(statusUpdateCalled, true, 'portal_update_request must be called');
  assert.equal(notificationQueued, true, 'portal_notifications must be queued');
  assert.equal(res.body.invoice.number, 'VF-2026-0001234');
  assert.equal(res.body.invoice.total_minor, 149900);
});

test('7 & 8. Idempotency: Double approval reuses existing invoice and prevents duplicate invoices', async () => {
  const { app, routes } = mockApp();
  let invoiceCalls = 0;

  const existingInvoice = {
    id: 'inv-existing-001',
    number: 'VF-2026-0000001',
    request_id: TEST_REQ_ID,
    total_minor: 149900
  };

  const store = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) return [{ id: TEST_REQ_ID, customerId: TEST_CUSTOMER_ID, serviceId: TEST_SERVICE_ID, status: 'PAYMENT_PENDING' }];
      if (query.startsWith('billing_invoices?')) return [existingInvoice];
      if (query.startsWith('service?')) return [{ id: TEST_SERVICE_ID, name: 'Income Tax Return (ITR Filing)' }];
      if (query.startsWith('service_pricing?')) return [{ basePrice: 1499, isActive: true }];
      if (query.startsWith('customer?')) return [{ id: TEST_CUSTOMER_ID, userId: 'usr-cust-1', email: 'client@example.com' }];
      return [];
    },
    call: async (path) => {
      if (path === '/rest/v1/rpc/portal_issue_invoice') {
        invoiceCalls++;
      }
      return {};
    },
    patch: async () => []
  };

  installPortal(app, { wrap: fn => fn, store });
  const handler = routes.get('POST /api/portal/requests/:id/approve');

  // First call
  const res1 = mockRes();
  await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: TEST_REQ_ID } }, res1);
  assert.equal(res1.statusCode, 200);
  assert.equal(res1.body.portalApproval, true);
  assert.equal(res1.body.invoice.id, 'inv-existing-001');

  // Second call (double click)
  const res2 = mockRes();
  await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: TEST_REQ_ID } }, res2);
  assert.equal(res2.statusCode, 200);
  assert.equal(res2.body.portalApproval, true);
  assert.equal(res2.body.invoice.id, 'inv-existing-001');

  assert.equal(invoiceCalls, 0, 'No new invoice should be issued when invoice already exists');
});

test('11. Zero or unconfigured pricing fails closed with HTTP 409', async () => {
  const { app, routes } = mockApp();
  const store = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) return [{ id: TEST_UNPRICED_REQ_ID, customerId: TEST_CUSTOMER_ID, serviceId: TEST_UNPRICED_SERVICE_ID, status: 'SUBMITTED' }];
      if (query.startsWith('billing_invoices?')) return [];
      if (query.startsWith('service?')) return [{ id: TEST_UNPRICED_SERVICE_ID, name: 'Free Consultation' }];
      if (query.startsWith('service_pricing?')) return []; // No pricing configured
      return [];
    },
    call: async () => ({})
  };

  installPortal(app, { wrap: fn => fn, store });
  const handler = routes.get('POST /api/portal/requests/:id/approve');

  const res = mockRes();
  await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: TEST_UNPRICED_REQ_ID } }, res);

  assert.equal(res.statusCode, 409, 'Must return 409 Conflict when service has no price');
  assert.match(res.body.error, /no active price configured/i);
});

test('10 & 14. GET /api/portal/data enriches requests with invoice amount and catalog prices', async () => {
  const { app, routes } = mockApp();
  const store = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) {
        return [
          { id: TEST_REQ_ID, serviceId: TEST_SERVICE_ID, customerId: TEST_CUSTOMER_ID, status: 'PAYMENT_PENDING' },
          { id: TEST_UNPRICED_REQ_ID, serviceId: TEST_UNPRICED_SERVICE_ID, customerId: TEST_CUSTOMER_ID, status: 'SUBMITTED' }
        ];
      }
      if (query.startsWith('service?')) {
        return [
          { id: TEST_SERVICE_ID, name: 'ITR Filing', service_pricing: [{ basePrice: 1499, isActive: true }] },
          { id: TEST_UNPRICED_SERVICE_ID, name: 'GST Returns', service_pricing: [{ basePrice: 2999, isActive: true }] }
        ];
      }
      if (query.startsWith('billing_invoices?')) {
        return [{ id: 'inv-1', request_id: TEST_REQ_ID, total_minor: 149900, number: 'VF-2026-0000001' }];
      }
      if (query.startsWith('billing_receipts?')) return [];
      if (query.startsWith('customer?')) return [{ id: TEST_CUSTOMER_ID, name: 'Test Client' }];
      if (query.startsWith('portal_notifications?')) return [];
      if (query.startsWith('service_deliverable?')) return [];
      return [];
    },
    call: async () => ({})
  };

  installPortal(app, { wrap: fn => fn, store });
  const handler = routes.get('GET /api/portal/data');

  const res = mockRes();
  await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, query: {} }, res);

  assert.equal(res.statusCode, 200);
  const requests = res.body.requests;
  assert.equal(requests.length, 2);

  const billed = requests.find(r => r.id === TEST_REQ_ID);
  assert.equal(billed.totalAmount, 1499, 'Billed request must have invoice amount');
  assert.equal(billed.hasInvoice, true);
  assert.equal(billed.invoiceNumber, 'VF-2026-0000001');

  const unbilled = requests.find(r => r.id === TEST_UNPRICED_REQ_ID);
  assert.equal(unbilled.totalAmount, 2999, 'Unbilled request must have catalog price');
  assert.equal(unbilled.hasInvoice, false);
});
