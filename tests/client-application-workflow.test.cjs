const test = require('node:test');
const assert = require('node:assert/strict');
const { installPortal } = require('../ai-agent/server/server/portal');
const { installRoutes } = require('../ai-agent/server/server/cashfree');

function routes() {
  const handlers = new Map();
  const app = Object.fromEntries(['get', 'post', 'patch', 'put', 'delete'].map(method => [method, (path, handler) => handlers.set(`${method} ${path}`, handler)]));
  return { app, handlers };
}

function response() {
  return { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
}

test('only admins can approve an intake application', async () => {
  const { app, handlers } = routes();
  const calls = [];
  const store = {
    rows: async () => [{ id: '11111111-1111-4111-8111-111111111111', customerId: 'customer-1', status: 'SUBMITTED' }],
    call: async (path, options) => { calls.push({ path, body: JSON.parse(options.body) }); return { id: '11111111-1111-4111-8111-111111111111', approved_at: '2026-09-23T00:00:00Z' }; }
  };
  installPortal(app, { wrap: handler => handler, store });
  const handler = handlers.get('post /api/portal/requests/:id/approve');
  const request = { authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: '11111111-1111-4111-8111-111111111111' } };
  const forbidden = response();
  await handler({ ...request, authUser: { id: 'client-1', role: 'CUSTOMER' } }, forbidden);
  assert.equal(forbidden.statusCode, 403);
  assert.equal(calls.length, 0);
  const approved = response();
  await handler(request, approved);
  assert.equal(approved.body.request.approved_at, '2026-09-23T00:00:00Z');
  assert.equal(calls[0].path, '/rest/v1/rpc/portal_approve_request');
});

test('delivery upload is blocked until document processing', async () => {
  const { app, handlers } = routes();
  let uploads = 0;
  installPortal(app, { wrap: handler => handler, store: {
    rows: async () => [{ id: '11111111-1111-4111-8111-111111111111', status: 'IN_REVIEW' }],
    insert: async () => { uploads++; return []; }
  } });
  const result = response();
  await handlers.get('post /api/portal/requests/:id/deliverables')({ authUser: { id: 'admin-1', role: 'ADMIN' }, params: { id: '11111111-1111-4111-8111-111111111111' }, body: {} }, result);
  assert.equal(result.statusCode, 409);
  assert.equal(uploads, 0);
});

test('clients cannot download an uploaded file before admin completion', async () => {
  const { app, handlers } = routes();
  installPortal(app, { wrap: handler => handler, store: {
    rows: async query => query.startsWith('service_request?')
      ? [{ id: '11111111-1111-4111-8111-111111111111', customerId: 'customer-1', status: 'PROCESSING' }]
      : query.startsWith('service_deliverable?') ? [{ fileUrl: 'private/key', fileName: 'certificate.pdf' }] : []
  } });
  const result = response();
  await handlers.get('get /api/portal/requests/:id/files/:fileId')({
    authUser: { id: 'client-1', role: 'CUSTOMER' }, clientId: 'customer-1',
    params: { id: '11111111-1111-4111-8111-111111111111', fileId: '22222222-2222-4222-8222-222222222222' }
  }, result);
  assert.equal(result.statusCode, 404);
});

test('Cashfree checkout is unavailable before invoice payment is pending', async () => {
  const { app, handlers } = routes();
  let queries = 0;
  installRoutes(app, { wrap: handler => handler, store: { rows: async () => { queries++; return []; } }, ownRequest: async () => ({ id: 'request-1', status: 'SUBMITTED' }) });
  const result = response();
  await handlers.get('post /api/portal/requests/:id/billing/:invoiceId/cashfree/order')({ authUser: { role: 'CUSTOMER' }, params: { id: 'request-1', invoiceId: 'invoice-1' } }, result);
  assert.equal(result.statusCode, 409);
  assert.equal(queries, 0);
});
