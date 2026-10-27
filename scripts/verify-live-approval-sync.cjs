// scripts/verify-live-approval-sync.cjs
// Authoritative live verification against real backend and database
require('../ai-agent/server/server/runtime-config').loadRuntimeConfig();
const assert = require('node:assert/strict');
const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const { installPortal } = require('../ai-agent/server/server/portal');

async function main() {
  console.log('=== VFINFIT LIVE PRODUCTION VERIFICATION ===');
  
  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  
  // 1. Initial State Check
  const { data: initialCustomers } = await sb.from('customer').select('id,userId,name,email,phone');
  const initialCustomerCount = initialCustomers.length;
  console.log(`[1] Initial Customer Count in DB: ${initialCustomerCount}`);
  
  const varizInitial = initialCustomers.find(c => c.email === 'singh.variz19@gmail.com');
  assert.ok(varizInitial, 'Variz Singh customer record must exist in DB');
  console.log(`[1] Variz Singh canonical customer ID: ${varizInitial.id}, userId: ${varizInitial.userId}`);
  
  const { data: initialReq } = await sb.from('service_request').select('*').eq('id', '0ce1a17f-f38d-4618-8a03-01b9bdea4d57').single();
  assert.ok(initialReq, 'Target request 0ce1a17f-f38d-4618-8a03-01b9bdea4d57 must exist');
  console.log(`[1] Target Request status before approval: ${initialReq.status}`);

  // Setup Express with real portal routes
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    if (req.headers['x-test-role']) {
      req.authUser = {
        id: req.headers['x-test-user-id'] || '5b49370c-3763-443a-a4eb-b5ac622d7b50',
        role: req.headers['x-test-role']
      };
    }
    next();
  });
  installPortal(app, {
    wrap: fn => async (req, res, next) => {
      try { await fn(req, res, next); }
      catch (e) { res.status(500).json({ error: e.message }); }
    }
  });

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[2] Real portal server mounted on internal port ${port}`);

  // Mock Admin Auth Context Helper
  const adminHeaders = {
    'content-type': 'application/json',
    'x-test-user-id': '5b49370c-3763-443a-a4eb-b5ac622d7b50',
    'x-test-role': 'ADMIN'
  };

  // 2. Security Check: Non-Admin IDOR / RBAC Rejection
  console.log('[3] Testing RBAC: Non-admin calling approve endpoint...');
  const unauthorizedRes = await fetch(`${baseUrl}/api/portal/requests/0ce1a17f-f38d-4618-8a03-01b9bdea4d57/approve`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-test-role': 'CUSTOMER', 'x-test-user-id': '518c3791-ca12-4e7e-880a-06d4338c5153' }
  });
  console.log(`    Non-admin response status: ${unauthorizedRes.status}`);
  assert.equal(unauthorizedRes.status, 403, 'Non-admin MUST receive HTTP 403 Forbidden');
  console.log('    ✓ RBAC enforced: Non-admin rejected');

  // 3. Admin Approves Request
  console.log('[4] Executing Admin Approval on 0ce1a17f-f38d-4618-8a03-01b9bdea4d57...');
  const approveRes = await fetch(`${baseUrl}/api/portal/requests/0ce1a17f-f38d-4618-8a03-01b9bdea4d57/approve`, {
    method: 'POST',
    headers: adminHeaders
  });
  const approveBody = await approveRes.json();
  console.log('    Approval response:', approveBody);
  assert.equal(approveRes.status, 200, 'Approval must return HTTP 200');
  assert.equal(approveBody.success, true, 'Approval must succeed');
  assert.equal(approveBody.portalApproval, true, 'portalApproval flag must be true');

  // 4. Verify Database State Post-Approval
  console.log('[5] Verifying authoritative DB state post-approval...');
  const { data: postCustomers } = await sb.from('customer').select('id,userId,name,email,phone');
  console.log(`    Customer Count in DB after approval: ${postCustomers.length}`);
  assert.equal(postCustomers.length, initialCustomerCount, 'Customer count MUST NOT change (ZERO duplicate customers)');
  console.log('    ✓ Idempotency verified: Exactly 0 duplicate customers created');

  const { data: postReq } = await sb.from('service_request').select('*').eq('id', '0ce1a17f-f38d-4618-8a03-01b9bdea4d57').single();
  console.log(`    Target Request status in DB: ${postReq.status}`);
  assert.equal(postReq.status, 'PAYMENT_PENDING', 'DB status must be PAYMENT_PENDING');
  console.log('    ✓ Correct state machine transition: Request transitioned to PAYMENT_PENDING');

  // 5. Verify Invoice Created
  const { data: postInvoices } = await sb.from('billing_invoices').select('*').eq('request_id', '0ce1a17f-f38d-4618-8a03-01b9bdea4d57');
  console.log(`    Generated Invoices for Request: ${postInvoices.length}`);
  assert.ok(postInvoices.length >= 1, 'Authoritative invoice must exist for approved request');
  console.log(`    Invoice #${postInvoices[0].number}, Total: ₹${postInvoices[0].total_minor / 100}, CustomerId: ${postInvoices[0].customer_id}`);
  assert.equal(postInvoices[0].customer_id, varizInitial.id, 'Invoice must belong to canonical customer');
  console.log('    ✓ Authoritative invoice created and linked to canonical customer');

  // 6. Test Idempotency: Double Approval
  console.log('[6] Testing Double Approval idempotency...');
  const doubleApproveRes = await fetch(`${baseUrl}/api/portal/requests/0ce1a17f-f38d-4618-8a03-01b9bdea4d57/approve`, {
    method: 'POST',
    headers: adminHeaders
  });
  const doubleBody = await doubleApproveRes.json();
  console.log('    Double approval response:', doubleBody);
  assert.equal(doubleApproveRes.status, 200, 'Double approval must return 200');
  
  const { data: doubleCustomers } = await sb.from('customer').select('id');
  assert.equal(doubleCustomers.length, initialCustomerCount, 'Customer count must remain identical');
  const { data: doubleInvoices } = await sb.from('billing_invoices').select('*').eq('request_id', '0ce1a17f-f38d-4618-8a03-01b9bdea4d57');
  assert.equal(doubleInvoices.length, 1, 'Must NOT create duplicate invoice');
  console.log('    ✓ Idempotency verified: Re-approval does not create duplicate invoice or customer');

  // 7. Verify GET /api/portal/data Customer Aggregation
  console.log('[7] Verifying GET /api/portal/data authoritative customer metrics...');
  const portalDataRes = await fetch(`${baseUrl}/api/portal/data`, { headers: adminHeaders });
  const portalData = await portalDataRes.json();
  
  const varizInPortal = portalData.customers.find(c => c.id === varizInitial.id || c.email === 'singh.variz19@gmail.com');
  assert.ok(varizInPortal, 'Variz Singh must be in portal customer list');
  console.log('    Variz in portal.customers:', {
    id: varizInPortal.id,
    name: varizInPortal.name,
    email: varizInPortal.email,
    phone: varizInPortal.phone,
    requestCount: varizInPortal.requestCount,
    totalBilled: varizInPortal.totalBilled
  });
  
  assert.equal(varizInPortal.name, 'Variz Singh');
  assert.equal(varizInPortal.email, 'singh.variz19@gmail.com');
  assert.equal(varizInPortal.phone, '9905358035');
  assert.equal(varizInPortal.requestCount, 4, 'Authoritative request count must be 4');
  assert.ok(varizInPortal.totalBilled > 0, 'Total billed must be positive authoritative calculation');
  console.log('    ✓ Customer Register metrics: Request count and Total Billed computed correctly from DB');

  server.close();
  console.log('\n=== ALL LIVE VERIFICATIONS PASSED CLEANLY ===');
}

main().catch(err => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
