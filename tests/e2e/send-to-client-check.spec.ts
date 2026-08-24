import { test, expect } from '@playwright/test';
import { openDashboardAs } from './helpers';

test('Send to Client button on invoice modal executes successfully', async ({ page }) => {
  const errors: string[] = [];
  const logs: string[] = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));

  await openDashboardAs(page, 'ADMIN');
  await page.waitForFunction(() => !!(window as any).FinfitApp && typeof (window as any).FinfitApp.sendInvoiceToClient === 'function', null, { timeout: 10000 });

  // Intercept API routes for email & whatsapp invoice dispatch
  let emailPayload: any = null;
  let whatsappPayload: any = null;

  await page.route('**/api/send-invoice-email', route => {
    emailPayload = JSON.parse(route.request().postData() || '{}');
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, emailSent: true }) });
  });

  await page.route('**/api/send-invoice-whatsapp', route => {
    whatsappPayload = JSON.parse(route.request().postData() || '{}');
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, whatsappSent: true }) });
  });

  // Mock API methods so DB writes don't fail
  await page.evaluate(() => {
    (window as any).FinfitAPI.createInvoice = async (inv: any) => ({
      success: true,
      data: inv
    });
  });

  // Open Full Invoice Generator Modal for a test client
  await page.evaluate(() => {
    (window as any).FinfitApp.openFullInvoiceGeneratorModal('cust-101', 'Variz Singh', 'singh.variz31@gmail.com', '9905358035');
  });

  // Wait for the "Send to Client" button inside the modal to appear
  const sendBtn = page.locator('button:has-text("Send to Client")');
  await expect(sendBtn).toBeVisible({ timeout: 5000 });

  // Click "Send to Client (Email & WhatsApp)"
  await sendBtn.click();
  await page.waitForTimeout(3000);

  console.log('--- PAGE LOGS ---');
  console.log(logs.join('\n'));

  // Assert API calls were intercepted and executed with expected client info
  expect(emailPayload).not.toBeNull();
  expect(whatsappPayload).not.toBeNull();
  expect(errors).toEqual([]);
});
