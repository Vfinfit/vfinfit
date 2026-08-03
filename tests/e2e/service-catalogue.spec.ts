import { test, expect } from '@playwright/test';

/**
 * The brochure catalogue is stored once, in the `service` table, and read by the
 * landing page, the client marketplace and the admin catalogue. These specs pin
 * that: the public page must render every active service grouped the way the
 * printed brochure groups them, must not leak INTERNAL rows, and must never
 * print a price that has no service_pricing row behind it.
 */
test.describe('Service catalogue', () => {

  test('the landing page renders the full catalogue in three brochure groups', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto('/?login=0');
    await page.waitForSelector('[data-service-group="VALUE_ADDED"] [data-service-card]', { timeout: 15000 });

    const groups = await page.locator('[data-service-group-label]').allInnerTexts();
    expect(groups).toEqual([
      'For Individuals (Personal Taxpayers)',
      'For MSME & Business Owners',
      'Value Added / Special Services',
    ]);

    const text = await page.locator('#services-catalogue').innerText();
    for (const s of [
      'Income Tax Return (ITR Filing)', 'Capital Gain Calculation',
      'Payroll Management', 'Import Export Code (IEC)',
      'Project Report (DPR)', 'Document Drafting',
    ]) {
      expect(text, `catalogue is missing "${s}"`).toContain(s);
    }

    // Staff-only placeholder rows must never surface to a visitor.
    expect(text).not.toContain('General Document Upload');
    expect(text).not.toContain('retired');

    expect(await page.locator('[data-service-card]').count()).toBeGreaterThanOrEqual(30);
    expect(errors, 'landing page threw').toEqual([]);
  });

  test('no service is advertised with an invented price', async ({ page }) => {
    await page.goto('/?login=0');
    await page.waitForSelector('[data-service-group="VALUE_ADDED"] [data-service-card]', { timeout: 15000 });
    const text = await page.locator('#services-catalogue').innerText();

    // service_pricing is empty, so every card must say so rather than showing
    // one of the figures this page used to hardcode.
    for (const invented of ['₹1,499', '₹2,999', '₹7,999', '₹3,499', '₹1,999']) {
      expect(text, `still advertising the hardcoded ${invented}`).not.toContain(invented);
    }
    // Nothing is priced yet, so every card must say so.
    expect(await page.locator('[data-service-priced="true"]').count()).toBe(0);
    expect(text).toContain('On request');
  });
});
