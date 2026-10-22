const { test, expect } = require('@playwright/test');

const mockAuthClientA = `window.FinFitAuth = {
  getVerifiedIdentity: async () => ({
    success: true,
    role: 'CUSTOMER',
    user: { id: 'cust-user-a', name: 'Aarav Patel', email: 'aarav@client-a.test', role: 'CUSTOMER' },
    me: { user: { id: 'cust-user-a', role: 'CUSTOMER' } },
    targetWorkspace: '/client'
  }),
  getClient: () => null,
  getAccessToken: async () => 'test-client-a-bearer-token',
  onAuthStateChange: () => {},
  signOut: async () => ({ success: true })
};`;

const mockPortalDataClientA = {
  requests: [
    {
      id: 'req-cl-001',
      serviceId: 'srv-001',
      customerId: 'cust-a-id',
      status: 'PROCESSING',
      notes: 'ITR-1 Filing for Aarav Patel',
      createdAt: new Date().toISOString(),
      service: { id: 'srv-001', name: 'Income Tax Return (ITR-1)' },
      customer: { id: 'cust-a-id', name: 'Aarav Patel', email: 'aarav@client-a.test' },
      totalAmount: 1499,
      customerName: 'Aarav Patel',
      customerEmail: 'aarav@client-a.test'
    }
  ],
  invoices: [
    {
      id: 'inv-cl-001',
      number: 'VF-2026-INV-CL001',
      request_id: 'req-cl-001',
      customer_id: 'cust-a-id',
      total_minor: 149900,
      subtotal_minor: 127034,
      tax_minor: 22866,
      customer_snapshot: { name: 'Aarav Patel', email: 'aarav@client-a.test' },
      created_at: new Date().toISOString()
    }
  ],
  receipts: [],
  services: [
    { id: 'srv-001', name: 'Income Tax Return (ITR-1)', category: 'INDIVIDUAL', price: 1499 },
    { id: 'srv-002', name: 'GST Registration', category: 'BUSINESS', price: 2499 }
  ],
  customers: [{ id: 'cust-a-id', name: 'Aarav Patel', email: 'aarav@client-a.test' }],
  deliverables: [
    {
      id: 'deliv-cl-001',
      requestId: 'req-cl-001',
      fileName: 'ITR_V_Acknowledgement_AY2026-27.pdf',
      serviceName: 'Income Tax Return (ITR-1)',
      fileSize: '450 KB',
      uploadedBy: 'CA Workstation',
      deliveredAt: new Date().toISOString()
    }
  ],
  payments: []
};

test.describe('Client Portal Tab Switching, State Isolation & IDOR Verification', () => {

  test('Client 4-Tab Full Cycle: Marketplace -> My Applications -> Invoices & Receipts -> Deliverables Vault', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthClientA
    }));

    await page.route('**/api/portal/data', route => {
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(mockPortalDataClientA)
      });
    });

    await page.goto('/client');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'CUSTOMER');

    const cycle = [
      { tab: 'Marketplace', snippet: 'Subscription Bundles' },
      { tab: 'My Applications', snippet: 'My Applications' },
      { tab: 'Invoices & Receipts', snippet: 'Invoices & Receipts' },
      { tab: 'Deliverables Vault', snippet: 'Client Delivery Vault' },
      { tab: 'Invoices & Receipts', snippet: 'Invoices & Receipts' },
      { tab: 'My Applications', snippet: 'My Applications' },
      { tab: 'Marketplace', snippet: 'Subscription Bundles' }
    ];

    for (const step of cycle) {
      const btn = page.locator(`#top-nav button:has-text("${step.tab}")`);
      await expect(btn).toBeVisible();
      await btn.click();
      await expect(page.locator('#view-container')).toContainText(step.snippet);
      await page.waitForTimeout(50);
    }
  });

  test('Rapid Client tab switching stress test (20 cycles) maintains strict isolation', async ({ page }) => {
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthClientA
    }));

    await page.route('**/api/portal/data', route => {
      setTimeout(() => {
        route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(mockPortalDataClientA)
        });
      }, Math.floor(Math.random() * 50));
    });

    await page.goto('/client');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'CUSTOMER');

    const marketBtn = page.locator('#top-nav button:has-text("Marketplace")');
    const appsBtn = page.locator('#top-nav button:has-text("My Applications")');
    const invBtn = page.locator('#top-nav button:has-text("Invoices & Receipts")');
    const vaultBtn = page.locator('#top-nav button:has-text("Deliverables Vault")');

    const buttons = [marketBtn, appsBtn, invBtn, vaultBtn];

    for (let i = 0; i < 20; i++) {
      await buttons[i % 4].click();
      await page.waitForTimeout(30);
    }

    // Land on My Applications
    await appsBtn.click();
    await page.waitForTimeout(400);

    // Verify it settled on My Applications and contains no Marketplace cards or Invoice tables
    await expect(page.locator('#view-container')).toContainText('My Applications');
    const content = await page.locator('#view-container').innerText();
    expect(content).not.toContain('Subscription Bundles');
    expect(content).not.toContain('Client Delivery Vault');
  });

  test('Client Data Isolation & Zero IDOR Contamination: Client A never sees Client B records', async ({ page }) => {
    // Inject Client B mock data into the portal payload (to simulate a shared response that must be scoped)
    const mixedPayload = {
      ...mockPortalDataClientA,
      requests: [
        ...mockPortalDataClientA.requests,
        {
          id: 'req-cl-002-SECRET',
          customerId: 'cust-b-id',
          status: 'COMPLETED',
          notes: 'Confidential Filing for Client B Corp',
          customerName: 'Client B Corp',
          customerEmail: 'ceo@client-b.corp',
          serviceName: 'Secret Corporate Tax Strategy',
          totalAmount: 99999
        }
      ]
    };

    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthClientA
    }));

    await page.route('**/api/portal/data', route => {
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(mixedPayload)
      });
    });

    await page.goto('/client');
    await page.locator('#top-nav button:has-text("My Applications")').click();

    await page.waitForTimeout(300);

    // Client A must see their own application
    await expect(page.locator('#view-container')).toContainText('ITR-1 Filing for Aarav Patel');

    // Client A MUST NEVER see Client B data
    const viewText = await page.locator('#view-container').innerText();
    expect(viewText).not.toContain('Client B Corp');
    expect(viewText).not.toContain('ceo@client-b.corp');
    expect(viewText).not.toContain('Secret Corporate Tax Strategy');
    expect(viewText).not.toContain('99,999');
  });
});
