/**
 * Offline use (N11, Phase 9 milestone 5): after one visit, the app opens and works with no network. The service
 * worker is blocked in every other test (playwright.config.ts) and allowed here.
 */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from './fixtures.ts';
import { dismissNotifications } from './helpers.ts';

test.use({ serviceWorkers: 'allow', viewport: { width: 1366, height: 900 } });
test.describe.configure({ timeout: 120_000 });

/** Every address in the browser's offline store, sorted. */
const storedAddresses = async (page: Page) =>
  page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) urls.push(request.url);
    }
    return urls.toSorted();
  });

test('after one visit the app opens and works with no network, and stores only its own files', async ({
  page,
  context,
  baseURL,
}) => {
  const base = new URL('.', baseURL ?? 'http://localhost/');
  const { origin } = base;
  await page.goto(base.href);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect.poll(async () => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  const stored = await storedAddresses(page);
  expect(stored.length).toBeGreaterThan(20);
  expect(stored.filter((url) => new URL(url).origin !== origin)).toEqual([]);
  expect(stored.filter((url) => url.endsWith('.map') || url.endsWith('/sw.js'))).toEqual([]);
  // The app page is stored under the app address, never as /index.html (hosts redirect that, see offlineRules.ts).
  expect(stored).toContain(base.href);
  expect(stored.filter((url) => url.endsWith('/index.html'))).toEqual([]);
  for (const needed of ['.ttf', 'renderWorker-', 'pdfjsWorker-', 'importWorker-']) {
    expect(
      stored.some((url) => url.includes(needed)),
      needed,
    ).toBe(true);
  }

  await context.setOffline(true);

  // An app address opened directly, then a whole journey that needs the workers and fonts.
  await page.goto(new URL('resumes', base).href);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('My resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('Offline check');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
  await page.getByRole('textbox', { name: /Full name/ }).fill('Meera Offline');
  await expect(page.getByTestId('preview-status')).toHaveText('1 page', { timeout: 30_000 });
  const preview = page.getByRole('complementary', { name: 'Preview and download' });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    preview.getByRole('button', { name: 'Download PDF' }).click(),
  ]);
  const pdf = await readFile(await download.path());
  expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  const [word] = await Promise.all([
    page.waitForEvent('download'),
    preview.getByRole('button', { name: 'Download Word' }).click(),
  ]);
  // A .docx file is a zip archive.
  expect((await readFile(await word.path())).subarray(0, 2).toString('latin1')).toBe('PK');

  // A reload and another section still work offline.
  await page.reload();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Meera Offline');
  await page.goto(new URL('help', base).href);
  await expect(page.getByRole('heading', { level: 2, name: 'Fix a problem' })).toBeVisible();
  await page.goto(new URL('jobs', base).href);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Find your next opportunity');

  // Follow actual links: a client-side transition can work even if the URL
  // escapes the service worker's scope and the next offline reload fails.
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page).toHaveURL(base.href);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Create resume', exact: true })).toBeVisible();
  await nav.getByRole('link', { name: 'Templates', exact: true }).click();
  await expect(page).toHaveURL(base.href + '#gallery');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Choose a template', exact: true })).toBeInViewport();

  // Nothing typed was stored: the offline store holds exactly the files it held before.
  expect(await storedAddresses(page)).toEqual(stored);
  await context.setOffline(false);
});
