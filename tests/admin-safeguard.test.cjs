const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

function makeApp(mockUserRows, mockOtherAdmins) {
  const app = express();
  app.use(express.json());
  // Mock requireClientAuth
  app.use((req, res, next) => {
    req.authUser = { id: 'admin-1', role: 'ADMIN', status: 'ACTIVE' };
    req.isImpersonating = false;
    next();
  });

  const identityService = {
    request: async (path) => {
      if (path.includes('/rest/v1/user?id=')) return mockUserRows;
      if (path.includes('/rest/v1/user?role=eq.ADMIN&status=eq.ACTIVE&id=neq.')) return mockOtherAdmins;
      return [];
    }
  };

  const wrap = (fn) => async (req, res) => {
    try { await fn(req, res); }
    catch (err) { res.status(502).json({ error: String(err.message || err) }); }
  };

  app.patch('/api/admin/users/:id', wrap(async (req, res) => {
    const { id } = req.params;
    const { role, status } = req.body || {};
    const beforeRows = await identityService.request(`/rest/v1/user?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
    const before = beforeRows?.[0];
    if (!before) return res.status(404).json({ error: 'User not found.' });
    if (before.role === 'ADMIN' && before.status === 'ACTIVE' && ((role && role !== 'ADMIN') || (status && status !== 'ACTIVE'))) {
      const other = await identityService.request(`/rest/v1/user?role=eq.ADMIN&status=eq.ACTIVE&id=neq.${encodeURIComponent(id)}&select=id&limit=1`);
      if (!other?.length) return res.status(409).json({ error: 'Cannot demote or deactivate the last active administrator.' });
    }
    res.json({ success: true });
  }));

  for (const [action, status] of [['disable', 'DISABLED'], ['enable', 'ACTIVE']]) {
    app.post('/api/admin/users/:id/' + action, wrap(async (req, res) => {
      const rows = await identityService.request('/rest/v1/user?id=eq.' + encodeURIComponent(req.params.id) + '&select=id,role,status&limit=1');
      if (!rows?.length) return res.status(404).json({ error: 'User not found.' });
      if (status === 'DISABLED' && rows[0].role === 'ADMIN' && rows[0].status === 'ACTIVE') {
        const other = await identityService.request(`/rest/v1/user?role=eq.ADMIN&status=eq.ACTIVE&id=neq.${encodeURIComponent(req.params.id)}&select=id&limit=1`);
        if (!other?.length) return res.status(409).json({ error: 'Cannot disable the last active administrator.' });
      }
      res.json({ success: true, status });
    }));
  }

  return app;
}

test('cannot demote the last active administrator', async (t) => {
  const app = makeApp([{ id: 'admin-2', role: 'ADMIN', status: 'ACTIVE' }], []);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  t.after(() => new Promise(r => server.close(r)));
  const port = server.address().port;

  const res = await fetch(`http://127.0.0.1:${port}/api/admin/users/admin-2`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'CUSTOMER' })
  });
  assert.equal(res.status, 409);
  const data = await res.json();
  assert.equal(data.error, 'Cannot demote or deactivate the last active administrator.');
});

test('cannot disable the last active administrator', async (t) => {
  const app = makeApp([{ id: 'admin-2', role: 'ADMIN', status: 'ACTIVE' }], []);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  t.after(() => new Promise(r => server.close(r)));
  const port = server.address().port;

  const res = await fetch(`http://127.0.0.1:${port}/api/admin/users/admin-2/disable`, {
    method: 'POST'
  });
  assert.equal(res.status, 409);
  const data = await res.json();
  assert.equal(data.error, 'Cannot disable the last active administrator.');
});

test('allows demoting an administrator when another active administrator exists', async (t) => {
  const app = makeApp(
    [{ id: 'admin-2', role: 'ADMIN', status: 'ACTIVE' }],
    [{ id: 'admin-1' }]
  );
  const server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  t.after(() => new Promise(r => server.close(r)));
  const port = server.address().port;

  const res = await fetch(`http://127.0.0.1:${port}/api/admin/users/admin-2`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'EMPLOYEE' })
  });
  assert.equal(res.status, 200);
});
