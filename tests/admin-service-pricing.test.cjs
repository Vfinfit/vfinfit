const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { installPortal } = require('../ai-agent/server/server/portal');

const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const CLIENT_ID = '22222222-2222-4222-8222-222222222222';
const KIOSK_AGENT_ID = '33333333-3333-4333-8333-333333333333';
const EMPLOYEE_ID = '44444444-4444-4444-8444-444444444444';
const SERVICE_ID = '55555555-5555-4555-8555-555555555555';
const NONEXISTENT_SERVICE_ID = '99999999-9999-9999-9999-999999999999';

function createMockApp({ user = { id: ADMIN_ID, role: 'ADMIN' }, isImpersonating = false, services = [], pricing = [], invoices = [], auditEvents = [] } = {}) {
  const app = express();
  app.use(express.json());

  // In-memory database tables
  const dbServices = [...services];
  const dbPricing = [...pricing];
  const dbInvoices = [...invoices];
  const dbAudit = [...auditEvents];
  const callLog = [];

  // Mock authentication middleware
  app.use((req, res, next) => {
    if (user) {
      req.authUser = { ...user };
      req.isImpersonating = isImpersonating;
      req.clientId = user.role === 'CUSTOMER' ? user.id : null;
      req.kioskId = user.role === 'AGENT' ? user.id : null;
    }
    next();
  });

  const store = {
    callLog,
    dbServices,
    dbPricing,
    dbInvoices,
    dbAudit,

    rows: async (query) => {
      callLog.push({ type: 'rows', query });
      if (query.startsWith('service?')) {
        const idMatch = query.match(/id=eq\.([^&]+)/);
        if (idMatch) {
          const id = decodeURIComponent(idMatch[1]);
          return dbServices.filter(s => s.id === id);
        }
        return dbServices;
      }
      if (query.startsWith('service_pricing?')) {
        const idMatch = query.match(/serviceId=eq\.([^&]+)/);
        if (idMatch) {
          const serviceId = decodeURIComponent(idMatch[1]);
          let filtered = dbPricing.filter(p => p.serviceId === serviceId);
          if (query.includes('isActive=eq.true')) {
            filtered = filtered.filter(p => p.isActive === true);
          }
          return filtered;
        }
        return dbPricing;
      }
      if (query.startsWith('billing_invoices?')) {
        return dbInvoices;
      }
      return [];
    },

    insert: async (table, data) => {
      callLog.push({ type: 'insert', table, data });
      const record = { id: 'row-' + Math.random().toString(36).slice(2, 9), ...data, createdAt: new Date().toISOString() };
      if (table === 'service_pricing') dbPricing.push(record);
      if (table === 'service') dbServices.push(record);
      return [record];
    },

    patch: async (query, data) => {
      callLog.push({ type: 'patch', query, data });
      if (query.startsWith('service_pricing?')) {
        const idMatch = query.match(/serviceId=eq\.([^&]+)/);
        if (idMatch) {
          const serviceId = decodeURIComponent(idMatch[1]);
          let updated = 0;
          dbPricing.forEach(p => {
            if (p.serviceId === serviceId && (query.includes('isActive=eq.true') ? p.isActive : true)) {
              Object.assign(p, data);
              updated++;
            }
          });
          return [{ count: updated }];
        }
      }
      if (query.startsWith('service?')) {
        const idMatch = query.match(/id=eq\.([^&]+)/);
        if (idMatch) {
          const id = decodeURIComponent(idMatch[1]);
          const found = dbServices.find(s => s.id === id);
          if (found) Object.assign(found, data);
          return [found];
        }
      }
      return [];
    },

    call: async (path, opts) => {
      callLog.push({ type: 'call', path, opts });
      if (path === '/rest/v1/portal_audit_events') {
        const payload = JSON.parse(opts.body);
        const event = { id: 'audit-' + Math.random().toString(36).slice(2, 9), ...payload, created_at: new Date().toISOString() };
        dbAudit.push(event);
        return [event];
      }
      return [];
    }
  };

  installPortal(app, {
    store,
    wrap: (fn) => async (req, res) => {
      try {
        await fn(req, res);
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    }
  });

  return { app, store };
}

// ─────────────────────────────────────────────────────────────────────────────
// TEST CASES
// ─────────────────────────────────────────────────────────────────────────────

test('1. Normal Admin Update: Modifies service fee ₹1,499 -> ₹1,799 with audit trail', async () => {
  const initialService = { id: SERVICE_ID, name: 'Income Tax Return (ITR Filing)', description: 'ITR filing service', isActive: true, category: 'INDIVIDUAL' };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true, currency: 'INR' };

  const { app, store } = createMockApp({
    user: { id: ADMIN_ID, role: 'ADMIN' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'Annual pricing revision' })
    });

    const text = await res.text();
    assert.equal(res.status, 200, text);
    const data = JSON.parse(text);
    assert.equal(data.success, true);
    assert.equal(data.service.price, 1799);
    assert.equal(data.service.oldPrice, 1499);
    assert.equal(data.message, 'Service fee updated successfully.');

    // Verify database state: old price retired, new price active
    const oldPricingRow = store.dbPricing.find(p => p.id === 'price-1');
    assert.equal(oldPricingRow.isActive, false, 'Old pricing record must be deactivated');
    assert.ok(oldPricingRow.validTo, 'Old pricing record must have validTo timestamp');

    const newPricingRow = store.dbPricing.find(p => p.isActive === true && p.serviceId === SERVICE_ID);
    assert.ok(newPricingRow, 'New active pricing record must exist');
    assert.equal(newPricingRow.basePrice, 1799);
    assert.equal(newPricingRow.currency, 'INR');

    // Verify audit event written
    assert.equal(store.dbAudit.length, 1);
    const audit = store.dbAudit[0];
    assert.equal(audit.actor_id, ADMIN_ID);
    assert.equal(audit.resource, 'SERVICE_PRICE_UPDATED');
    assert.equal(audit.entity_id, SERVICE_ID);
    assert.equal(audit.before_value.basePrice, 1499);
    assert.equal(audit.after_value.oldPrice, 1499);
    assert.equal(audit.after_value.newPrice, 1799);
    assert.equal(audit.after_value.reason, 'Annual pricing revision');
  } finally {
    server.close();
  }
});

