import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E Security & Correctness Test Suite Configuration
 *
 * Targets the deployed dashboard by default.
 *
 * Be aware of what that means: the suite measures whatever is currently
 * DEPLOYED, not the code in apps/web. Any spec asserting a local, undeployed
 * fix will fail for a reason unrelated to the fix. The login specs also submit
 * real staff credentials against the live site on every run.
 *
 * To run against the working tree instead (starts a static server over
 * apps/web automatically):
 *   BASE_URL=http://127.0.0.1:4173 npx playwright test
 *
 * apps/web is served statically in that mode, so /api/v1/* is NOT proxied.
 * Specs must route-mock any backend call they depend on — see
 * tests/e2e/helpers.ts for the pattern, which works against either target.
 */

const LOCAL_PORT = 4173;
const LOCAL_URL = `http://127.0.0.1:${LOCAL_PORT}`;
const baseURL = process.env.BASE_URL || 'https://dashboard.mrfinfit.in';
const isLocal = baseURL === LOCAL_URL;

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
