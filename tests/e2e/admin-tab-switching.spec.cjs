const { test, expect } = require('@playwright/test');

const mockAuthAdmin = `window.FinFitAuth = {
  getVerifiedIdentity: async () => ({
    success: true,
    role: 'ADMIN',
    user: { id: '5b49370c-3763-443a-a4eb-b5ac622d7b50', name: 'VFinFit Admin', email: 'admin@finfit.in', role: 'ADMIN' },
    me: { user: { id: '5b49370c-3763-443a-a4eb-b5ac622d7b50', role: 'ADMIN' } },
    targetWorkspace: '/admin'
  }),
  getClient: () => null,
  getAccessToken: async () => 'test-admin-bearer-token',
  onAuthStateChange: () => {},
  signOut: async () => ({ success: true })
};`;

const mockPortalData = {
  requests: [
    {
      id: 'req-srv-001',
      serviceId: 'srv-001',
      customerId: 'cust-001',
      status: 'PENDING',
      notes: 'GST Filing Request',
      createdAt: new Date().toISOString(),
      service: { id: 'srv-001', name: 'GST Filing' },
      customer: { id: 'cust-001', name: 'Rohan Sharma', email: 'rohan@example.com' },
      totalAmount: 1999
    }
  ],
  invoices: [
    {
      id: 'inv-001',
      number: 'VF-2026-INV-001',
      request_id: 'req-srv-001',
      customer_id: 'cust-001',
      total_minor: 199900,
      subtotal_minor: 169407,
      tax_minor: 30493,
      customer_snapshot: { name: 'Rohan Sharma', email: 'rohan@example.com' },
      created_at: new Date().toISOString()
    }
  ],
  receipts: [],
  services: [{ id: 'srv-001', name: 'GST Filing', price: 1999 }],
  customers: [{ id: 'cust-001', name: 'Rohan Sharma', email: 'rohan@example.com' }],
  payments: []
};