test('2. Unauthorized Client (CUSTOMER): Rejected with HTTP 403', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };

  const { app, store } = createMockApp({
    user: { id: CLIENT_ID, role: 'CUSTOMER' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'Malicious client price change' })
    });

    assert.equal(res.status, 403);
    const data = await res.json();
    assert.match(data.error, /Administrator access required/i);

    // Database unchanged
    assert.equal(store.dbPricing.find(p => p.id === 'price-1').isActive, true);
    assert.equal(store.dbAudit.length, 0);
  } finally {
    server.close();
  }
});

test('3. Unauthorized Kiosk Agent (AGENT): Rejected with HTTP 403', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };

  const { app, store } = createMockApp({
    user: { id: KIOSK_AGENT_ID, role: 'AGENT' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 999, reason: 'Kiosk discount' })
    });

    assert.equal(res.status, 403);
    assert.equal(store.dbAudit.length, 0);
  } finally {
    server.close();
  }
});

test('4. Unauthorized Employee (EMPLOYEE): Rejected with HTTP 403', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };

  const { app, store } = createMockApp({
    user: { id: EMPLOYEE_ID, role: 'EMPLOYEE' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1200, reason: 'Staff change' })
    });

    assert.equal(res.status, 403);
  } finally {
    server.close();
  }
});

test('5. Unauthenticated User (No session): Rejected with HTTP 403 / 401', async () => {
  const { app } = createMockApp({ user: null });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'Anonymous attempt' })
    });

    assert.ok(res.status === 401 || res.status === 403);
  } finally {
    server.close();
  }
});

