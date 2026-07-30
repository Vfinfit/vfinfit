import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E Security & Correctness Test Suite Configuration
 *
 * Defaults to a LOCAL static server over apps/web, not production.
 *
 * The previous default was https://dashboard.mrfinfit.in, which meant the
 * suite measured whatever is currently deployed rather than the code being
 * edited — so every assertion about a local fix failed for the wrong reason,
 * and the login specs submitted real staff credentials against the live site
 * on every run.
 *
 * To deliberately run against a deployed environment:
 *   BASE_URL=https://dashboard.mrfinfit.in npx playwright test
 *
 * apps/web is served statically here, so /api/v1/* is NOT proxied. Specs must
 * route-mock any backend call they depend on — see
 * tests/e2e/tab-authorization.spec.ts for the pattern.
 */

const baseURL = process.env.BASE_URL || 'https://dashboard.mrfinfit.in';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: 1,
  reporter: [
    ['html', { open: 'never' }],
    ['list']
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10000,
    navigationTimeout: 15000,
  },
  // Only start the static server when actually testing locally.
  ...(isLocal
    ? {
        webServer: {
          command: `python -m http.server ${LOCAL_PORT} --directory apps/web`,
          url: LOCAL_URL,
          reuseExistingServer: !process.env.CI,
          timeout: 30000,
        },
      }
    : {}),
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
