const { createHmac, timingSafeEqual, randomUUID } = require('node:crypto');
const { createStore } = require('./store');

const API_VERSION = '2025-01-01';
const endpoints = { sandbox: 'https://sandbox.cashfree.com/pg', production: 'https://api.cashfree.com/pg' };

function config(env = process.env) {
  const mode = (env.CASHFREE_ENV || '').trim() === 'production' ? 'production' : 'sandbox';
  return {
    enabled: (env.CASHFREE_ENABLED || '').trim() === 'true',
    mode,
    appId: (env.CASHFREE_APP_ID || '').trim(),
    secret: (env.CASHFREE_SECRET_KEY || '').trim(),
    base: endpoints[mode]
  };
}

function signature(body, timestamp, secret) {
  return createHmac('sha256', secret).update(String(timestamp) + body).digest('base64');
}

function validSignature(body, timestamp, supplied, secret, maxAgeSeconds = 0) {
  if (!body || !timestamp || !supplied || !secret) return false;
  if (maxAgeSeconds > 0) {
    const tsNum = Number(timestamp);
    if (Number.isFinite(tsNum)) {
      const tsSec = tsNum > 1e11 ? Math.floor(tsNum / 1000) : tsNum;
      const nowSec = Math.floor(Date.now() / 1000);
      if (Math.abs(nowSec - tsSec) > maxAgeSeconds) return false;
    }
  }
  const expected = Buffer.from(signature(body, timestamp, secret));
  const received = Buffer.from(String(supplied));
  return expected.length === received.length && timingSafeEqual(expected, received);
}

async function provider(path, options = {}, env = process.env, fetchImpl = fetch) {
  const cfg = config(env);
  if (!cfg.enabled || !cfg.appId || !cfg.secret) {
    const error = new Error('Online payment is temporarily unavailable.');
    error.status = 503;
    throw error;
  }
  const response = await fetchImpl(cfg.base + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-api-version': API_VERSION,
      'x-client-id': cfg.appId,
      'x-client-secret': cfg.secret,
      ...options.headers
    },
    signal: AbortSignal.timeout(15000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.message || 'Cashfree could not process this request.');
    error.status = response.status;
    throw error;
  }
  return result;
}

async function advanceApplicationIfPaid(store, requestId, actorId) {
  if (!requestId) return null;
  const requests = await store.rows(`service_request?id=eq.${encodeURIComponent(requestId)}&select=id,status,customerId`);
  const appRow = requests[0];
  if (!appRow) return null;
  if (appRow.status !== 'PAYMENT_PENDING') {
    return { applicationStatus: appRow.status, alreadyAdvanced: true };
  }

  // Authoritative Rule: Verify that ALL invoices for this application are fully paid
  const invoices = await store.rows(`billing_invoices?request_id=eq.${encodeURIComponent(requestId)}&select=id,total_minor`);
  if (!invoices.length) return null;

  const invIds = invoices.map(i => i.id);
  const rBatches = [];
  for (let i = 0; i < invIds.length; i += 50) {
    rBatches.push(store.rows(`billing_receipts?invoice_id=in.(${invIds.slice(i, i + 50).map(encodeURIComponent).join(',')})&select=invoice_id,amount_minor`));
  }
  const receipts = (await Promise.all(rBatches)).flat();

  let totalInvoicedMinor = 0n;
  for (const inv of invoices) {
    totalInvoicedMinor += BigInt(inv.total_minor || 0);
  }
  let totalPaidMinor = 0n;
  for (const rc of receipts) {
    totalPaidMinor += BigInt(rc.amount_minor || 0);
  }

  // Integer minor units / paise exact comparison: verifiedPaidAmount >= totalInvoiceAmount
  if (totalInvoicedMinor > 0n && totalPaidMinor >= totalInvoicedMinor) {
    // 1. Update application status (only valid columns on service_request: status, status_reason, updatedAt)
    await store.patch(`service_request?id=eq.${encodeURIComponent(requestId)}&status=eq.PAYMENT_PENDING`, {
      status: 'PROCESSING',
      status_reason: 'Invoice paid in full; processing started'
    });

    // 2. Insert audit trail into application_history
    await store.call('/rest/v1/application_history', {
      method: 'POST',
      headers: { 'Prefer': 'return=representation' },
      body: JSON.stringify({
        request_id: requestId,
        actor_id: actorId || null,
        previous_status: 'PAYMENT_PENDING',
        new_status: 'PROCESSING',
        reason: 'Invoice paid in full; processing started'
      })
    }).catch(e => console.warn('[settle] application_history write error:', e.message));

    // 3. Insert customer notification (idempotent with event_key)
    if (actorId) {
      await store.call('/rest/v1/portal_notifications', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=ignore-duplicates' },
        body: JSON.stringify({
          event_key: `PAYMENT_PROCESSING:${requestId}`,
          recipient_user_id: actorId,
          event_type: 'PAYMENT_COMPLETED',
          title: 'Payment received — application processing started',
          body: 'Your payment has been verified and your application is now being processed.',
          request_id: requestId
        })
      }).catch(e => console.warn('[settle] notification write error:', e.message));
    }

    return { applicationStatus: 'PROCESSING', transitioned: true };
  }

  return { applicationStatus: 'PAYMENT_PENDING', transitioned: false, remainingBalanceMinor: (totalInvoicedMinor - totalPaidMinor).toString() };
}

