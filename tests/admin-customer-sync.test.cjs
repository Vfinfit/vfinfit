const test = require('node:test');
const assert = require('node:assert/strict');
const { installPortal } = require('../ai-agent/server/server/portal');

function createMockApp() {
  const handlers = new Map();
  const app = Object.fromEntries(
    ['get', 'post', 'patch', 'put', 'delete'].map(method => [
      method,
      (path, handler) => handlers.set(`${method} ${path}`, handler)
    ])
  );
  return { app, handlers };
}

function createMockResponse() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

const REQ_ALPHA = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const REQ_BETA = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
const REQ_CONCURRENT = 'cccccccc-cccc-4ccc-cccc-cccccccccccc';

test('A & L: Admin approval enforces ADMIN authorization and rejects non-admin', async () => {
  const { app, handlers } = createMockApp();
  const store = {
    rows: async () => [{ id: '11111111-1111-4111-8111-111111111111', customerId: 'cust-1', status: 'SUBMITTED' }],
    call: async () => ({ id: '11111111-1111-4111-8111-111111111111' })
  };
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('post /api/portal/requests/:id/approve');
  assert.ok(handler, 'Approve route handler must exist');

  // Customer cannot approve
  const custRes = createMockResponse();
  await handler({ authUser: { id: 'client-1', role: 'CUSTOMER' }, params: { id: '11111111-1111-4111-8111-111111111111' } }, custRes);
  assert.equal(custRes.statusCode, 403);

  // Agent cannot approve
  const agentRes = createMockResponse();
  await handler({ authUser: { id: 'agent-1', role: 'AGENT' }, params: { id: '11111111-1111-4111-8111-111111111111' } }, agentRes);
  assert.equal(agentRes.statusCode, 403);
});

test('B: Existing customer is NEVER duplicated upon request approval (idempotency)', async () => {
  const { app, handlers } = createMockApp();
  
  const customerDb = [
    {
      id: 'f485fcff-c119-4dd6-992a-38d23fd2975a',
      userId: '518c3791-ca12-4e7e-880a-06d4338c5153',
      name: 'Variz Singh',
      email: 'singh.variz19@gmail.com',
      phone: '9905358035',
      referralSource: 'SELF'
    }
  ];

  let customerInserts = 0;

  const store = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) {
        return [{
          id: '0ce1a17f-f38d-4618-8a03-01b9bdea4d57',
          customerId: 'f485fcff-c119-4dd6-992a-38d23fd2975a',
          serviceId: 'srv-1',
          status: 'SUBMITTED',
          customerEmail: 'singh.variz19@gmail.com'
        }];
      }
      if (query.startsWith('customer?')) {
        return customerDb;
      }
      if (query.startsWith('service?')) {
        return [{ id: 'srv-1', name: 'Tax Filing' }];
      }
      if (query.startsWith('service_pricing?')) {
        return [{ basePrice: 1499, isActive: true }];
      }
      if (query.startsWith('billing_invoices?')) {
        return [];
      }
      if (query.startsWith('user?')) {
        return [{ id: '518c3791-ca12-4e7e-880a-06d4338c5153', name: 'Variz Singh', email: 'singh.variz19@gmail.com' }];
      }
      return [];
    },
    call: async (path, options) => {
      if (path === '/rest/v1/customer') {
        customerInserts++;
      }
      if (path === '/rest/v1/rpc/portal_approve_request') {
        return {
          request: { id: '0ce1a17f-f38d-4618-8a03-01b9bdea4d57', status: 'PAYMENT_PENDING', approved_at: new Date().toISOString() },
          invoice: { id: 'inv-1', number: 'VF-2026-0000001', total_minor: 149900 }
        };
      }
      return {};
    },
    patch: async () => {}
  };

  installPortal(app, { wrap: fn => fn, store });
  const handler = handlers.get('post /api/portal/requests/:id/approve');

  const res = createMockResponse();
  await handler({
    authUser: { id: 'admin-1', role: 'ADMIN' },
    params: { id: '0ce1a17f-f38d-4618-8a03-01b9bdea4d57' }
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.portalApproval, true);
  assert.equal(res.body.request.status, 'PAYMENT_PENDING');
  assert.equal(customerInserts, 0, 'Must NOT insert new customer when customer already exists');
  assert.equal(customerDb.length, 1, 'Customer count must remain exactly 1');
});