test.describe('Admin Tab Switching & Race-Condition Isolation', () => {

  test('P0 Network Race 1: Clicking Invoices while Service Requests is pending NEVER renders Service Requests in Invoices tab', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    let requestCallCount = 0;
    await page.route('**/api/portal/data', async route => {
      requestCallCount++;
      const currentCall = requestCallCount;
      if (currentCall === 1) {
        // Slow Service Requests response (call 1 from clicking Service Requests)
        await new Promise(r => setTimeout(r, 700));
      } else if (currentCall === 2) {
        // Fast Invoices response (call 2 from clicking Invoices)
        await new Promise(r => setTimeout(r, 100));
      }
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(mockPortalData)
      });
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    // Click Service Requests tab
    const requestsNav = page.locator('#top-nav button:has-text("Service Requests")');
    await expect(requestsNav).toBeVisible();
    await requestsNav.click();

    // Immediately click Invoices tab before the 700ms delayed response returns
    const invoicesNav = page.locator('#top-nav button:has-text("Invoices")');
    await expect(invoicesNav).toBeVisible();
    await invoicesNav.click();

    // Breadcrumbs must indicate Invoices
    await expect(page.locator('#op-crumb-current')).toHaveText('Invoices');

    // Over the next 1.2 seconds, "All Service Requests" panel title MUST NEVER appear inside #view-container
    for (let i = 0; i < 12; i++) {
      const containerText = await page.locator('#view-container').innerText();
      expect(containerText).not.toContain('All Service Requests');
      await page.waitForTimeout(100);
    }

    // Invoices view must settle cleanly with Invoice Register
    await expect(page.locator('#view-container')).toContainText('Invoice Register & Billing History');
  });

  test('P0 Network Race 2: Invoices slow (700ms), Service Requests fast (100ms) NEVER renders Invoices in Service Requests tab', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    let requestCallCount = 0;
    await page.route('**/api/portal/data', async route => {
      requestCallCount++;
      const currentCall = requestCallCount;
      if (currentCall === 1) {
        // Slow Invoices response
        await new Promise(r => setTimeout(r, 700));
      } else if (currentCall === 2) {
        // Fast Service Requests response
        await new Promise(r => setTimeout(r, 100));
      }
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(mockPortalData)
      });
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    // Click Invoices tab first
    const invoicesNav = page.locator('#top-nav button:has-text("Invoices")');
    await invoicesNav.click();

    // Immediately click Service Requests tab
    const requestsNav = page.locator('#top-nav button:has-text("Service Requests")');
    await requestsNav.click();

    await expect(page.locator('#op-crumb-current')).toHaveText('Service Requests');

    // Over the next 1.2 seconds, "Invoice Register & Billing History" MUST NEVER appear
    for (let i = 0; i < 12; i++) {
      const containerText = await page.locator('#view-container').innerText();
      expect(containerText).not.toContain('Invoice Register & Billing History');
      await page.waitForTimeout(100);
    }

    // Service Requests must settle cleanly
    await expect(page.locator('#view-container')).toContainText('All Service Requests');
  });

  test('P0 Network Race 3: Dual slow responses (500ms each) correctly settle on the last selected tab', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    await page.route('**/api/portal/data', async route => {
      await new Promise(r => setTimeout(r, 400));
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(mockPortalData)
      });
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    const invoicesNav = page.locator('#top-nav button:has-text("Invoices")');
    const requestsNav = page.locator('#top-nav button:has-text("Service Requests")');

    await requestsNav.click();
    await page.waitForTimeout(50);
    await invoicesNav.click();

    await expect(page.locator('#op-crumb-current')).toHaveText('Invoices');
    await page.waitForTimeout(600);

    await expect(page.locator('#view-container')).toContainText('Invoice Register & Billing History');
    const text = await page.locator('#view-container').innerText();
    expect(text).not.toContain('All Service Requests');
  });

  test('Full 10-Tab Admin Navigation Cycle maintains strict tab isolation across all views', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    await page.route('**/api/portal/data', route => {
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockPortalData,
          users: [{ id: 'u-1', email: 'admin@finfit.in', role: 'ADMIN' }],
          kiosks: [{ id: 'k-1', name: 'Patna Kiosk', status: 'ONLINE' }],
          documentTypes: [{ id: 'd-1', name: 'PAN Card', isRequired: true }],
          offers: [{ id: 'o-1', code: 'TAX50', discountType: 'FLAT', value: 50, isActive: true }],
          commissions: [{ id: 'c-1', role: 'PRIMARY', amount: 500, status: 'APPROVED' }]
        })
      });
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    const tabSequence = [
      { name: 'Dashboard', expectedSnippet: 'Revenue' },
      { name: 'Customers', expectedSnippet: 'Client Register' },
      { name: 'Invoices', expectedSnippet: 'Invoice Register & Billing History' },
      { name: 'Service Requests', expectedSnippet: 'All Service Requests' },
      { name: 'Kiosks & Agents', expectedSnippet: 'Kiosk Network' },
      { name: 'Services', expectedSnippet: 'Service Catalogue' },
      { name: 'Document Schemas', expectedSnippet: 'Document Schemas' },
      { name: 'Taxes & Offers', expectedSnippet: 'Taxes & Coupon Rules' },
      { name: 'Commissions', expectedSnippet: 'Commissions & Payouts' },
      { name: 'Invoices', expectedSnippet: 'Invoice Register & Billing History' },
      { name: 'Service Requests', expectedSnippet: 'All Service Requests' },
      { name: 'Dashboard', expectedSnippet: 'Revenue' }
    ];

    for (const step of tabSequence) {
      const btn = page.locator(`#top-nav button:has-text("${step.name}")`);
      await expect(btn).toBeVisible();
      await btn.click();
      await expect(page.locator('#view-container')).toContainText(step.expectedSnippet);
      await page.waitForTimeout(50);
    }
  });

  test('Rapid tab switching stress test (20 cycles) maintains strict tab content isolation', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    await page.route('**/api/portal/data', route => {
      setTimeout(() => {
        route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            requests: [{ id: 'req-1', status: 'PENDING', totalAmount: 500, customerName: 'Client 1', serviceName: 'Tax Filing' }],
            invoices: [{ id: 'inv-1', number: 'VF-001', total_minor: 50000, customer_snapshot: { name: 'Client 1' } }],
            receipts: [],
            services: [{ id: 'srv-1', name: 'Tax Filing', price: 500 }],
            customers: [{ id: 'cust-1', name: 'Client 1' }],
            payments: []
          })
        });
      }, Math.floor(Math.random() * 50));
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    const invBtn = page.locator('#top-nav button:has-text("Invoices")');
    const reqBtn = page.locator('#top-nav button:has-text("Service Requests")');
    const custBtn = page.locator('#top-nav button:has-text("Customers")');

    // Rapidly cycle tabs 20 times
    for (let i = 0; i < 20; i++) {
      if (i % 3 === 0) await invBtn.click();
      else if (i % 3 === 1) await reqBtn.click();
      else await custBtn.click();
      await page.waitForTimeout(30);
    }

    // Land on Invoices
    await invBtn.click();
    await page.waitForTimeout(500);

    // Assert that active view container contains Invoices and NOT Requests or Customers
    await expect(page.locator('#view-container')).toContainText('Invoice Register & Billing History');
    const finalContent = await page.locator('#view-container').innerText();
    expect(finalContent).not.toContain('All Service Requests');
  });

  test('Realtime update while on Invoices tab does NOT overwrite Invoices with Service Requests', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    await page.route('**/api/portal/data', route => {
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(mockPortalData)
      });
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    const invoicesNav = page.locator('#top-nav button:has-text("Invoices")');
    await invoicesNav.click();
    await expect(page.locator('#view-container')).toContainText('Invoice Register & Billing History');

    // Dispatch a mock realtime / storage event that triggers syncRequests()
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('finfit:request-updated'));
    });

    await page.waitForTimeout(300);

    // Invoices view MUST remain intact
    await expect(page.locator('#view-container')).toContainText('Invoice Register & Billing History');
    const text = await page.locator('#view-container').innerText();
    expect(text).not.toContain('All Service Requests');
  });

  test('P0 Stale Error Isolation: Slow failing Service Requests API after user switched to Invoices does NOT render error in Invoices tab', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    let requestCallCount = 0;
    await page.route('**/api/portal/data', async route => {
      requestCallCount++;
      const currentCall = requestCallCount;
      if (currentCall === 1) {
        // Slow Service Requests response that eventually fails with 500 error
        await new Promise(r => setTimeout(r, 700));
        route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, error: 'Database timeout on service requests' })
        });
      } else if (currentCall === 2) {
        // Fast Invoices response (100ms) that succeeds
        await new Promise(r => setTimeout(r, 100));
        route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(mockPortalData)
        });
      } else {
        route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(mockPortalData)
        });
      }
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    // Click Service Requests
    const reqBtn = page.locator('#top-nav button:has-text("Service Requests")');
    await reqBtn.click();

    // Immediately click Invoices before call 1 finishes
    const invBtn = page.locator('#top-nav button:has-text("Invoices")');
    await invBtn.click();

    // Wait 1 second so call 1's 500 error resolves while Invoices is active
    await page.waitForTimeout(1000);

    // Invoices view MUST remain displayed; the 500 error from Service Requests must NOT overwrite Invoices!
    await expect(page.locator('#view-container')).toContainText('Invoice Register & Billing History');
    const containerText = await page.locator('#view-container').innerText();
    expect(containerText).not.toContain('Could not load service requests');
    expect(containerText).not.toContain('Unable to Load Tab Data');
    expect(containerText).not.toContain('All Service Requests');
  });

  test('P0 50-Cycle Ultra-Rapid Switching Stress Test with interleaved Realtime events', async ({ page }) => {
    test.setTimeout(60000);

    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    await page.route('**/api/portal/data', route => {
      setTimeout(() => {
        route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(mockPortalData)
        });
      }, Math.floor(Math.random() * 30));
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    const invBtn = page.locator('#top-nav button:has-text("Invoices")');
    const reqBtn = page.locator('#top-nav button:has-text("Service Requests")');
    const custBtn = page.locator('#top-nav button:has-text("Customers")');
    const dashBtn = page.locator('#top-nav button:has-text("Dashboard")');

    const buttons = [invBtn, reqBtn, custBtn, dashBtn];

    for (let i = 0; i < 40; i++) {
      await buttons[i % 4].click();
      if (i % 4 === 0) {
        // Dispatch concurrent realtime sync event during rapid switching
        await page.evaluate(() => {
          window.dispatchEvent(new CustomEvent('finfit:request-updated'));
        });
      }
      await page.waitForTimeout(20);
    }

    // Finally settle on Invoices
    await invBtn.click();
    await page.waitForTimeout(400);

    // Assert that active view container contains Invoices and zero contaminated content
    await expect(page.locator('#view-container')).toContainText('Invoice Register & Billing History');
    const finalContent = await page.locator('#view-container').innerText();
    expect(finalContent).not.toContain('All Service Requests');
    expect(finalContent).not.toContain('Client Register');
  });
});