async function settle(store, attempt, payment) {
  if (!attempt) return null;
  if (payment.payment_status !== 'SUCCESS' && payment.order_status !== 'PAID') return attempt;
  if (attempt.status === 'PAID') {
    let advResult = null;
    if (attempt.request_id && typeof store?.rows === 'function') {
      advResult = await advanceApplicationIfPaid(store, attempt.request_id, attempt.customer_user_id);
    }
    return {
      ...attempt,
      status: 'PAID',
      applicationStatus: advResult?.applicationStatus
    };
  }

  const amount = Math.round(Number(payment.payment_amount || payment.order_amount) * 100);
  if (amount !== Number(attempt.amount_minor) || String(payment.payment_currency || payment.order_currency) !== 'INR') {
    throw new Error('Payment amount or currency does not match the invoice.');
  }
  const cfPaymentId = String(payment.cf_payment_id || payment.order_id || '');
  const bankRef = String(payment.bank_reference || payment.payment_group || '');
  const reconcileResult = await store.call('/rest/v1/rpc/portal_reconcile_cashfree_payment', {
    method: 'POST',
    body: JSON.stringify({
      p_attempt_id: attempt.id,
      p_cf_payment_id: cfPaymentId,
      p_bank_reference: bankRef
    })
  });

  // Authoritatively advance application to PROCESSING if all invoices are paid
  const advResult = await advanceApplicationIfPaid(store, attempt.request_id, attempt.customer_user_id);

  try {
    const notificationJobs = require('../../../api/notification-jobs');
    if (notificationJobs && notificationJobs.dispatch) {
      await notificationJobs.dispatch({ store }).catch(e => console.warn('[settle] immediate receipt dispatch error:', e));
    }
  } catch (e) {
    console.warn('[settle] notification dispatch error:', e);
  }

  return {
    ...(reconcileResult || { attempt }),
    status: reconcileResult?.attempt?.status || 'PAID',
    applicationStatus: advResult?.applicationStatus
  };
}

function installWebhook(app, { wrap, store = createStore() }) {
  app.post(['/api/webhooks/cashfree', '/api/cashfree/webhook', '/payments/cashfree/webhook'], wrap(async (req, res) => {
    const cfg = config();
    const raw = Buffer.isBuffer(req.rawBody) ? req.rawBody.toString('utf8') : '';
    if (!cfg.enabled || !validSignature(raw, req.get('x-webhook-timestamp'), req.get('x-webhook-signature'), cfg.secret, 300)) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }
    const payment = req.body?.data?.payment || {}, order = req.body?.data?.order || {};
    if (!order.order_id) return res.status(400).json({ error: 'Missing Cashfree order.' });
    const attempts = await store.rows(`billing_payment_attempts?order_id=eq.${encodeURIComponent(order.order_id)}&select=*`);
    if (!attempts[0]) return res.status(200).json({ received: true });
    await settle(store, attempts[0], { ...order, ...payment });
    res.json({ received: true });
  }));
}

