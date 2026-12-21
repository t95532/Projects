/**
 * The oldest supported browsers (N9, Phase 9 M4): Chrome/Edge 111, Safari 16.4, Firefox 128. Those are the versions
 * Tailwind v4's CSS needs, and the build targets the same floor (apps/web/vite.config.ts).
 *
 * Old browsers cannot be installed here, so this test takes a current Chromium and removes every JavaScript and DOM
 * built-in that is newer than the floor, in the page and in every worker, then runs a whole journey: create, edit,
 * job match, ATS read-back, preview, PDF and Word download, and import. Code that uses a newer built-in without
 * checking for it fails here. CSS is not covered: Tailwind sets that floor itself, and the real-phone check in
 * docs/MANUAL_RELEASE_CHECKLIST.md covers how the page looks on an old phone.
 */
import { expect, test } from './fixtures.ts';
import { dismissNotifications } from './helpers.ts';

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 1366, height: 900 } });

/**
 * Runs in the page and at the top of every worker. Each entry is missing in at least one floor browser (the first
 * version that has it is noted). Some built-ins cannot be deleted; those are skipped quietly.
 */
function removeNewerBuiltIns() {
  // The helpers stay inside: this function is sent to the page and workers as text, so it must be self-contained.
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- serialised with toString(), see above
  const remove = (owner: unknown, names: readonly (string | symbol)[]) => {
    if (owner === null || (typeof owner !== 'object' && typeof owner !== 'function')) return;
    for (const name of names) {
      try {
        Reflect.deleteProperty(owner, name);
      } catch {
        // Not configurable: leave it.
      }
    }
  };
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- serialised with toString(), see above
  const builtIn = (name: string): unknown => Reflect.get(globalThis, name);
  const proto = (name: string): unknown => {
    const made = builtIn(name);
    return typeof made === 'function' ? Reflect.get(made, 'prototype') : undefined;
  };

  remove(Promise, ['withResolvers', 'try']); // Chrome 119, Safari 17.4 / Chrome 128
  remove(Object, ['groupBy']); // Chrome 117, Safari 17.4
  remove(Map, ['groupBy']);
  remove(Array, ['fromAsync']); // Chrome 121
  remove(proto('ArrayBuffer'), ['transfer', 'transferToFixedLength', 'resize']); // Chrome 114, Safari 17.4
  remove(proto('Set'), [
    'union',
    'intersection',
    'difference',
    'symmetricDifference',
    'isSubsetOf',
    'isSupersetOf',
    'isDisjointFrom',
  ]); // Chrome 122, Safari 17, Firefox 127 (on by default later)
  remove(Uint8Array, ['fromBase64', 'fromHex']); // Chrome 140, Safari 18.2
  remove(Uint8Array.prototype, ['toBase64', 'toHex', 'setFromBase64', 'setFromHex']);
  remove(URL, ['canParse', 'parse']); // Chrome 120, Safari 17 / Chrome 126
  remove(RegExp, ['escape']); // Chrome 136
  remove(Math, ['sumPrecise', 'f16round']); // Firefox 137 / Chrome 135
  remove(Error, ['isError']); // Chrome 134
  remove(proto('Blob'), ['bytes']); // Chrome 132
  remove(proto('Response'), ['bytes']);
  remove(proto('ReadableStream'), ['values', Symbol.asyncIterator]); // Chrome 124, Safari 26
  remove(builtIn('ReadableStream'), ['from']);
  remove(builtIn('AbortSignal'), ['any']); // Chrome 116, Safari 17.4
  remove(builtIn('Intl'), ['DurationFormat']); // Chrome 129, Safari 16.4 but Firefox 136
  // Iterator helpers (Chrome 122, Safari 18.4): remove the methods from the shared prototype, then the global.
  const iteratorProto: unknown = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
  remove(iteratorProto, [
    'map',
    'filter',
    'take',
    'drop',
    'flatMap',
    'reduce',
    'toArray',
    'forEach',
    'some',
    'every',
    'find',
  ]);
  remove(globalThis, [
    'Iterator',
    'Float16Array', // Chrome 135
    'scheduler', // Chrome only
    'requestIdleCallback', // not in Safari
    'cancelIdleCallback',
    'showSaveFilePicker', // Chrome only
    'showOpenFilePicker',
  ]);
  remove(proto('Element'), ['checkVisibility']); // Safari 17.4
  remove(proto('HTMLElement'), ['showPopover', 'hidePopover', 'togglePopover']); // Chrome 114, Safari 17
  remove(proto('Document'), ['startViewTransition']); // Safari 18, Firefox 144
}

const PREFIX = `(${removeNewerBuiltIns.toString()})();\n`;

