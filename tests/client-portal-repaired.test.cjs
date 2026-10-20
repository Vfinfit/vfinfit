const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { installPortal } = require('../ai-agent/server/server/portal');

const root = path.resolve(__dirname, '..');

test('js/api.js has exactly one updateRequestStatus definition and exports portal helper methods', () => {
  const content = fs.readFileSync(path.join(root, 'js', 'api.js'), 'utf8');
  const matches = content.match(/updateRequestStatus\s*:\s*async/g) || [];
  assert.equal(matches.length, 1, 'There must be exactly one updateRequestStatus definition in js/api.js');
  
  assert.ok(content.includes('fetchRequestDetails:'), 'FinfitAPI must export fetchRequestDetails');
  assert.ok(content.includes('fetchRequestHistory:'), 'FinfitAPI must export fetchRequestHistory');
  assert.ok(content.includes('uploadClientDocument:'), 'FinfitAPI must export uploadClientDocument');
  assert.ok(content.includes('fetchPortalNotifications:'), 'FinfitAPI must export fetchPortalNotifications');
  assert.ok(content.includes('markAllPortalNotificationsRead:'), 'FinfitAPI must export markAllPortalNotificationsRead');
});

test('fetchInvoices in js/api.js resolves invoices directly without N+1 requests', () => {
  const content = fs.readFileSync(path.join(root, 'js', 'api.js'), 'utf8');
  assert.ok(!content.includes('Promise.all(requests.map(async request => {'), 'fetchInvoices must not perform per-request N+1 loops');
  assert.ok(content.includes('portal.invoices'), 'fetchInvoices must consume invoices directly from portal data');
});

test('New Application button in My Applications targets customer-portal tab', () => {
  const content = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  assert.ok(!content.includes("FinfitApp.loadTab('marketplace')"), "app.js must not reference non-existent 'marketplace' tab in loadTab");
  assert.ok(content.includes("FinfitApp.loadTab('customer-portal')"), "Button must target registered 'customer-portal' tab");
});

test('renderCustomerInvoices does not inject mockDB.invoices', () => {
  const content = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  assert.ok(!content.includes('extraInvoices = mockDB.invoices.filter'), 'renderCustomerInvoices must not read from mockDB.invoices');
});

test('openNotificationsModal and markNotificationsRead handle CUSTOMER role with portal_notifications', () => {
  const content = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  assert.ok(content.includes('FinfitAPI.fetchPortalNotifications'), 'openNotificationsModal must call fetchPortalNotifications for customer');
  assert.ok(content.includes('FinfitAPI.markAllPortalNotificationsRead'), 'markNotificationsRead must call markAllPortalNotificationsRead for customer');
});

test('FinfitApp exposes openCustomerRequestDetailModal and handleClientDocumentUpload', () => {
  const content = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  assert.ok(content.includes('openCustomerRequestDetailModal(requestId)'), 'FinfitApp must provide openCustomerRequestDetailModal');
  assert.ok(content.includes('handleClientDocumentUpload(requestId)'), 'FinfitApp must provide handleClientDocumentUpload');
});

test('GET /api/portal/data computes server workflow stages and POST /api/portal/notifications/mark-all-read is wired', async t => {
  const app = express();
  app.use(express.json());
  const calls = [];
  const userId = '11111111-1111-4111-8111-111111111111';
  app.use((req, res, next) => {
    req.authUser = { id: userId, role: 'CUSTOMER' };
    req.client = { id: userId };
    req.clientId = userId;
    next();
  });

  const store = {
    rows: async query => {
      calls.push(query);
      if (query.startsWith('service_request?')) {
        return [
          { id: 'req-1', status: 'PENDING', customerId: userId, serviceId: 'srv-1' },
          { id: 'req-2', status: 'PAYMENT_PENDING', customerId: userId, serviceId: 'srv-1' },
          { id: 'req-3', status: 'PROCESSING', customerId: userId, serviceId: 'srv-1' },
          { id: 'req-4', status: 'COMPLETED', customerId: userId, serviceId: 'srv-1' }
        ];
      }
      if (query.startsWith('service?')) return [{ id: 'srv-1', name: 'GST Filing', isActive: true }];
      if (query.startsWith('portal_notifications?')) return [{ id: 'notif-1', recipient_user_id: userId, title: 'Approved', read_at: null }];
      return [];
    },
    call: async (path, opts) => {
      calls.push({ path, opts });
      return [];
    }
  };

  installPortal(app, { store, wrap: fn => async (req, res) => { try { await fn(req, res); } catch (e) { res.status(500).json({ error: e.message }); } } });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  t.after(() => new Promise(r => server.close(r)));

  const base = `http://127.0.0.1:${server.address().port}/api/portal`;
  
  // Test GET /api/portal/data workflow metrics
  const dataRes = await fetch(`${base}/data`);
  assert.equal(dataRes.status, 200);
  const data = await dataRes.json();
  assert.equal(data.requests.length, 4);
  assert.equal(data.requests[0].stageNumber, 1);
  assert.equal(data.requests[0].progressPercent, 25);
  assert.equal(data.requests[1].stageNumber, 2);
  assert.equal(data.requests[1].progressPercent, 50);
  assert.equal(data.requests[2].stageNumber, 3);
  assert.equal(data.requests[2].progressPercent, 75);
  assert.equal(data.requests[3].stageNumber, 4);
  assert.equal(data.requests[3].progressPercent, 100);

  // Test POST /api/portal/notifications/mark-all-read
  const markRes = await fetch(`${base}/notifications/mark-all-read`, { method: 'POST' });
  assert.equal(markRes.status, 200);
  const markBody = await markRes.json();
  assert.equal(markBody.success, true);
  assert.ok(calls.some(c => typeof c === 'object' && c.path && c.path.includes('read_at=is.null')));
});

test('PayU payout webhook is permanently decommissioned with HTTP 410', () => {
  const walletServiceContent = fs.readFileSync(path.join(root, 'backend', 'src', 'src', 'modules', 'commissions', 'agent-wallet.service.ts'), 'utf8');
  assert.ok(!walletServiceContent.includes('PAYU_PAYOUT_BASE_URL'), 'agent-wallet.service.ts must not contain PAYU_PAYOUT_BASE_URL');
  assert.ok(!walletServiceContent.includes('getPayuPayoutToken'), 'agent-wallet.service.ts must not contain getPayuPayoutToken');
  assert.ok(walletServiceContent.includes('payuPayoutDecommissioned'), 'agent-wallet.service.ts must decommission PayU with payuPayoutDecommissioned');
  assert.ok(walletServiceContent.includes('PayU gateway is permanently decommissioned'), 'Must return canonical 410 message');
});