function installRoutes(app, { wrap, store, ownRequest }) {
  // Canonical order initiation for client invoice
  app.post('/api/portal/requests/:id/billing/:invoiceId/cashfree/order', wrap(async (req, res) => {
    if (req.authUser.role !== 'CUSTOMER') return res.status(403).json({ error: 'Client portal access is required.' });
    const request = await ownRequest(req, req.params.id);
    if (!request) return res.status(404).json({ error: 'Application not found.' });
    if (request.status !== 'PAYMENT_PENDING') return res.status(409).json({ error: 'Payment is not available for this application.' });
    
    const invoices = await store.rows(`billing_invoices?id=eq.${encodeURIComponent(req.params.invoiceId)}&request_id=eq.${request.id}&select=*`);
    const invoice = invoices[0];
    if (!invoice) return res.status(404).json({ error: 'Invoice not found.' });
    
    const receipts = await store.rows(`billing_receipts?invoice_id=eq.${invoice.id}&select=amount_minor`);
    const balance = Number(invoice.total_minor) - receipts.reduce((sum, row) => sum + Number(row.amount_minor), 0);
    if (balance <= 0) return res.status(409).json({ error: 'This invoice is already paid.' });
    
    const cfg = config();
    if (!cfg.enabled) return res.status(503).json({ error: 'Online payment is temporarily unavailable.' });

    // Idempotent attempt reuse: check if an ACTIVE attempt already exists for this invoice & user with same balance
    const activeAttempts = await store.rows(
      `billing_payment_attempts?invoice_id=eq.${encodeURIComponent(invoice.id)}&customer_user_id=eq.${encodeURIComponent(req.authUser.id)}&status=eq.ACTIVE&amount_minor=eq.${balance}&select=*&order=created_at.desc&limit=1`
    );
    if (activeAttempts[0]) {
      const existing = activeAttempts[0];
      try {
        const existingOrder = await provider('/orders/' + encodeURIComponent(existing.order_id));
        if (existingOrder) {
          if (existingOrder.order_status === 'ACTIVE' && existingOrder.payment_session_id) {
            return res.status(200).json({ paymentSessionId: existingOrder.payment_session_id, mode: cfg.mode, orderId: existing.order_id });
          }
          if (existingOrder.order_status === 'PAID') {
            await settle(store, existing, existingOrder);
            return res.status(409).json({ error: 'This invoice is already paid.' });
          }
        }
      } catch (err) {
        // Existing order in Cashfree expired or failed; proceed to create fresh attempt below
      }
    }

    const attemptId = randomUUID();
    const orderId = `VFIN_${attemptId.replaceAll('-', '')}`;
    await store.call('/rest/v1/billing_payment_attempts', {
      method: 'POST',
      body: JSON.stringify({
        id: attemptId,
        order_id: orderId,
        invoice_id: invoice.id,
        request_id: request.id,
        customer_user_id: req.authUser.id,
        amount_minor: balance,
        currency: 'INR',
        environment: cfg.mode,
        status: 'CREATED'
      })
    });

    try {
      const origin = (process.env.WEBSITE_URL || 'https://www.vfinfit.com').replace(/\/$/, '');
      const custSnapshot = invoice.customer_snapshot || {};
      const result = await provider('/orders', {
        method: 'POST',
        headers: { 'x-idempotency-key': attemptId },
        body: JSON.stringify({
          order_id: orderId,
          order_amount: balance / 100,
          order_currency: 'INR',
          customer_details: {
            customer_id: req.authUser.id,
            customer_name: custSnapshot.name || 'VFinFit Client',
            customer_email: custSnapshot.email || req.authUser.email,
            customer_phone: String(custSnapshot.phone || '9999999999').replace(/\D/g, '').slice(-10) || '9999999999'
          },
          order_meta: {
            return_url: `${origin}/client?cashfree_order_id=${encodeURIComponent(orderId)}`,
            notify_url: `${origin}/api/cashfree/webhook`
          },
          order_note: `Invoice ${invoice.number}`
        })
      });
      await store.call(`/rest/v1/billing_payment_attempts?id=eq.${attemptId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'ACTIVE',
          cf_order_id: String(result.cf_order_id || ''),
          updated_at: new Date().toISOString()
        })
      });
      res.status(201).json({ paymentSessionId: result.payment_session_id, mode: cfg.mode, orderId });
    } catch (error) {
      await store.call(`/rest/v1/billing_payment_attempts?id=eq.${attemptId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'FAILED', updated_at: new Date().toISOString() })
      }).catch(() => {});
      throw error;
    }
  }));

  // Authoritative status verification for specific invoice
  app.get('/api/portal/requests/:id/billing/:invoiceId/cashfree/status', wrap(async (req, res) => {
    if (req.authUser.role !== 'CUSTOMER') return res.status(403).json({ error: 'Client portal access is required.' });
    const request = await ownRequest(req, req.params.id);
    if (!request) return res.status(404).json({ error: 'Application not found.' });
    const orderId = String(req.query.order_id || '');
    const attempts = await store.rows(`billing_payment_attempts?order_id=eq.${encodeURIComponent(orderId)}&invoice_id=eq.${encodeURIComponent(req.params.invoiceId)}&customer_user_id=eq.${encodeURIComponent(req.authUser.id)}&select=*`);
    if (!attempts[0]) return res.status(404).json({ error: 'Payment attempt not found.' });
    
    if (attempts[0].status !== 'PAID') {
      // Rule 15: Authoritative success based on payments transaction inspection
      const payments = await provider('/orders/' + encodeURIComponent(orderId) + '/payments').catch(() => []);
      const successfulPayment = Array.isArray(payments) ? payments.find(p => p.payment_status === 'SUCCESS') : null;
      if (successfulPayment) {
        await settle(store, attempts[0], successfulPayment);
      } else {
        const order = await provider('/orders/' + encodeURIComponent(orderId)).catch(() => null);
        if (order && order.order_status === 'PAID') {
          await settle(store, attempts[0], order);
        }
      }
    }
    const current = (await store.rows(`billing_payment_attempts?id=eq.${attempts[0].id}&select=status`))[0];
    const currentReq = (await store.rows(`service_request?id=eq.${encodeURIComponent(request.id)}&select=status`))[0];
    res.json({
      orderId,
      status: current ? current.status : attempts[0].status,
      applicationStatus: currentReq ? currentReq.status : undefined
    });
  }));

  // Authoritative payment verification endpoint (POST /api/portal/cashfree/verify & POST /payments/cashfree/verify)
  const verifyHandler = wrap(async (req, res) => {
    if (!req.authUser || req.authUser.role !== 'CUSTOMER') {
      return res.status(403).json({ error: 'Client portal access is required.' });
    }
    const orderId = String(req.body?.orderId || req.body?.order_id || req.query.order_id || '');
    if (!orderId) return res.status(400).json({ error: 'Order ID is required.' });

    // IDOR check: Client can only verify their own attempts
    const attempts = await store.rows(
      `billing_payment_attempts?order_id=eq.${encodeURIComponent(orderId)}&customer_user_id=eq.${encodeURIComponent(req.authUser.id)}&select=*`
    );
    if (!attempts[0]) return res.status(404).json({ error: 'Payment attempt not found.' });

    const attempt = attempts[0];
    if (attempt.status !== 'PAID') {
      const payments = await provider('/orders/' + encodeURIComponent(orderId) + '/payments').catch(() => []);
      const successfulPayment = Array.isArray(payments) ? payments.find(p => p.payment_status === 'SUCCESS') : null;
      if (successfulPayment) {
        await settle(store, attempt, successfulPayment);
      } else {
        const order = await provider('/orders/' + encodeURIComponent(orderId)).catch(() => null);
        if (order && order.order_status === 'PAID') {
          await settle(store, attempt, order);
        }
      }
    }

    const current = (await store.rows(`billing_payment_attempts?id=eq.${attempt.id}&select=status`))[0];
    const currentReq = (await store.rows(`service_request?id=eq.${encodeURIComponent(attempt.request_id)}&select=status`))[0];
    res.json({
      orderId,
      status: current ? current.status : attempt.status,
      applicationStatus: currentReq ? currentReq.status : undefined,
      invoiceId: attempt.invoice_id,
      requestId: attempt.request_id
    });
  });

  app.post('/api/portal/cashfree/verify', verifyHandler);
  app.post('/payments/cashfree/verify', verifyHandler);
  app.get('/api/portal/cashfree/verify', verifyHandler);
}

module.exports = {
  API_VERSION,
  config,
  signature,
  validSignature,
  provider,
  settle,
  advanceApplicationIfPaid,
  installWebhook,
  installRoutes
};
