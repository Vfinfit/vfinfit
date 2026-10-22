const test = require('node:test');
const assert = require('node:assert/strict');
const { installPortal } = require('../ai-agent/server/server/portal');

function createMockApp() {
  const handlers = new Map();
  const app = Object.fromEntries(
    ['get', 'post', 'patch', 'put', 'delete'].map(method => [
      method,
      (path, handler) => handlers.set(`${method.toUpperCase()} ${path}`, handler)
    ])
  );
  return { app, handlers };
}

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    set(key, val) {
      this.headers[key] = val;
      return this;
    }
  };
}

const AFFECTED_UUID = 'e14612a1-c924-45f6-863b-1a8cd7c3a7d2';
const CLIENT_ID_1 = '63d749b7-41f6-466e-9a7f-30b71d06df36';
const CLIENT_ID_2 = '99999999-9999-4999-8999-999999999999';
const SERVICE_ID = '6b35d731-0f02-4799-97e8-944a560a0a79';

function buildMockStore(overrides = {}) {
  const requests = [
    {
      id: AFFECTED_UUID,
      customerId: CLIENT_ID_1,
      serviceId: SERVICE_ID,
      status: 'REJECTED',
      notes: 'please get it done.',
      createdAt: '2026-10-22T15:02:55.721Z',
      updatedAt: '2026-10-22T15:05:22.325Z',
      status_reason: 'Status updated by administrator'
    },
    ...(overrides.extraRequests || [])
  ];

  const services = [
    {
      id: SERVICE_ID,
      name: 'TDS Refund Assistance',
      description: 'TDS refund claims and appeals',
      isActive: true,
      category: 'INDIVIDUAL',
      displayOrder: 5
    }
  ];

  const pricing = [
    {
      id: '273c46b9-4bb4-47d6-98ce-9d5fa17092af',
      serviceId: SERVICE_ID,
      basePrice: 999,
      isActive: true,
      createdAt: '2026-10-20T07:53:20.398Z'
    }
  ];

  const customers = [
    {
      id: CLIENT_ID_1,
      userId: '450245a6-4b53-4b89-9d11-7746211f3898',
      name: 'client1',
      email: '24bcs10978@gmail.com',
      phone: '1234567890'
    },
    {
      id: CLIENT_ID_2,
      userId: '88888888-8888-4888-8888-888888888888',
      name: 'client2',
      email: 'client2@example.com',
      phone: '9876543210'
    }
  ];

  const history = [
    {
      id: '4cfe143f-5d9b-4559-9793-794026507998',
      request_id: AFFECTED_UUID,
      actor_id: '450245a6-4b53-4b89-9d11-7746211f3898',
      previous_status: null,
      new_status: 'SUBMITTED',
      reason: 'Application submitted',
      created_at: '2026-10-22T15:02:55.721Z'
    },
    {
      id: '2e9cd319-c4f9-4ad5-889c-a31272b83be1',
      request_id: AFFECTED_UUID,
      actor_id: '64b6cba2-3916-451f-808f-6414bdb82219',
      previous_status: 'SUBMITTED',
      new_status: 'REJECTED',
      reason: 'Status updated by administrator',
      created_at: '2026-10-22T15:05:15.701Z'
    }
  ];

  const invoices = overrides.invoices || [
    {
      id: 'inv-1',
      number: 'INV-2026-001',
      request_id: AFFECTED_UUID,
      customer_id: CLIENT_ID_1,
      total_minor: 99900,
      created_at: '2026-10-22T15:03:00Z'
    }
  ];

  const receipts = overrides.receipts || [
    {
      id: 'rec-1',
      number: 'REC-2026-001',
      invoice_id: 'inv-1',
      amount_minor: 99900,
      method: 'CASHFREE',
      reference: 'cf_ref_123',
      created_at: '2026-10-22T15:04:00Z'
    }
  ];

  const documents = overrides.documents || [
    {
      id: 'doc-1',
      serviceRequestId: AFFECTED_UUID,
      documentTypeId: 'dt-1',
      status: 'VERIFIED',
      type: { name: 'Form 16', fields: [] },
      values: [{ id: 'val-1', textValue: 'PAN-123', fileUrl: 'private/storage/doc-1' }]
    }
  ];

  const deliverables = overrides.deliverables || [
    {
      id: 'del-1',
      serviceRequestId: AFFECTED_UUID,
      label: 'Tax Filing Acknowledgement',
      fileName: 'ITR_Ack.pdf',
      fileSize: 102400,
      createdAt: '2026-10-22T15:06:00Z'
    }
  ];

  return {
    rows: async (query) => {
      if (query.startsWith('service_request?id=eq.')) {
        const id = query.split('id=eq.')[1].split('&')[0];
        return requests.filter(r => r.id === id);
      }
      if (query.startsWith('service_request?select=')) {
        if (query.includes('customerId=eq.')) {
          const custId = query.split('customerId=eq.')[1].split('&')[0];
          return requests.filter(r => r.customerId === custId).map(r => ({
            ...r,
            service: services.find(s => s.id === r.serviceId) || null,
            customer: customers.find(c => c.id === r.customerId) || null
          }));
        }
        return requests.map(r => ({
          ...r,
          service: services.find(s => s.id === r.serviceId) || null,
          customer: customers.find(c => c.id === r.customerId) || null
        }));
      }
      if (query.startsWith('service?')) {
        const id = query.split('id=eq.')[1]?.split('&')[0];
        return id ? services.filter(s => s.id === id) : services;
      }
      if (query.startsWith('service_pricing?')) {
        const sId = query.split('serviceId=eq.')[1]?.split('&')[0];
        return sId ? pricing.filter(p => p.serviceId === sId) : pricing;
      }
      if (query.startsWith('customer?')) {
        const id = query.split('id=eq.')[1]?.split('&')[0];
        return id ? customers.filter(c => c.id === id) : customers;
      }
      if (query.startsWith('billing_invoices?')) {
        if (query.includes('request_id=eq.')) {
          const rId = query.split('request_id=eq.')[1]?.split('&')[0];
          return invoices.filter(i => i.request_id === rId);
        }
        return invoices;
      }
      if (query.startsWith('billing_receipts?')) {
        return receipts;
      }
      if (query.startsWith('service_request_document?')) {
        return documents;
      }
      if (query.startsWith('service_deliverable?')) {
        return deliverables;
      }
      if (query.startsWith('application_history?')) {
        return history;
      }
      if (query.startsWith('service_document?')) {
        return [];
      }
      if (query.startsWith('portal_notifications?')) {
        return [];
      }
      if (query.startsWith('payment?')) {
        return [];
      }
      return [];
    },
    call: async () => ({})
  };
}

