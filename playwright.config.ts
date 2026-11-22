import { defineConfig, devices } from '@playwright/test';

const CI = Boolean(process.env['CI']);
const PORT = 4173;

/**
 * Browser tests run against a real production-style build (`vite build --mode e2e`, which only adds the
 * /design-system showcase) served by `vite preview`.
 *
 * Engines: Chromium, Firefox, WebKit (Safari's engine). Emulated mobile/tablet viewports are not a
 * substitute for testing on physical devices — see docs/TESTING_STRATEGY.md.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: 0, // flaky tests must be fixed, not retried into passing
  // Each worker runs a full browser; 2 keeps memory use safe on 8 GB machines and CI runners.
  workers: 2,
  // A hung browser must fail the run visibly rather than block it forever (seen once with WebKit on Windows).
  globalTimeout: 45 * 60_000,
  reporter: CI ? [['github'], ['html', { open: 'never' }], ['list']] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'tablet-webkit', use: { ...devices['iPad (gen 7)'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-webkit', use: { ...devices['iPhone 14'] } },
  ],
  webServer: {
    command:
      'pnpm --filter @applymate/web exec vite build --mode e2e --outDir dist-e2e && ' +
      `pnpm --filter @applymate/web exec vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 180_000,
  },
});