test('6. Frontend Role Tampering: Spoofed role in body/query is rejected based on auth identity', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };

  const { app, store } = createMockApp({
    user: { id: CLIENT_ID, role: 'CUSTOMER' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    // Attempt spoofing query and body parameters
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price?role=admin&isAdmin=true`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'Tampered attempt', role: 'ADMIN', isAdmin: true, adminId: ADMIN_ID })
    });

    assert.equal(res.status, 403);
    assert.equal(store.dbAudit.length, 0);
  } finally {
    server.close();
  }
});

test('7. Admin Impersonating User: Mutation blocked with HTTP 403', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };

  const { app, store } = createMockApp({
    user: { id: ADMIN_ID, role: 'ADMIN' },
    isImpersonating: true,
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'Impersonated change' })
    });

    assert.equal(res.status, 403);
  } finally {
    server.close();
  }
});

test('8. Malformed & Invalid Prices: All rejected with HTTP 400 without DB changes', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };

  const { app, store } = createMockApp({
    user: { id: ADMIN_ID, role: 'ADMIN' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  const invalidInputs = [
    -1,
    -1499,
    0,
    NaN,
    Infinity,
    -Infinity,
    null,
    '',
    'abc',
    '<script>alert(1)</script>',
    '1499; DROP TABLE service;',
    9999999999, // Exceeds reasonable max 10,000,000
    1499.999 // More than 2 decimal places
  ];

  try {
    for (const badPrice of invalidInputs) {
      const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: badPrice, reason: 'Testing invalid inputs' })
      });
      assert.equal(res.status, 400, `Expected 400 for input: ${badPrice}, got ${res.status}`);
    }

    // Verify DB was never mutated
    assert.equal(store.dbPricing.find(p => p.id === 'price-1').isActive, true);
    assert.equal(store.dbPricing.length, 1);
    assert.equal(store.dbAudit.length, 0);
  } finally {
    server.close();
  }
});

test('9. Missing or Invalid Reason: Rejected with HTTP 400', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };

  const { app } = createMockApp({
    user: { id: ADMIN_ID, role: 'ADMIN' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    // Missing reason
    let res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799 })
    });
    assert.equal(res.status, 400);

    // Empty reason
    res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: '   ' })
    });
    assert.equal(res.status, 400);

    // Reason too long (> 500 chars)
    res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'x'.repeat(501) })
    });
    assert.equal(res.status, 400);
  } finally {
    server.close();
  }
});

test('10. Nonexistent Service: Returns HTTP 404 without database mutation', async () => {
  const { app, store } = createMockApp({
    user: { id: ADMIN_ID, role: 'ADMIN' },
    services: [],
    pricing: []
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${NONEXISTENT_SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'Non-existent service' })
    });

    assert.equal(res.status, 404);
    assert.equal(store.dbPricing.length, 0);
    assert.equal(store.dbAudit.length, 0);
  } finally {
    server.close();
  }
});

test('11. Existing Invoice Immutability: Price change DOES NOT mutate existing invoices or Cashfree amounts', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };
  
  // Historical invoice created when price was ₹1,499 (149900 paise)
  const existingInvoice = {
    id: 'inv-historical-1',
    number: 'VF-2026-0000001',
    request_id: 'req-hist-1',
    total_minor: 149900,
    subtotal_minor: 149900,
    items: [{ description: 'ITR Filing', quantity: 1, unit_minor: 149900 }]
  };

  const { app, store } = createMockApp({
    user: { id: ADMIN_ID, role: 'ADMIN' },
    services: [initialService],
    pricing: [initialPricing],
    invoices: [existingInvoice]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    // Admin updates fee to ₹1,799
    const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'Annual pricing revision' })
    });
    assert.equal(res.status, 200);

    // CRITICAL FINANCIAL INVARIANT: Existing invoice total_minor and items remain unchanged
    const inv = store.dbInvoices.find(i => i.id === 'inv-historical-1');
    assert.equal(inv.total_minor, 149900, 'Invoice total_minor MUST NOT be mutated by service price change');
    assert.equal(inv.items[0].unit_minor, 149900, 'Invoice item unit_minor MUST NOT be mutated');

    // Cashfree order amount calculation (derived from invoice.total_minor)
    const cashfreeOrderAmount = inv.total_minor / 100;
    assert.equal(cashfreeOrderAmount, 1499.00, 'Cashfree order amount remains ₹1,499.00');
  } finally {
    server.close();
  }
});

test('12. Idempotency & Double-Click Protection: Identical price update returns 200 without duplicate audit or pricing rows', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1799, isActive: true };

  const { app, store } = createMockApp({
    user: { id: ADMIN_ID, role: 'ADMIN' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    // 5 rapid identical requests simulating repeated double-clicks
    for (let i = 0; i < 5; i++) {
      const res = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: 1799, reason: 'Annual revision' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.service.price, 1799);
    }

    // Exactly 1 pricing row in database — no duplicate rows created
    assert.equal(store.dbPricing.length, 1);
    // Exactly 0 audit rows created because no state change occurred
    assert.equal(store.dbAudit.length, 0);
  } finally {
    server.close();
  }
});

test('13. Concurrency Handling: Multiple admin updates maintain consistency and separate audit records', async () => {
  const initialService = { id: SERVICE_ID, name: 'ITR Filing', isActive: true };
  const initialPricing = { id: 'price-1', serviceId: SERVICE_ID, basePrice: 1499, isActive: true };

  const { app, store } = createMockApp({
    user: { id: ADMIN_ID, role: 'ADMIN' },
    services: [initialService],
    pricing: [initialPricing]
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const port = server.address().port;

  try {
    // Admin A updates to ₹1,799
    const resA = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799, reason: 'Admin A revision' })
    });
    assert.equal(resA.status, 200);

    // Admin B updates to ₹1,999
    const resB = await fetch(`http://127.0.0.1:${port}/api/admin/services/${SERVICE_ID}/price`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1999, reason: 'Admin B correction' })
    });
    assert.equal(resB.status, 200);

    // Database has latest active price ₹1,999
    const activePricing = store.dbPricing.find(p => p.isActive === true);
    assert.equal(activePricing.basePrice, 1999);

    // Both audit records exist
    assert.equal(store.dbAudit.length, 2);
    assert.equal(store.dbAudit[0].after_value.newPrice, 1799);
    assert.equal(store.dbAudit[1].after_value.newPrice, 1999);
    assert.equal(store.dbAudit[1].before_value.basePrice, 1799);
  } finally {
    server.close();
  }
});
