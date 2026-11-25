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
  // Since Phase 4 every editor visit at desktop width also renders the live PDF preview (pdfmake + pdf.js);
  // on the loaded 8 GB dev machine, long journeys can exceed 30 s. 60 s per test (WebKit 90 s, below).
  // Not a retry: every assertion still runs. See TESTING_STRATEGY.md §5.
  timeout: 60_000,
  // Each web-first assertion may wait up to 10 s (default 5 s): page reloads and the editor's first load can
  // take longer on the loaded machine. A wrong value still fails, just after 10 s.
  expect: { timeout: 10_000 },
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
    // Playwright's WebKit on Windows runs long journeys up to ~7x slower than Chromium on this hardware:
    // a 90 s budget per test (not a retry; every assertion still runs). See TESTING_STRATEGY.md §5.
    { name: 'desktop-webkit', timeout: 90_000, use: { ...devices['Desktop Safari'] } },
    { name: 'tablet-webkit', timeout: 90_000, use: { ...devices['iPad (gen 7)'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-webkit', timeout: 90_000, use: { ...devices['iPhone 14'] } },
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