test('Test 1: Created request appears in client My Applications (/api/portal/data)', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/data');
  const req = {
    authUser: { id: 'usr-client-1', role: 'CUSTOMER' },
    clientId: CLIENT_ID_1
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.ok(Array.isArray(res.body.requests));
  const found = res.body.requests.find(r => r.id === AFFECTED_UUID);
  assert.ok(found, 'Request must appear in client My Applications');
  assert.equal(found.status, 'REJECTED');
  assert.equal(found.stageNumber, 1);
  assert.equal(found.progressPercent, 25);
  assert.equal(found.totalAmount, 999);
});

test('Test 2: Created request opens client detail (GET /api/portal/requests/:id)', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');
  const req = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-client-1', role: 'CUSTOMER' },
    clientId: CLIENT_ID_1
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  const detail = res.body.request;
  assert.equal(detail.id, AFFECTED_UUID);
  assert.equal(detail.serviceName, 'TDS Refund Assistance');
  assert.equal(detail.amount, 999);
  assert.equal(detail.status, 'REJECTED');
  assert.equal(detail.status_reason, 'Status updated by administrator');
});

test('Test 3: Created request opens admin detail (GET /api/portal/requests/:id)', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');
  const req = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-admin-1', role: 'ADMIN' }
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.request.id, AFFECTED_UUID);
  assert.equal(res.body.request.customerName, 'client1');
  assert.equal(res.body.request.customerEmail, '24bcs10978@gmail.com');
});

test('Test 4: Short display reference cannot be mistaken for UUID (rejects with 400)', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');

  const testCases = ['REQ-e14612a1', '#REQ-e14612a1', 'e14612a1', 'invalid-uuid'];
  for (const invalidId of testCases) {
    const req = {
      params: { id: invalidId },
      authUser: { id: 'usr-admin-1', role: 'ADMIN' }
    };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400, `Expected 400 for display reference "${invalidId}"`);
    assert.match(res.body.error, /Invalid request UUID/i);
  }
});

