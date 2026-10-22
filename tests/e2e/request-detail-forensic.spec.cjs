const { test, expect } = require('@playwright/test');

const AFFECTED_UUID = 'e14612a1-c924-45f6-863b-1a8cd7c3a7d2';
const SHORT_DISPLAY_REF = '#REQ-e14612a1';

const mockCustomerIdentity = `window.FinFitAuth = {
  getVerifiedIdentity: async () => ({
    success: true,
    role: 'CUSTOMER',
    user: { id: '63d749b7-41f6-466e-9a7f-30b71d06df36', name: 'client1', email: '24bcs10978@gmail.com', role: 'CUSTOMER' },
    me: { user: { id: '63d749b7-41f6-466e-9a7f-30b71d06df36', role: 'CUSTOMER' } },
    targetWorkspace: '/client'
  }),
  getClient: () => null,
  getAccessToken: async () => 'test-customer-bearer-token',
  onAuthStateChange: () => {},
  signOut: async () => ({ success: true })
};`;

const mockAdminIdentity = `window.FinFitAuth = {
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

const affectedRequestDetail = {
  id: AFFECTED_UUID,
  serviceId: '6b35d731-0f02-4799-97e8-944a560a0a79',
  customerId: '63d749b7-41f6-466e-9a7f-30b71d06df36',
  status: 'REJECTED',
  status_reason: 'Status updated by administrator',
  notes: 'please get it done.',
  createdAt: '2026-10-22T15:02:55.721Z',
  updatedAt: '2026-10-22T15:05:00.000Z',
  totalAmount: 999,
  amount: 999,
  serviceName: 'TDS Refund Assistance',
  customerName: 'client1',
  customerEmail: '24bcs10978@gmail.com',
  customerPhone: '1234567890',
  stageNumber: 1,
  totalStages: 4,
  stageName: 'Action Required / Intake Review',
  progressPercent: 25,
  service: {
    id: '6b35d731-0f02-4799-97e8-944a560a0a79',
    name: 'TDS Refund Assistance',
    category: 'INDIVIDUAL'
  },
  customer: {
    id: '63d749b7-41f6-466e-9a7f-30b71d06df36',
    name: 'client1',
    email: '24bcs10978@gmail.com',
    phone: '1234567890'
  },
  documents: [],
  deliverables: [],
  invoices: [],
  history: [
    {
      id: 'hist-001',
      request_id: AFFECTED_UUID,
      from_status: null,
      to_status: 'SUBMITTED',
      notes: 'Initial application submission',
      created_at: '2026-10-22T15:02:55.721Z'
    },
    {
      id: 'hist-002',
      request_id: AFFECTED_UUID,
      from_status: 'SUBMITTED',
      to_status: 'REJECTED',
      notes: 'Status updated by administrator',
      created_at: '2026-10-22T15:05:00.000Z'
    }
  ]
};

const portalData = {
  requests: [
    {
      id: AFFECTED_UUID,
      serviceId: '6b35d731-0f02-4799-97e8-944a560a0a79',
      customerId: '63d749b7-41f6-466e-9a7f-30b71d06df36',
      status: 'REJECTED',
      status_reason: 'Status updated by administrator',
      notes: 'please get it done.',
      createdAt: '2026-10-22T15:02:55.721Z',
      totalAmount: 999,
      amount: 999,
      serviceName: 'TDS Refund Assistance',
      customerName: 'client1',
      customerEmail: '24bcs10978@gmail.com',
      service: { id: '6b35d731-0f02-4799-97e8-944a560a0a79', name: 'TDS Refund Assistance' },
      customer: { id: '63d749b7-41f6-466e-9a7f-30b71d06df36', name: 'client1', email: '24bcs10978@gmail.com' },
      stageNumber: 1,
      totalStages: 4,
      stageName: 'Action Required',
      progressPercent: 25
    }
  ],
  services: [
    { id: '6b35d731-0f02-4799-97e8-944a560a0a79', name: 'TDS Refund Assistance', price: 999 }
  ],
  customers: [
    { id: '63d749b7-41f6-466e-9a7f-30b71d06df36', name: 'client1', email: '24bcs10978@gmail.com' }
  ],
  invoices: [],
  receipts: [],
  deliverables: [],
  payments: []
};

test.describe('P0 Request Detail Forensic E2E Suite', () => {

  test('Client Portal: #REQ-e14612a1 renders in My Applications and opens detail modal successfully', async ({ page }) => {
    // Intercept Auth
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockCustomerIdentity
    }));

    // Intercept portal data
    await page.route('**/api/portal/data', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(portalData)
    }));

    // Intercept request detail endpoint
    let clientDetailRequested = false;
    await page.route(`**/api/portal/requests/${AFFECTED_UUID}`, route => {
      clientDetailRequested = true;
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ success: true, request: affectedRequestDetail, data: affectedRequestDetail })
      });
    });

    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

    await page.goto('/client');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'CUSTOMER');

    // Navigate to My Applications tab
    const myAppsTab = page.locator('#top-nav button:has-text("My Applications")');
    await expect(myAppsTab).toBeVisible();
    await myAppsTab.click();

    // Verify card content matches production observations:
    // Reference #REQ-e14612a1, Service: TDS Refund Assistance, Amount: ₹999, Status: Action Required, Stage: 1/4, Progress: 25%
    await expect(page.locator('#view-container')).toContainText('TDS Refund Assistance');
    await expect(page.locator('#view-container')).toContainText('REQ-e14612a1');
    await expect(page.locator('#view-container')).toContainText('₹999');
    await expect(page.locator('#view-container')).toContainText('Action Required');
    await expect(page.locator('#view-container')).toContainText('25%');

    // Click "View Details & History"
    const viewDetailsLink = page.locator('text="View Details & History"').first();
    await expect(viewDetailsLink).toBeVisible();
    await viewDetailsLink.click();

    // Verify detail modal opens and loaded data
    const modal = page.locator('#modal-content');
    await expect(modal).toBeVisible();
    expect(clientDetailRequested).toBe(true);

    // Verify modal content includes Action Required banner and status reason
    await expect(modal).toContainText('Action Required');
    await expect(modal).toContainText('Status updated by administrator');
    await expect(modal).toContainText('TDS Refund Assistance');
    await expect(modal).toContainText('Application Timeline & History');

    // Close modal
    const closeBtn = modal.locator('button:has-text("Close")');
    await closeBtn.click();
  });

  test('Admin Portal: Request e14612a1 loads detail view without error banner', async ({ page }) => {
    // Intercept Auth
    await page.route('**/js/supabase-auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: mockAdminIdentity
    }));

    // Intercept portal data
    await page.route('**/api/portal/data', route => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(portalData)
    }));

    // Intercept request detail endpoint
    let adminDetailRequested = false;
    await page.route(`**/api/portal/requests/${AFFECTED_UUID}`, route => {
      adminDetailRequested = true;
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ success: true, request: affectedRequestDetail, data: affectedRequestDetail })
      });
    });

    await page.goto('/admin');
    await expect(page.locator('body')).toHaveAttribute('data-role', 'ADMIN');

    // Open Service Requests tab
    const requestsNav = page.locator('#top-nav button:has-text("Service Requests")');
    await expect(requestsNav).toBeVisible();
    await requestsNav.click();

    // Verify request row appears in table
    const table = page.locator('#view-container');
    await expect(table).toContainText('TDS Refund Assistance');

    // Click on "View" link for the request
    const viewLink = table.locator('tr:has-text("TDS Refund Assistance") a.op-act-link:has-text("View")').first();
    await expect(viewLink).toBeVisible();
    await viewLink.click();

    // The detail screen must NOT show "Could not load details for request"
    await expect(page.locator('#view-container')).not.toContainText(`Could not load details for request #${AFFECTED_UUID}`);
    expect(adminDetailRequested).toBe(true);

    // Verify admin request detail view renders header and subtabs
    await expect(page.locator('#view-container')).toContainText('TDS Refund Assistance');
    await expect(page.locator('#view-container')).toContainText('client1');
    await expect(page.locator('#view-container')).toContainText('Application Audit Trail & History');
    await expect(page.locator('#view-container')).toContainText('Status updated by administrator');
  });

});
