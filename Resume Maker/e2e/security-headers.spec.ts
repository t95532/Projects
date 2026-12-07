/**
 * The production security headers (SECURITY.md §3) are sent with every kind of response: the page, a deep link
 * (single-page routing), the app's scripts and a worker file. The values come from apps/web/securityHeaders.ts,
 * the same source the hosting configuration uses. Runs once (Chromium): headers do not depend on the browser.
 */
import { CONTENT_SECURITY_POLICY, SECURITY_HEADERS } from '../apps/web/securityHeaders.ts';
import { expect, test } from './fixtures.ts';

test.skip(() => test.info().project.name !== 'desktop-chromium', 'Headers are the same for every browser');

test('every response carries the production security headers', async ({ page, request }) => {
  // Script and worker addresses come from the built page itself.
  const scripts: string[] = [];
  page.on('request', (r) => {
    if (/\.m?js$/.test(new URL(r.url()).pathname)) scripts.push(new URL(r.url()).pathname);
  });
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('Headers');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByTestId('preview-status')).toHaveText(/page/, { timeout: 30_000 }); // starts the workers
  const worker = scripts.find((s) => /Worker-|worker\./i.test(s));
  expect(worker, 'a worker file was loaded').toBeDefined();

  for (const path of ['/', '/resumes', '/no-such-page', scripts[0] ?? '/', worker ?? '/']) {
    const response = await request.get(path);
    expect(response.ok(), `${path} is served`).toBe(true);
    const headers = response.headers();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(headers[name.toLowerCase()], `${name} on ${path}`).toBe(value);
    }
  }
  // The policy that matters most, spelled out so a careless edit of the shared file is noticed in review.
  expect(CONTENT_SECURITY_POLICY).toContain("script-src 'self'");
  expect(CONTENT_SECURITY_POLICY).not.toContain('unsafe-inline');
  expect(CONTENT_SECURITY_POLICY).not.toContain('unsafe-eval');
  expect(CONTENT_SECURITY_POLICY).toContain("connect-src 'self'");
  expect(CONTENT_SECURITY_POLICY).toContain("require-trusted-types-for 'script'");
});