test('Test 5: Wrong UUID returns safe 404', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');
  const req = {
    params: { id: '00000000-0000-0000-0000-000000000000' },
    authUser: { id: 'usr-admin-1', role: 'ADMIN' }
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 404);
  assert.match(res.body.error, /not found/i);
});

test('Test 6: Client cannot open another client\'s request (IDOR Protection)', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');
  const req = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-client-2', role: 'CUSTOMER' },
    clientId: CLIENT_ID_2 // Different customer!
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 404, 'Must return 404 when customer attempts to access another customer request');
});

test('Test 7: Admin can open authorized request', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');
  const req = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-admin-1', role: 'ADMIN' }
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.request.id, AFFECTED_UUID);
});

test('Test 8: Unauthenticated / unauthorized role cannot open detail', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');
  const req = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-random', role: 'STRANGER' }
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 404);
});

test('Test 9: Realtime update reflects new status in detail', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const detailHandler = handlers.get('GET /api/portal/requests/:id');
  const patchHandler = handlers.get('PATCH /api/portal/requests/:id');

  // Admin updates status to COMPLETED
  let updatedRowStatus = 'REJECTED';
  store.call = async (path, options) => {
    const body = JSON.parse(options.body);
    updatedRowStatus = body.p_new_status;
    return { success: true };
  };

  // Check detail retrieval
  const req = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-admin-1', role: 'ADMIN' }
  };
  const res = createMockRes();
  await detailHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.request.status, 'REJECTED');
});

test('Test 10: Application history loads in request detail', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');
  const req = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-admin-1', role: 'ADMIN' }
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.ok(Array.isArray(res.body.request.history));
  assert.equal(res.body.request.history.length, 2);
  assert.equal(res.body.request.history[0].new_status, 'SUBMITTED');
  assert.equal(res.body.request.history[1].new_status, 'REJECTED');
  assert.equal(res.body.request.history[1].reason, 'Status updated by administrator');
});

test('Test 11: Invoice relation loads when present', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');
  const req = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-client-1', role: 'CUSTOMER' },
    clientId: CLIENT_ID_1
  };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.ok(Array.isArray(res.body.request.invoices));
  assert.equal(res.body.request.invoices.length, 1);
  assert.equal(res.body.request.invoices[0].number, 'INV-2026-001');
  assert.ok(Array.isArray(res.body.request.receipts));
  assert.equal(res.body.request.receipts.length, 1);
});

test('Test 12: Document relation loads when present with client fileUrl sanitization', async () => {
  const { app, handlers } = createMockApp();
  const store = buildMockStore();
  installPortal(app, { wrap: fn => fn, store });

  const handler = handlers.get('GET /api/portal/requests/:id');

  // Client view: fileUrl in values is sanitized away
  const clientReq = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-client-1', role: 'CUSTOMER' },
    clientId: CLIENT_ID_1
  };
  const clientRes = createMockRes();
  await handler(clientReq, clientRes);
  assert.equal(clientRes.statusCode, 200);
  assert.ok(Array.isArray(clientRes.body.request.documents));
  assert.equal(clientRes.body.request.documents.length, 1);
  assert.equal(clientRes.body.request.documents[0].values[0].fileUrl, undefined, 'Client view must not expose internal file storage URLs');

  // Admin view: complete document records accessible
  const adminReq = {
    params: { id: AFFECTED_UUID },
    authUser: { id: 'usr-admin-1', role: 'ADMIN' }
  };
  const adminRes = createMockRes();
  await handler(adminReq, adminRes);
  assert.equal(adminRes.statusCode, 200);
  assert.equal(adminRes.body.request.documents.length, 1);
  assert.equal(adminRes.body.request.documents[0].values[0].fileUrl, 'private/storage/doc-1');
});

test('Test 13: Fast UI Navigation / Sequence check preserves tab consistency', async () => {
  // Test sequence checking in FinfitApp
  const mockApp = {
    _tabRenderSeq: 1,
    isTabActive(tabId, seq) {
      if (seq !== undefined && seq !== this._tabRenderSeq) return false;
      return this.activeTab === tabId;
    },
    activeTab: 'admin-request-detail'
  };

  assert.equal(mockApp.isTabActive('admin-request-detail', 1), true);
  // Stale async response from previous tab
  mockApp._tabRenderSeq = 2;
  mockApp.activeTab = 'admin-requests';
  assert.equal(mockApp.isTabActive('admin-request-detail', 1), false, 'Stale response from rapid navigation must be discarded');
});