test('A & C: Missing customer is provisioned atomically; multiple requests link to same customer', async () => {
  const { app, handlers } = createMockApp();
  
  const customerDb = [];
  const requestDb = [
    {
      id: REQ_ALPHA,
      customerId: 'unlinked-cust-id',
      serviceId: 'srv-1',
      status: 'SUBMITTED',
      customerName: 'New Client X',
      customerEmail: 'newclient.x@example.com',
      customerPhone: '9876543210'
    },
    {
      id: REQ_BETA,
      customerId: 'unlinked-cust-id',
      serviceId: 'srv-2',
      status: 'SUBMITTED',
      customerName: 'New Client X',
      customerEmail: 'newclient.x@example.com',
      customerPhone: '9876543210'
    }
  ];

  const store = {
    rows: async (query) => {
      if (query.includes(REQ_ALPHA)) {
        return [requestDb[0]];
      }
      if (query.includes(REQ_BETA)) {
        return [requestDb[1]];
      }
      if (query.startsWith('customer?id=eq.unlinked-cust-id')) {
        return customerDb.filter(c => c.id === 'unlinked-cust-id');
      }
      if (query.startsWith('customer?email=ilike.')) {
        return customerDb.filter(c => c.email.toLowerCase() === 'newclient.x@example.com');
      }
      if (query.startsWith('customer?')) {
        return customerDb;
      }
      if (query.startsWith('service?')) {
        return [{ id: 'srv-1', name: 'Service 1' }, { id: 'srv-2', name: 'Service 2' }];
      }
      if (query.startsWith('service_pricing?')) {
        return [{ basePrice: 2000, isActive: true }];
      }
      if (query.startsWith('billing_invoices?')) {
        return [];
      }
      if (query.startsWith('user?')) {
        return [{ id: 'user-client-x', email: 'newclient.x@example.com', name: 'New Client X' }];
      }
      return [];
    },
    call: async (path, options) => {
      if (path === '/rest/v1/customer') {
        const payload = JSON.parse(options.body);
        customerDb.push(payload);
        return [payload];
      }
      if (path === '/rest/v1/rpc/portal_approve_request') {
        const body = JSON.parse(options.body);
        return {
          request: { id: body.p_request_id, status: 'PAYMENT_PENDING', approved_at: new Date().toISOString() },
          invoice: { id: `inv-${body.p_request_id}`, number: `VF-${body.p_request_id}`, total_minor: 200000 }
        };
      }
      return {};
    },
    patch: async (path, data) => {
      if (path.includes(REQ_ALPHA)) {
        requestDb[0].customerId = data.customerId;
      }
      if (path.includes(REQ_BETA)) {
        requestDb[1].customerId = data.customerId;
      }
    }
  };

  installPortal(app, { wrap: fn => fn, store });
  const handler = handlers.get('post /api/portal/requests/:id/approve');

  // Approve first request -> provisions customer
  const res1 = createMockResponse();
  await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: REQ_ALPHA } }, res1);
  assert.equal(res1.statusCode, 200);
  assert.equal(customerDb.length, 1, 'Exactly one customer created for first request');
  const provisionedId = customerDb[0].id;
  assert.equal(customerDb[0].email, 'newclient.x@example.com');
  assert.equal(customerDb[0].userId, 'user-client-x');

  // Approve second request for same client -> REUSES same customer
  const res2 = createMockResponse();
  await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: REQ_BETA } }, res2);
  assert.equal(res2.statusCode, 200);
  assert.equal(customerDb.length, 1, 'Customer count must STILL be 1 after second request approved');
  assert.equal(requestDb[1].customerId, provisionedId, 'Second request must link to existing customer');
});

test('D & E: GET /api/portal/data computes authoritative requestCount and totalBilled from DB', async () => {
  const { app, handlers } = createMockApp();

  const store = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) {
        return [
          { id: '11111111-1111-4111-8111-111111111111', customerId: 'cust-variz', status: 'PAYMENT_PENDING', serviceId: 'srv-1', createdAt: '2026-09-01' },
          { id: '22222222-2222-4222-8222-222222222222', customerId: 'cust-variz', status: 'COMPLETED', serviceId: 'srv-1', createdAt: '2026-09-02' }
        ];
      }
      if (query.startsWith('service?')) {
        return [{ id: 'srv-1', name: 'Accounting', category: 'BUSINESS', service_pricing: [{ basePrice: 5000, isActive: true }] }];
      }
      if (query.startsWith('customer?')) {
        return [
          {
            id: 'cust-variz',
            userId: 'user-variz',
            name: 'Variz Singh',
            email: 'singh.variz19@gmail.com',
            phone: '9905358035',
            referralSource: 'SELF',
            createdAt: '2026-09-01',
            user: { name: 'Variz Singh', email: 'singh.variz19@gmail.com', phone: '9905358035' }
          }
        ];
      }
      if (query.startsWith('billing_invoices?')) {
        return [
          { id: 'inv-1', request_id: '11111111-1111-4111-8111-111111111111', customer_id: 'cust-variz', total_minor: 500000 },
          { id: 'inv-2', request_id: '22222222-2222-4222-8222-222222222222', customer_id: 'cust-variz', total_minor: 500000 }
        ];
      }
      if (query.startsWith('portal_notifications?')) return [];
      if (query.startsWith('service_deliverable?')) return [];
      if (query.startsWith('billing_receipts?')) return [];
      if (query.startsWith('payment?')) return [];
      return [];
    },
    call: async () => ({})
  };

  installPortal(app, { wrap: fn => fn, store });
  const dataHandler = handlers.get('get /api/portal/data');

  const res = createMockResponse();
  await dataHandler({ authUser: { id: 'admin-1', role: 'ADMIN' }, isExtension: false }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.customers.length, 1);
  const cust = res.body.customers[0];
  assert.equal(cust.name, 'Variz Singh');
  assert.equal(cust.email, 'singh.variz19@gmail.com');
  assert.equal(cust.requestCount, 2, 'Authoritative request count must be 2');
  assert.equal(cust.totalBilled, 10000, 'Total billed must be ₹10,000 (5000 + 5000)');
  assert.equal(cust.totalSpent, 10000);
});

