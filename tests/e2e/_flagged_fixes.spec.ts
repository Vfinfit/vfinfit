import { test, expect } from '@playwright/test';
import { installSupabaseStub, mockUsersMe } from './helpers';

test('password change field exists and calls updatePassword', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
  await mockUsersMe(page, 'ADMIN');
  await page.goto('/dashboard.html');
  await page.waitForSelector('#view-container', { timeout: 10000 });

  await page.evaluate(() => {
    (window as any).__updatePasswordCalls = [];
    const orig = (window as any).FinFitAuth.updatePassword;
    (window as any).FinFitAuth.updatePassword = async (pw: string) => {
      (window as any).__updatePasswordCalls.push(pw);
      return { data: {}, user: {} };
    };
  });

  await page.evaluate(() => (window as any).FinfitApp.openUserProfileModal());
  await page.waitForTimeout(300);

  const newPwField = page.locator('#profile-new-password');
  const confirmPwField = page.locator('#profile-confirm-password');
  expect(await newPwField.count()).toBe(1);
  expect(await confirmPwField.count()).toBe(1);

  await newPwField.fill('newpass123');
  await confirmPwField.fill('newpass123');
  await page.locator('button:has-text("Update Password")').click();
  await page.waitForTimeout(300);

  const calls = await page.evaluate(() => (window as any).__updatePasswordCalls);
  expect(calls).toEqual(['newpass123']);
});

test('password mismatch is rejected without calling updatePassword', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
  await mockUsersMe(page, 'ADMIN');
  await page.goto('/dashboard.html');
  await page.waitForSelector('#view-container', { timeout: 10000 });

  await page.evaluate(() => {
    (window as any).__updatePasswordCalls = [];
    (window as any).FinFitAuth.updatePassword = async (pw: string) => {
      (window as any).__updatePasswordCalls.push(pw);
      return { data: {} };
    };
  });

  await page.evaluate(() => (window as any).FinfitApp.openUserProfileModal());
  await page.waitForTimeout(300);
  await page.locator('#profile-new-password').fill('abcdef');
  await page.locator('#profile-confirm-password').fill('ghijkl');
  await page.locator('button:has-text("Update Password")').click();
  await page.waitForTimeout(300);

  const calls = await page.evaluate(() => (window as any).__updatePasswordCalls);
  expect(calls.length).toBe(0);
});

test('kiosk leaderboard shows real derived numbers, no fabricated rank/bonus claim', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'AGENT', hasSession: true });
  await mockUsersMe(page, 'AGENT');

  await page.goto('/dashboard.html');
  await page.waitForSelector('#view-container', { timeout: 10000 });

  await page.evaluate(() => {
    const sb = (window as any).FinFitAuth.getClient();
    const origFrom = sb.from.bind(sb);
    sb.from = (table: string) => {
      if (table === 'service_request') {
        const rows = [
          { id: 'r1', status: 'APPROVED', customerName: 'A' },
          { id: 'r2', status: 'COMPLETED', customerName: 'B' },
          { id: 'r3', status: 'PENDING', customerName: 'C' },
          { id: 'r4', status: 'REJECTED', customerName: 'D' },
        ];
        const chain: any = {};
        ['select', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'or', 'is', 'order', 'limit'].forEach(m => chain[m] = () => chain);
        chain.then = (res: any) => Promise.resolve({ data: rows, error: null }).then(res);
        return chain;
      }
      return origFrom(table);
    };
  });

  await page.evaluate(() => (window as any).FinfitApp.loadTab('agent-workstation'));
  await page.waitForTimeout(500);

  const text = await page.locator('#view-container').innerText();
  expect(text).not.toContain('Kharar Region');
  expect(text).not.toContain('Bonus Commission');
  expect(text).toContain('2 / 4 (50%)');
  expect(text).toContain('2 filings cleared at this kiosk');
});

test('command palette: AGENT sees only AGENT commands, no dead-end denials', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'AGENT', hasSession: true });
  await mockUsersMe(page, 'AGENT');
  await page.goto('/dashboard.html');
  await page.waitForSelector('#view-container', { timeout: 10000 });

  await page.keyboard.press('Control+k');
  await page.waitForTimeout(300);

  const items = await page.locator('#cmd-list .cmd-item').allInnerTexts();
  expect(items.length).toBe(4);
  expect(items.join('|')).toContain('Kiosk Workstation');
  expect(items.join('|')).not.toContain('Dashboard Overview');

  await page.locator('#cmd-list .cmd-item').first().click();
  await page.waitForTimeout(300);
  const toastText = await page.locator('.toast').allInnerTexts();
  expect(toastText.join('|')).not.toContain('Not authorized');
});

test('command palette: ADMIN still sees full list across roles', async ({ page }) => {
  await installSupabaseStub(page, { dbRole: 'ADMIN', hasSession: true });
  await mockUsersMe(page, 'ADMIN');
  await page.goto('/dashboard.html');
  await page.waitForSelector('#view-container', { timeout: 10000 });

  await page.keyboard.press('Control+k');
  await page.waitForTimeout(300);
  const count = await page.locator('#cmd-list .cmd-item').count();
  expect(count).toBe(11);
});