test('the whole journey works without any built-in newer than the oldest supported browsers', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'desktop-chromium',
    'Built-ins are removed from a current desktop Chromium; WebKit and Firefox run as themselves.',
  );

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.text().includes('getOperatorList - ignoring errors'))
      errors.push(message.text());
  });

  await page.addInitScript(removeNewerBuiltIns);
  // Workers do not run init scripts: put the same code at the top of each worker file as it loads.
  const rewritten = new Set<string>();
  await page.route(/\/assets\/[A-Za-z]+Worker[^/]*\.m?js$/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    // A tiny module that only holds a worker's address shares the worker's name; it is not a worker.
    if (body.length < 10_000) return route.fulfill({ response, body });
    const name = new URL(route.request().url()).pathname.split('/').pop() ?? '';
    rewritten.add(/^[A-Za-z]+Worker/.exec(name)?.[0] ?? name);
    await route.fulfill({ response, body: PREFIX + body });
  });

  await page.goto('/resumes');
  // The removal worked (Promise.withResolvers is back: the app's own polyfill adds it, src/lib/polyfills.ts).
  expect(await page.evaluate(() => 'groupBy' in Object || 'union' in Set.prototype || 'canParse' in URL)).toBe(false);

  // Create and edit.
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('Oldest browser');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
  await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
  await page.getByRole('textbox', { name: /^Email/ }).fill('asha@example.com');
  await page.getByRole('textbox', { name: /^Phone/ }).fill('+91 98765 43210');
  await page.getByRole('textbox', { name: /^Headline/ }).fill('Java developer');
  await page
    .getByRole('region', { name: 'Professional Summary' })
    .getByRole('textbox', { name: 'Summary' })
    .fill('Data analyst with four years of experience in retail analytics.');
  await expect(page.getByTestId('save-status')).toHaveText(/^Saved/);

  // Job match.
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  const match = page.getByRole('region', { name: 'Job match' });
  await match
    .getByRole('textbox', { name: 'Job ad' })
    .fill('Requirements:\n- Strong Java skills\n- Experience with Kubernetes');
  await expect(match.getByRole('heading', { name: '1 of 2 skills in the ad are shown in your resume' })).toBeVisible();

  // Preview, then both downloads.
  const preview = page.getByRole('complementary', { name: 'Preview and download' });
  await expect(preview.getByTestId('preview-status')).toHaveText('1 page', { timeout: 60_000 });
  // A page count alone can hide PDF.js dropping the drawing commands for a font.
  const hasInk = await preview.locator('canvas[data-page="1"]').evaluate((element) => {
    if (!(element instanceof HTMLCanvasElement)) return false;
    const pixels = element.getContext('2d')?.getImageData(0, 0, element.width, element.height).data;
    if (!pixels) return false;
    let ink = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if ((pixels[i] ?? 255) < 150 && (pixels[i + 3] ?? 0) > 128) ink++;
    }
    return ink > 100;
  });
  expect(hasInk).toBe(true);
  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    preview.getByRole('button', { name: 'Download PDF' }).click(),
  ]);
  const [docx] = await Promise.all([
    page.waitForEvent('download'),
    preview.getByRole('button', { name: 'Download Word' }).click(),
  ]);
  expect(pdf.suggestedFilename()).toBe('Asha Rao – Resume.pdf');
  expect(docx.suggestedFilename()).toBe('Asha Rao – Resume.docx');

  // ATS read-back of the real PDF.
  const ats = page.getByRole('region', { name: 'ATS check' });
  await ats.getByRole('button', { name: 'Check now' }).click();
  const results = ats.getByRole('list', { name: 'Read-back results' });
  await expect(results.getByText(/Email and phone found as written/)).toBeVisible({ timeout: 60_000 });

  // Import the downloaded PDF.
  const { readFile } = await import('node:fs/promises');
  const buffer = await readFile(await pdf.path());
  await page.goto('/resumes');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import a resume…' }).click();
  await (await chooser).setFiles({ name: 'Asha Rao – Resume.pdf', mimeType: 'application/pdf', buffer });
  const review = page.getByRole('dialog', { name: 'Review the import' });
  await expect(review.getByRole('list', { name: 'Contact details found' }).getByText('Email found')).toBeVisible({
    timeout: 60_000,
  });
  await review.getByRole('button', { name: 'Create resume from import' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Asha Rao');

  // The imported editor also starts a preview. Keep interception alive until
  // its workers have finished loading before Playwright releases the responses.
  await expect(preview.getByTestId('preview-status')).toHaveText(/^\d+ pages?$/, { timeout: 60_000 });
  await page.unrouteAll({ behavior: 'wait' });

  // Every worker the journey uses ran with the built-ins removed, and nothing failed along the way.
  expect([...rewritten]).toEqual(expect.arrayContaining(['importWorker', 'pdfjsWorker', 'renderWorker']));
  expect(errors).toEqual([]);
});
