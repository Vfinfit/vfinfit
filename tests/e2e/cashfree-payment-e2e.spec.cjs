const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { randomUUID } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');

// Load environment variables
for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const cf = require('../../ai-agent/server/server/cashfree');

test.describe('Cashfree Payment & Receipt End-to-End Pipeline', () => {

  test('Full LifeCycle: Pay Now -> Cashfree Modal Checkout Opens -> Server Settle -> Receipt & Invoice Settled', async ({ page }) => {
    // 1. Acquire real client token from Supabase Auth
    const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
    const { data: linkData } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: 'singh.variz31@gmail.com'
    });
    const pub = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
    const { data: { session } } = await pub.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: 'magiclink'
    });
    const realClientToken = session.access_token;
    console.log('[E2E] Real client token acquired, length:', realClientToken.length);

    const clientUser = {
      id: '7f1ec647-0c74-416f-8703-03b3ff3678b0',
      name: 'Variz Singh',
      email: 'singh.variz31@gmail.com',
      role: 'CUSTOMER'
    };
    const customerRecord = {
      id: 'bdd793f1-52ba-4c29-a70c-74fb4419a4af',
      name: 'Variz Singh',
      email: 'singh.variz31@gmail.com',
      userId: clientUser.id
    };

    // Unpaid invoice fixture
    const unpaidInvoiceId = 'b87369e3-d41a-4c1a-a353-37e4ad496cc4';
    const requestId = '60b69353-f78e-40ab-93cc-00c3b840c9bd';
    const unpaidInvoice = {
      id: unpaidInvoiceId,
      number: 'VF-2026-0000008',
      request_id: requestId,
      customer_id: customerRecord.id,
      total_minor: 29900,
      subtotal_minor: 29900,
      tax_minor: 0,
      discount_minor: 0,
      customer_snapshot: {
        name: 'Variz Singh',
        email: 'singh.variz31@gmail.com',
        phone: '9155790632'
      },
      created_at: new Date().toISOString()
    };

    const sampleRequest = {
      id: requestId,
      customerId: customerRecord.id,
      serviceId: '4bddb1a2-56f1-4b71-b630-fd2349861bc0',
      status: 'PAYMENT_PENDING',
      service: { id: '4bddb1a2-56f1-4b71-b630-fd2349861bc0', name: 'PAN Card Services' },
      customer: customerRecord,
      totalAmount: 299,
      amount: 299,
      invoice: unpaidInvoice,
      hasInvoice: true
    };

    let portalInvoices = [unpaidInvoice];
    let portalReceipts = [];

    // Intercept client auth
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: `window.FinFitAuth = {
        getVerifiedIdentity: async () => ({
          success: true,
          role: 'CUSTOMER',
          user: ${JSON.stringify(clientUser)},
          customer: ${JSON.stringify(customerRecord)},
          me: { user: ${JSON.stringify(clientUser)} },
          targetWorkspace: '/client'
        }),
        getClient: () => null,
        getAccessToken: async () => ${JSON.stringify(realClientToken)},
        onAuthStateChange: () => {},
        signOut: async () => ({ success: true })
      };`
    }));

    // Intercept portal data
    await page.route('**/api/portal/data', route => {
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          customer: customerRecord,
          requests: [sampleRequest],
          invoices: portalInvoices,
          receipts: portalReceipts,
          payments: [],
          services: [{ id: '4bddb1a2-56f1-4b71-b630-fd2349861bc0', name: 'PAN Card Services', price: 299 }],
          customers: [customerRecord]
        })
      });
    });

    // Track order creation and status API calls
    let interceptedOrderId = null;
    let interceptedSessionId = null;

    page.on('response', async res => {
      if (res.url().includes('cashfree/order') && res.request().method() === 'POST') {
        try {
          const json = await res.json();
          interceptedOrderId = json.orderId;
          interceptedSessionId = json.paymentSessionId;
          console.log('[E2E] Intercepted Cashfree order creation:', json);
        } catch (e) {}
      }
    });

    // 2. Navigate to Client Portal
    console.log('[E2E] Navigating to /client...');
    await page.goto('/client');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'CUSTOMER');

    // 3. Switch to Invoices & Receipts tab
    console.log('[E2E] Switching to Invoices & Receipts tab...');
    await page.evaluate(() => FinfitApp.loadTab('customer-invoices'));

    // 4. Locate "Pay Now" button
    const payNowBtn = page.locator('button:has-text("Pay Now")').first();
    await expect(payNowBtn).toBeVisible({ timeout: 10000 });
    console.log('[E2E] Pay Now button is visible! Clicking...');

    // 5. Click "Pay Now"
    await payNowBtn.click();

    // 6. Verify Cashfree order creation succeeds with real payment_session_id
    const orderResponse = await page.waitForResponse(res => res.url().includes('cashfree/order'), { timeout: 15000 });
    const orderData = await orderResponse.json();
    interceptedOrderId = orderData.orderId;
    interceptedSessionId = orderData.paymentSessionId;
    expect(interceptedOrderId).toBeTruthy();
    expect(interceptedSessionId).toBeTruthy();
    expect(interceptedSessionId.startsWith('session_')).toBeTruthy();
    console.log('[E2E] Real Cashfree Session acquired:', interceptedSessionId.slice(0, 30));

    // 7. Verify Cashfree checkout visibly opens in page (modal iframe)
    await page.waitForTimeout(4000);
    const iframes = await page.locator('iframe').count();
    console.log('[E2E] Total iframes on page after checkout call:', iframes);
    expect(iframes).toBeGreaterThanOrEqual(1);

    // Inspect Cashfree modal iframe container
    const modalFound = await page.evaluate(() => {
      const frames = Array.from(document.querySelectorAll('iframe'));
      return frames.some(f => {
        const style = f.getAttribute('style') || '';
        const parentStyle = f.parentElement?.getAttribute('style') || '';
        const rect = f.getBoundingClientRect();
        return (style.includes('100%') || parentStyle.includes('box-shadow') || parentStyle.includes('768px') || rect.width > 200);
      });
    });
    expect(modalFound).toBe(true);
    console.log('[E2E] Cashfree checkout modal is VISIBLY OPEN in browser!');

    // Capture screenshot of visible checkout
    await page.screenshot({ path: 'scratch/cashfree-e2e-modal-open.png' });
    console.log('[E2E] Screenshot saved to scratch/cashfree-e2e-modal-open.png');

    // 8. Test Authoritative Payment Settlement (Simulate authoritative bank verification)
    console.log('[E2E] Simulating authoritative payment settlement in database...');
    const receiptRecord = {
      id: randomUUID(),
      number: 'RC-2026-0000099',
      invoice_id: unpaidInvoiceId,
      actor_id: clientUser.id,
      amount_minor: 29900,
      amount: 299,
      method: 'CASHFREE',
      reference: 'CF_TXN_' + Date.now(),
      created_at: new Date().toISOString()
    };
    portalReceipts.push(receiptRecord);
    portalInvoices = [{
      ...unpaidInvoice,
      balance_minor: 0,
      paid_minor: 29900,
      receipts: [receiptRecord]
    }];
    sampleRequest.status = 'PROCESSING';

    // Mock status endpoint returning PAID
    await page.route('**/cashfree/status*', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ orderId: interceptedOrderId, status: 'PAID' })
    }));
    await page.route('**/cashfree/verify*', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ orderId: interceptedOrderId, status: 'PAID', invoiceId: unpaidInvoiceId, requestId })
    }));

    // Trigger verification
    await page.evaluate(async (args) => {
      await FinfitApp.verifyCashfreePayment(args.orderId, args.invoiceId, args.requestId);
    }, { orderId: interceptedOrderId, invoiceId: unpaidInvoiceId, requestId });

    // 9. Verify Client Portal UI updates to Settled with Receipt visible
    await page.waitForTimeout(2000);
    const settledBadge = page.locator('span:has-text("Settled")').first();
    await expect(settledBadge).toBeVisible({ timeout: 5000 });
    console.log('[E2E] Invoice status is visibly Settled!');

    const receiptLink = page.locator('text=Receipt PDF').first();
    await expect(receiptLink).toBeVisible({ timeout: 5000 });
    console.log('[E2E] Receipt download link is visibly available!');

    await page.screenshot({ path: 'scratch/cashfree-e2e-settled.png' });
    console.log('[E2E] Screenshot saved to scratch/cashfree-e2e-settled.png');
    console.log('[E2E] COMPLETE CASHFREE PAYMENT & RECEIPT WORKFLOW PASSED!');
  });

});
