const { randomUUID } = require('node:crypto');
const FALLBACK_URL = 'https://soxsxeubcnmkmilgkhus.supabase.co';

function createStore({ env = process.env, fetchImpl = (...args) => fetch(...args) } = {}) {
  async function call(path, options = {}) {
    const url = (env.SUPABASE_URL || FALLBACK_URL).replace(/\/+$/, '');
    const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY || '';
    if (!url || !key) throw new Error('Live database is not configured.');
    const response = await fetchImpl(url + path, { ...options, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...options.headers }, signal: AbortSignal.timeout(15000) });
    const data = await response.json().catch(() => null);
    if (!response.ok) { const error = new Error('Database operation failed. Please retry or contact support.'); error.status = response.status; throw error; }
    return data;
  }
  async function rows(query, { maxRows = 5000 } = {}) {
    const result = [];
    for (let offset = 0; offset < maxRows; offset += 500) {
      const batch = await call(`/rest/v1/${query}${query.includes('?') ? '&' : '?'}limit=500&offset=${offset}`);
      if (!Array.isArray(batch)) throw new Error('Invalid database response.');
      result.push(...batch);
      if (batch.length < 500) return result;
    }
    throw new Error('Too many records to calculate safely. Narrow the report.');
  }
  async function cleanupExpiredSessions() {
    try {
      await call(`/rest/v1/extension_sessions?expires_at=lt.${encodeURIComponent(new Date().toISOString())}`, { method: 'DELETE' });
    } catch { /* cleanup is best-effort */ }
  }
  async function insert(table, value, extra = '') { return call('/rest/v1/' + table + extra, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ id: randomUUID(), ...value, updatedAt: new Date().toISOString() }) }); }
  async function patch(query, value) { return call('/rest/v1/' + query, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ...value, updatedAt: new Date().toISOString() }) }); }
  return { call, rows, insert, patch, cleanupExpiredSessions };
}
module.exports = { createStore };
