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

test.describe('Admin Approval → Customer Synchronization E2E', () => {

  test('P0: Approving service request synchronizes customer with correct metrics and no duplicates', async ({ page }) => {
    // Inject mock auth as Admin
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAuthAdmin
    }));

    // Authoritative state maintained on server mock
    let approvalCount = 0;
    const initialCustomer = {
      id: 'f485fcff-c119-4dd6-992a-38d23fd2975a',
      userId: '518c3791-ca12-4e7e-880a-06d4338c5153',
      name: 'Variz Singh',
      email: 'singh.variz19@gmail.com',
      phone: '9905358035',
      referralSource: 'SELF',
      requestCount: 4,
      totalBilled: 3999,
      totalSpent: 3999
    };

    let serverCustomers = [{ ...initialCustomer }];
    let serverRequests = [
      {
        id: '0ce1a17f-f38d-4618-8a03-01b9bdea4d57',
        serviceId: 'srv-tax-01',
        serviceName: 'Income Tax Return (ITR Filing)',
        customerId: 'f485fcff-c119-4dd6-992a-38d23fd2975a',
        customerName: 'Variz Singh',
        customerEmail: 'singh.variz19@gmail.com',
        customerPhone: '9905358035',
        status: 'SUBMITTED',
        totalAmount: 1499,
        amount: 1499,
        createdAt: '2026-10-20T10:00:00Z'
      }
    ];

    await page.route('**/api/portal/data', route => {
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          user: { id: 'admin-1', role: 'ADMIN', name: 'VFinFit Admin' },
          requests: serverRequests,
          customers: serverCustomers,
          invoices: [
            {
              id: 'inv-001',
              number: 'VF-2026-0000001',
              request_id: '0ce1a17f-f38d-4618-8a03-01b9bdea4d57',
              customer_id: 'f485fcff-c119-4dd6-992a-38d23fd2975a',
              total_minor: approvalCount > 0 ? 549800 : 399900
            }
          ],
          receipts: [],
          deliverables: [],
          notifications: [],
          services: [{ id: 'srv-tax-01', name: 'Income Tax Return (ITR Filing)', price: 1499 }]
        })
      });
    });

    await page.route('**/api/portal/requests/*/approve', route => {
      approvalCount++;
      // Server transitions request to PAYMENT_PENDING
      serverRequests[0].status = 'PAYMENT_PENDING';
      // Server updates customer totalBilled
      serverCustomers[0].totalBilled = 5498;
      serverCustomers[0].totalSpent = 5498;
      // ZERO duplicate customer created
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          portalApproval: true,
          request: {
            ...serverRequests[0],
            status: 'PAYMENT_PENDING',
            approved_at: new Date().toISOString()
          },
          invoice: {
            id: 'inv-0ce1a17f',
            number: 'VF-2026-0000010',
            total_minor: 149900
          }
        })
      });
    });

    // Navigate to Admin Portal
    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    // Switch to Service Requests tab via UI
    const requestsNav = page.locator('#top-nav button:has-text("Service Requests")');
    await expect(requestsNav).toBeVisible();
    await requestsNav.click();
    await expect(page.locator('#view-container')).toContainText('All Service Requests');

    // Approve the request via FinfitAPI
    const approvalResult = await page.evaluate(async () => {
      return await window.FinfitAPI.updateRequestStatus('0ce1a17f-f38d-4618-8a03-01b9bdea4d57', 'APPROVED');
    });

    expect(approvalResult.success).toBe(true);
    expect(approvalResult.portalApproval).toBe(true);

    // Switch to Customers tab via UI
    const customersNav = page.locator('#top-nav button:has-text("Customers")');
    await expect(customersNav).toBeVisible();
    await customersNav.click();

    // Verify Customers view loads authoritative Client Register
    await expect(page.locator('#view-container')).toContainText('Client Register');
    await expect(page.locator('.op-table-wrap table')).toBeVisible();

    // Verify customer row details
    const customerRowText = await page.textContent('.op-table-wrap tbody');
    expect(customerRowText).toContain('Variz Singh');
    expect(customerRowText).toContain('singh.variz19@gmail.com');
    expect(customerRowText).toContain('9905358035');
    expect(customerRowText).toContain('4'); // Request count
    expect(customerRowText).toContain('5,498'); // Updated total billed

    // Verify Action buttons are present
    const actionsText = await page.textContent('.op-table-wrap tbody tr:first-child');
    expect(actionsText).toContain('Finance');
    expect(actionsText).toContain('Delivery Vault');
    expect(actionsText).toContain('Raw Files');
    expect(actionsText).toContain('Delete');

    // Verify NO duplicate customer rows exist
    const rowCount = await page.locator('.op-table-wrap tbody tr').count();
    expect(rowCount).toBe(1);

    // Rapidly switch tabs 20 times between Service Requests, Customers, and Invoices
    const reqBtn = page.locator('#top-nav button:has-text("Service Requests")');
    const custBtn = page.locator('#top-nav button:has-text("Customers")');
    const invBtn = page.locator('#top-nav button:has-text("Invoices")');

    for (let i = 0; i < 20; i++) {
      await reqBtn.click();
      await custBtn.click();
      await invBtn.click();
      await custBtn.click();
    }

    // Give render queue time to settle
    await page.waitForTimeout(300);

    // Final state must remain authoritative Customers tab with Client Register
    const finalTab = await page.evaluate(() => window.FinfitApp.activeTab);
    expect(finalTab).toBe('admin-customers');
    await expect(page.locator('#view-container')).toContainText('Client Register');
    const finalRowText = await page.textContent('.op-table-wrap tbody');
    expect(finalRowText).toContain('Variz Singh');
    expect(finalRowText).toContain('5,498');
  });

});