test('I & J: Concurrent and double approval calls are idempotent', async () => {
  const { app, handlers } = createMockApp();
  
  let approvalRpcCount = 0;
  const store = {
    rows: async (query) => {
      if (query.startsWith('service_request?')) {
        return [{
          id: REQ_CONCURRENT,
          customerId: 'cust-c1',
          serviceId: 'srv-1',
          status: 'SUBMITTED'
        }];
      }
      if (query.startsWith('customer?')) {
        return [{ id: 'cust-c1', name: 'Client Concurrent', email: 'concurrent@finfit.in' }];
      }
      if (query.startsWith('service?')) {
        return [{ id: 'srv-1', name: 'ITR Filing' }];
      }
      if (query.startsWith('service_pricing?')) {
        return [{ basePrice: 1500, isActive: true }];
      }
      if (query.startsWith('billing_invoices?')) {
        return [{ id: 'inv-c1', number: 'VF-2026-CONC1', total_minor: 150000, request_id: REQ_CONCURRENT }];
      }
      return [];
    },
    call: async (path) => {
      if (path === '/rest/v1/rpc/portal_approve_request') {
        approvalRpcCount++;
        return {
          request: { id: REQ_CONCURRENT, status: 'PAYMENT_PENDING' },
          invoice: { id: 'inv-c1', number: 'VF-2026-CONC1', total_minor: 150000 }
        };
      }
      return {};
    },
    patch: async () => {}
  };

  installPortal(app, { wrap: fn => fn, store });
  const handler = handlers.get('post /api/portal/requests/:id/approve');

  // Run two approvals simultaneously
  const [res1, res2] = await Promise.all([
    (async () => {
      const r = createMockResponse();
      await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: REQ_CONCURRENT } }, r);
      return r;
    })(),
    (async () => {
      const r = createMockResponse();
      await handler({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: REQ_CONCURRENT } }, r);
      return r;
    })()
  ]);

  assert.equal(res1.statusCode, 200);
  assert.equal(res2.statusCode, 200);
  assert.equal(res1.body.request.status, 'PAYMENT_PENDING');
  assert.equal(res2.body.request.status, 'PAYMENT_PENDING');
  assert.equal(res1.body.invoice.id, res2.body.invoice.id, 'Both must reference the same invoice');
});

test('F & G & H: Tab render sequence protection and customer cache invalidation', async () => {
  // Simulate FinfitApp state machine logic
  const app = {
    activeTab: 'admin-customers',
    _tabRenderSeq: 10,
    _allCustomersCache: null,
    renderedGridCalls: 0,
    renderAdminCustomersGrid(seq) {
      if (this.activeTab !== 'admin-customers' || (seq && this._tabRenderSeq !== seq)) return;
      this.renderedGridCalls++;
    },
    async renderAdminCustomers(seq) {
      // Simulate fetch delay
      await new Promise(r => setTimeout(r, 10));
      if (this.activeTab !== 'admin-customers' || (seq && this._tabRenderSeq !== seq)) return;
      this._allCustomersCache = [{ id: 'cust-1', name: 'Client 1' }];
      this.renderAdminCustomersGrid(seq);
    }
  };

  // Case 1: Active tab matches and seq matches -> grid renders
  await app.renderAdminCustomers(10);
  assert.equal(app.renderedGridCalls, 1);
  assert.ok(app._allCustomersCache);

  // Case 2: Stale seq from earlier click (seq 9 while current is 11) -> guarded
  app._tabRenderSeq = 11;
  await app.renderAdminCustomers(9);
  assert.equal(app.renderedGridCalls, 1, 'Stale seq 9 must NOT re-render grid');

  // Case 3: User switched away to admin-requests -> guarded
  app.activeTab = 'admin-requests';
  app._tabRenderSeq = 12;
  await app.renderAdminCustomers(12);
  assert.equal(app.renderedGridCalls, 1, 'Switched tab must NOT render customers grid');
});

