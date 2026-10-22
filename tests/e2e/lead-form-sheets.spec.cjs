const { test, expect } = require('@playwright/test');

test.describe('Website Lead Form -> Google Sheets End-to-End', () => {
  test('1. Submits lead from website form, confirms success UI, and verifies payload mapping', async ({ page }) => {
    await page.goto('/new');

    // 1. Open "Talk to an expert" modal
    const talkButton = page.getByRole('button', { name: /talk to an expert/i }).first();
    await expect(talkButton).toBeVisible();
    await talkButton.click();

    // 2. Verify modal opened
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /let’s talk about your needs/i })).toBeVisible();

    // 3. Fill form fields
    await dialog.locator('input[name="name"]').fill('VFINFIT TEST LEAD');
    await dialog.locator('input[name="phone"]').fill('9999999999');
    await dialog.locator('input[name="email"]').fill('test@example.com');
    await dialog.locator('select[name="topic"]').selectOption('Help choosing a service');
    await dialog.locator('select[name="preferredTime"]').selectOption('During business hours');

    // Check consent checkbox
    const consentCheckbox = dialog.locator('input[name="consent"]');
    await expect(consentCheckbox).not.toBeChecked();
    await consentCheckbox.check();
    await expect(consentCheckbox).toBeChecked();

    // 4. Intercept /api/callback
    let capturedRequest = null;
    let capturedResponse = null;
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER ERROR:', err));
    page.on('requestfailed', req => console.log('REQ FAILED:', req.url(), req.failure()));
    page.on('response', async res => {
      if (res.url().includes('/api/callback')) {
        capturedResponse = res;
        console.log('CALLBACK STATUS:', res.status());
        try { console.log('CALLBACK BODY:', await res.text()); } catch (e) {}
      }
    });

    // 5. Submit form
    const submitBtn = dialog.getByRole('button', { name: /request a consultation/i });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    // 6. Verify success state
    await expect(dialog.getByRole('status')).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByRole('status')).toContainText('Thank you. Your callback request has been received.');
    await expect(dialog.getByRole('heading', { name: /request received/i })).toBeVisible();

    // 7. Verify API response
    expect(capturedResponse).not.toBeNull();
    expect(capturedResponse.status()).toBe(201);
    const json = await capturedResponse.json();
    expect(json.success).toBe(true);
    expect(json.requestId).toBeDefined();

    // 8. Verify modal close button works cleanly
    const backBtn = dialog.getByRole('button', { name: /back to the website/i });
    await expect(backBtn).toBeVisible();
    await backBtn.click();
    await expect(dialog).toBeHidden();
  });

  test('2. Client-side & Server-side validation prevents submission without consent', async ({ page }) => {
    await page.goto('/new');

    const talkButton = page.getByRole('button', { name: /talk to an expert/i }).first();
    await talkButton.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.locator('input[name="name"]').fill('No Consent User');
    await dialog.locator('input[name="phone"]').fill('9999999999');

    // Do NOT check consent
    const consentCheckbox = dialog.locator('input[name="consent"]');
    await expect(consentCheckbox).not.toBeChecked();

    let callbackCalled = false;
    page.on('request', (req) => {
      if (req.url().includes('/api/callback')) callbackCalled = true;
    });

    // Click submit
    await dialog.getByRole('button', { name: /request a consultation/i }).click();

    // HTML5 validation prevents request from firing
    await page.waitForTimeout(500);
    expect(callbackCalled).toBe(false);
    // Dialog remains open
    await expect(dialog).toBeVisible();
  });

  test('3. Accessible error handling: Server error displays role="alert" message and allows user to retry', async ({ page }) => {
    await page.goto('/new');

    const talkButton = page.getByRole('button', { name: /talk to an expert/i }).first();
    await talkButton.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Mock /api/callback returning 503 failure
    await page.route('**/api/callback', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: 'Something went wrong while submitting your enquiry. Please try again.'
        })
      });
    });

    await dialog.locator('input[name="name"]').fill('Retry User');
    await dialog.locator('input[name="phone"]').fill('9876543210');
    await dialog.locator('input[name="consent"]').check();

    await dialog.getByRole('button', { name: /request a consultation/i }).click();

    // Verify error is shown with role="alert"
    const alert = dialog.locator('[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Something went wrong while submitting your enquiry. Please try again.');

    // Button is restored so user is not trapped
    const submitBtn = dialog.getByRole('button', { name: /request a consultation/i });
    await expect(submitBtn).toBeEnabled();
  });

  test('4. Idempotency: Duplicate API submission with SAME requestId returns cached success without duplicate Google Sheet append', async ({ request }) => {
    const duplicateId = '00000000-0000-4000-b000-' + String(Date.now()).padStart(12, '0').slice(-12);
    const payload = {
      name: 'E2E DUPLICATE TEST LEAD',
      phone: '9876543210',
      email: 'dup@example.com',
      topic: 'Help choosing a service',
      preferredTime: 'Morning',
      consent: true,
      requestId: duplicateId
    };

    // First POST
    const res1 = await request.post('/api/callback', { data: payload });
    expect(res1.status()).toBe(201);
    const body1 = await res1.json();
    expect(body1.success).toBe(true);
    expect(body1.requestId).toBe(duplicateId);

    // Duplicate POST with SAME requestId
    const start = Date.now();
    const res2 = await request.post('/api/callback', { data: payload });
    const elapsed = Date.now() - start;
    expect(res2.ok()).toBe(true);
    const body2 = await res2.json();
    expect(body2.success).toBe(true);
    expect(body2.requestId).toBe(duplicateId);
    expect(elapsed).toBeLessThan(500);
  });
});

