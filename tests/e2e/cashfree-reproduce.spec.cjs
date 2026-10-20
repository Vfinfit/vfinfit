const { test, expect } = require('@playwright/test');

test('Reproduce Pay Now click behavior in Client Portal', async ({ page }) => {
  const consoleMessages = [];
  const networkRequests = [];

  page.on('console', msg => {
    consoleMessages.push(`[${msg.type()}] ${msg.text()}`);
    console.log(`[BROWSER CONSOLE ${msg.type()}]:`, msg.text());
  });

  page.on('request', req => {
    networkRequests.push(`${req.method()} ${req.url()}`);
    if (req.url().includes('cashfree') || req.url().includes('billing') || req.url().includes('invoices')) {
      console.log(`[NETWORK REQ]: ${req.method()} ${req.url()}`);
      if (req.url().includes('checkout')) {
        console.log(`[CHECKOUT POSTDATA]:`, req.postData());
        console.log(`[CHECKOUT HEADERS]:`, req.headers());
      }
    }
  });

  page.on('response', async res => {
    if (res.url().includes('cashfree') || res.url().includes('billing') || res.url().includes('order')) {
      console.log(`[NETWORK RES]: ${res.status()} ${res.url()}`);
      try {
        const text = await res.text();
        console.log(`[RES BODY]:`, text.slice(0, 300));
      } catch (e) {}
    }
  });

  // Mock FinFitAuth as CUSTOMER with matching customer record
  const fs = require('fs');
  const { createClient } = require('@supabase/supabase-js');
  for (const line of fs.readFileSync('extra.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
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
  console.log('Real client token acquired! Length:', realClientToken.length);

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

  // Intercept portal data to provide the unpaid invoice
  const unpaidInvoice = {
    id: 'b87369e3-d41a-4c1a-a353-37e4ad496cc4',
    number: 'VF-2026-0000008',
    request_id: '60b69353-f78e-40ab-93cc-00c3b840c9bd',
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
    id: '60b69353-f78e-40ab-93cc-00c3b840c9bd',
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

  await page.route('**/api/portal/data', route => {
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        customer: customerRecord,
        requests: [sampleRequest],
        invoices: [unpaidInvoice],
        receipts: [],
        payments: [],
        services: [{ id: '4bddb1a2-56f1-4b71-b630-fd2349861bc0', name: 'PAN Card Services', price: 299 }],
        customers: [customerRecord]
      })
    });
  });

  // Navigate to Client Portal
  console.log('Navigating to /client...');
  await page.goto('/client');
  await expect(page.locator('body')).toHaveAttribute('data-role', 'CUSTOMER');

  // Switch to Invoices & Receipts tab
  console.log('Switching to Invoices & Receipts tab via FinfitApp.loadTab...');
  await page.evaluate(() => FinfitApp.loadTab('customer-invoices'));

  // Look for Pay Now button
  console.log('Locating Pay Now button...');
  const payNowBtn = page.locator('button:has-text("Pay Now"), .btn-pay').first();
  await expect(payNowBtn).toBeVisible({ timeout: 10000 });
  console.log('Found Pay Now button! Clicking...');

  await payNowBtn.click();

  // Wait a bit to observe what happens
  await page.waitForTimeout(3000);

  // Check if Cashfree checkout or modal is visible
  const modal = page.locator('#modal-content');
  const modalVisible = await modal.isVisible();
  console.log('Modal visible after Pay Now click?', modalVisible);
  if (modalVisible) {
    const modalText = await modal.innerText();
    console.log('Modal text content:\n', modalText);

    // Look for Cashfree button inside modal
    const cfBtn = page.locator('button:has-text("Pay via Cashfree"), button:has-text("Cashfree")').first();
    const cfBtnVisible = await cfBtn.isVisible();
    console.log('Cashfree button in modal visible?', cfBtnVisible);
    if (cfBtnVisible) {
      console.log('Clicking Cashfree button in modal...');
      await cfBtn.click();
      await page.waitForTimeout(6000);

      console.log('Current Page URL after checkout invocation:', page.url());
      const iframeCount = await page.locator('iframe').count();
      console.log('Total iframes on page:', iframeCount);
      for (let i = 0; i < iframeCount; i++) {
        const src = await page.locator('iframe').nth(i).getAttribute('src');
        const id = await page.locator('iframe').nth(i).getAttribute('id');
        console.log(`Iframe ${i}: id="${id}", src="${src}"`);
      }
    }
  }

  // Check for any toast
  const toasts = page.locator('.toast, #toast-container > div');
  const toastCount = await toasts.count();
  for (let i = 0; i < toastCount; i++) {
    console.log(`Toast ${i}:`, await toasts.nth(i).innerText());
  }

  console.log('=== TEST REPRODUCTION COMPLETE ===');
});
