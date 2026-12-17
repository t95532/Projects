/**
 * Performance targets measured in a real browser (PRODUCT_REQUIREMENTS.md §5): N1 first load, N2 typing latency
 * and preview refresh, N3/N4 export and import inside the app. Chromium only: it uses the DevTools protocol for
 * CPU and network throttling and the Event Timing API. Numbers are printed so every run leaves evidence.
 */
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { expect, skipIntro, test, type Page } from './fixtures.ts';
import { dismissNotifications } from './helpers.ts';

test.describe.configure({ timeout: 120_000, mode: 'default' });

test.beforeEach(({ browserName }, testInfo) => {
  test.skip(
    browserName !== 'chromium' || testInfo.project.name !== 'desktop-chromium',
    'Measured once, in desktop Chromium (DevTools throttling and Event Timing)',
  );
});

/** Loads a sample resume through the real backup restore, then opens it in the editor. */
async function openSample(page: Page, doc: object, title: string) {
  const backup = {
    format: 'applymate-backup',
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    appVersion: 'test',
    resumes: [{ ...doc, title }],
    assets: [],
  };
  await page.goto('/privacy');
  await page
    .locator('#your-data input[type="file"]')
    .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  const dialog = page.getByRole('alertdialog', { name: 'Restore from this backup?' });
  await dialog.getByRole('button', { name: 'Add 1 resume' }).click();
  await expect(dialog).toHaveCount(0);
  await page.goto('/resumes');
  await page.getByRole('link', { name: title }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
}

/** A two-page resume: the senior sample with two of its five jobs. */
function twoPager() {
  const doc = structuredClone(allFixtures.longSenior);
  for (const s of doc.sections) if (s.kind === 'experience') s.items = s.items.slice(0, 2);
  return { ...doc, templateId: 'ats-standard' };
}

test('N1: first load on a throttled mid-range phone over 4G', async ({ page, browser }) => {
  // Lighthouse's mobile preset: 4x CPU slowdown, ~150 ms latency, ~1.6 Mbps down, ~750 kbps up.
  const context = await browser.newContext({ viewport: { width: 412, height: 823 }, isMobile: true });
  await skipIntro(context); // measured as a returning visitor, like before the intro; see intro.spec.ts
  const mobile = await context.newPage();
  const cdp = await context.newCDPSession(mobile);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await mobile.goto('/', { waitUntil: 'load' });
  const lcp = await mobile.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          const last = list.getEntries().at(-1);
          if (last) resolve(last.startTime);
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        setTimeout(() => resolve(-1), 10_000);
      }),
  );
  console.log(`N1: largest contentful paint ${lcp.toFixed(0)} ms (target < 2000 ms)`);
  await context.close();
  expect(lcp).toBeGreaterThan(0);
  // Regression guard, not the target: N1 (2 s) sits at the edge on the 8 GB dev laptop (TESTING_STRATEGY.md section 9).
  expect(lcp).toBeLessThan(4000);
  void page;
});

test('N2: typing latency and preview refresh on a two-page resume', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openSample(page, twoPager(), 'Two pages');
  const status = page.getByTestId('preview-status');
  await expect(status).toHaveText(/^\d+ pages?$/, { timeout: 30_000 });
  const pages = await status.textContent();

  // Each keystroke is one "interaction" (keydown → paint); its latency is the longest event in it (as INP).
  await page.evaluate(() => {
    const keys = new Map<number, number>();
    Reflect.set(globalThis, 'applymatePerfKeys', keys);
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        const id: unknown = Reflect.get(e, 'interactionId');
        if (typeof id !== 'number' || id === 0) continue;
        keys.set(id, Math.max(keys.get(id) ?? 0, e.duration));
      }
    }).observe({ type: 'event', buffered: false, durationThreshold: 16 } as PerformanceObserverInit);
  });
  const summary = page.getByRole('region', { name: 'Professional Summary' }).getByRole('textbox', { name: 'Summary' });
  await summary.click();
  await page.keyboard.press('End');
  const text = ' Known for reliable delivery.';
  await page.keyboard.type(text, { delay: 60 });
  const typedAt = Date.now();
  await expect(status).toHaveText('Updating…', { timeout: 5_000 });
  const startedAt = Date.now();
  await expect(status).toHaveText(/^\d+ pages?$/, { timeout: 30_000 });
  const doneAt = Date.now();
  const keys = await page.evaluate(() => {
    const m: unknown = Reflect.get(globalThis, 'applymatePerfKeys');
    return m instanceof Map ? [...m.values()].filter((v): v is number => typeof v === 'number') : [];
  });
  // Keystrokes faster than 16 ms are not reported by the browser: count them as 16 ms.
  const all = [...keys, ...Array<number>(Math.max(0, text.length - keys.length)).fill(16)].toSorted((a, b) => a - b);
  const pct = (p: number) => all[Math.min(all.length - 1, Math.floor((p / 100) * all.length))] ?? 0;
  console.log(
    `N2: ${pages}; ${text.length} keystrokes: median ${pct(50).toFixed(0)} ms, 95th percentile ${pct(95).toFixed(0)} ms, ` +
      `worst ${pct(100).toFixed(0)} ms (target < 50 ms). Preview: built-in wait ${startedAt - typedAt} ms, ` +
      `redraw ${doneAt - startedAt} ms, total ${doneAt - typedAt} ms after typing stopped (target < 1500 ms)`,
  );
  // Regression guards, not the targets (typing < 50 ms, preview < 1.5 s): see TESTING_STRATEGY.md section 9.
  expect(pct(50)).toBeLessThan(250);
  expect(doneAt - typedAt).toBeLessThan(4000);
});

test('N3/N4 in the app: PDF and Word download, and importing the PDF', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openSample(page, { ...structuredClone(allFixtures.longSenior), templateId: 'ats-standard' }, 'Three pages');
  const preview = page.getByRole('complementary', { name: 'Preview and download' });
  await expect(page.getByTestId('preview-status')).toHaveText(/^\d+ pages$/, { timeout: 30_000 });

  let t = Date.now();
  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    preview.getByRole('button', { name: 'Download PDF' }).click(),
  ]);
  const pdfMs = Date.now() - t;
  t = Date.now();
  await Promise.all([page.waitForEvent('download'), preview.getByRole('button', { name: 'Download Word' }).click()]);
  const docxMs = Date.now() - t;

  const { readFile } = await import('node:fs/promises');
  const buffer = await readFile(await pdf.path());
  await page.goto('/resumes');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import a resume…' }).click();
  t = Date.now();
  await (await chooser).setFiles({ name: 'Three pages.pdf', mimeType: 'application/pdf', buffer });
  await expect(page.getByRole('dialog', { name: 'Review the import' })).toBeVisible({ timeout: 30_000 });
  const importMs = Date.now() - t;
  console.log(`N3/N4 in app: PDF download ${pdfMs} ms, Word download ${docxMs} ms, import of the PDF ${importMs} ms`);
  // The targets themselves: met with a wide margin even on battery power.
  expect(pdfMs).toBeLessThan(2000);
  expect(docxMs).toBeLessThan(1000);
  expect(importMs).toBeLessThan(3000);
});
