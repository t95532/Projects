/**
 * Live PDF preview and downloads in real browsers: the preview is the actual PDF (pdfmake in a worker,
 * drawn by pdf.js); downloads are real PDF/DOCX files; problems block downloads; template switching.
 */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from './fixtures.ts';
import { dismissNotifications, expectNoAxeViolations, expectNoHorizontalOverflow } from './helpers.ts';

// First preview of a session loads pdfmake, pdf.js and the fonts (several MB); with two browsers running in
// parallel that alone can take 10–20 s on the 8 GB dev machine. 90 s budget per test, no retries.
test.describe.configure({ timeout: 90_000 });

const pages = (page: Page) => page.locator('[data-pdf-pages] canvas');
const status = (page: Page) => page.getByTestId('preview-status');

async function newResume(page: Page, title = 'Preview test') {
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill(title);
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
}

async function fillBasics(page: Page) {
  await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
  await page.getByRole('textbox', { name: /^Email/ }).fill('asha@example.com');
  await page
    .getByRole('region', { name: 'Professional Summary' })
    .getByRole('textbox', { name: 'Summary' })
    .fill('Data analyst with four years of experience in retail analytics.');
}

test.describe('wide screens: preview beside the editor', () => {
  test.use({ viewport: { width: 1366, height: 900 } });

  test('shows the real PDF, updates as you type, and offers an outline as text', async ({ page }) => {
    await newResume(page);
    await fillBasics(page);
    const preview = page.getByRole('complementary', { name: 'Preview and download' });
    await expect(status(page)).toHaveText('1 page', { timeout: 30_000 });
    await expect(pages(page)).toHaveCount(1);
    await expect(pages(page).first()).toHaveAttribute('aria-label', 'Page 1 of 1');
    const box = await pages(page).first().boundingBox();
    expect(box?.width).toBeGreaterThan(200);

    // Zoom enlarges the drawn page.
    await preview.getByRole('combobox', { name: 'Zoom' }).selectOption('1.5');
    await expect
      .poll(async () => (await pages(page).first().boundingBox())?.width ?? 0)
      .toBeGreaterThan((box?.width ?? 0) * 1.3);

    // The outline is the same content as text.
    await preview.getByText('Outline (text)').click();
    await expect(preview.getByRole('heading', { level: 3, name: 'Asha Rao' })).toBeVisible();
    await expect(preview.getByRole('heading', { level: 4, name: 'PROFESSIONAL SUMMARY' })).toBeVisible();
  });

  test('zoomed past the panel width, every side of the page can be scrolled to (owner report, 2026-12-23)', async ({
    page,
  }) => {
    await newResume(page);
    await fillBasics(page);
    const preview = page.getByRole('complementary', { name: 'Preview and download' });
    await expect(status(page)).toHaveText('1 page', { timeout: 30_000 });
    const fit = (await pages(page).first().boundingBox())?.width ?? 0;
    await preview.getByRole('combobox', { name: 'Zoom' }).selectOption('2');
    await expect.poll(async () => (await pages(page).first().boundingBox())?.width ?? 0).toBeGreaterThan(fit * 1.8);

    const area = preview.getByRole('region', { name: 'Pages' });
    const sizes = () =>
      area.evaluate((el) => ({
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
      }));
    const s = await sizes();
    expect(s.scrollWidth).toBeGreaterThan(s.clientWidth);
    // The area scrolls up and down itself, so its sideways scrollbar is on screen.
    expect(s.scrollHeight).toBeGreaterThan(s.clientHeight);
    // Once the page is scrolled and the preview column sticks, the whole area (with its sideways scrollbar) is on
    // screen and inside the column.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const column = preview.locator('> div');
    await expect
      .poll(async () => {
        const [a, c] = await Promise.all([area.boundingBox(), column.boundingBox()]);
        return a && c ? Math.round(c.y + c.height - (a.y + a.height)) : -1;
      })
      .toBeGreaterThanOrEqual(0);
    const box = await area.boundingBox();
    expect(box && box.y + box.height).toBeLessThanOrEqual(900);

    // Scrolled fully left, the page's left edge is visible; fully right, its right edge.
    const edges = async (left: number) => {
      await area.evaluate((el, x) => el.scrollTo({ left: x, top: 0 }), left);
      const [a, c] = await Promise.all([area.boundingBox(), pages(page).first().boundingBox()]);
      return { area: a, canvas: c };
    };
    const start = await edges(0);
    expect(start.canvas?.x ?? 0).toBeGreaterThanOrEqual((start.area?.x ?? 0) - 1);
    const end = await edges(1e6);
    expect((end.canvas?.x ?? 0) + (end.canvas?.width ?? 0)).toBeLessThanOrEqual(
      (end.area?.x ?? 0) + (end.area?.width ?? 0) + 1,
    );
    // Keyboard users can reach the area to scroll it.
    await expect(area).toHaveAttribute('tabindex', '0');
  });

  test('hovering a page with a mouse shows that part enlarged in the middle of the screen', async ({ page }) => {
    await newResume(page);
    await fillBasics(page);
    const hasMouse = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
    test.skip(!hasMouse, 'Mouse-only feature: phones and tablets do not offer it');
    const preview = page.getByRole('complementary', { name: 'Preview and download' });
    await expect(status(page)).toHaveText('1 page', { timeout: 30_000 });
    const magnifier = page.locator('[data-magnifier]');
    const lens = page.locator('[data-magnifier-lens]');
    await expect(magnifier).toBeHidden();

    const canvas = await pages(page).first().boundingBox();
    if (!canvas) throw new Error('no page drawn');
    await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + 60);
    await expect(magnifier).toBeVisible();
    await expect(lens).toBeVisible();
    // The panel sits in the middle of the screen and is larger than the lens.
    const [panel, glass] = await Promise.all([magnifier.boundingBox(), lens.boundingBox()]);
    expect(Math.abs((panel?.x ?? 0) + (panel?.width ?? 0) / 2 - 1366 / 2)).toBeLessThan(2);
    expect(panel?.width ?? 0).toBeGreaterThan((glass?.width ?? 0) * 2);
    // It never blocks the page: the pointer still reaches the canvas underneath.
    await expect(magnifier).toHaveCSS('pointer-events', 'none');

    // Leaving the page hides it.
    await page.mouse.move(5, 5);
    await expect(magnifier).toBeHidden();

    // It can be switched off.
    await preview.getByRole('checkbox', { name: 'Magnify on hover' }).uncheck();
    await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + 60);
    await page.waitForTimeout(300);
    await expect(magnifier).toHaveCount(0);
  });

  test('a draw that never finishes is stopped with a clear error, and "Try again" draws the preview (Phase 9 M4)', async ({
    page,
    browserName,
  }) => {
    // The time limit is the app's own code, the same in every engine; one engine is enough for a 15 s wait.
    test.skip(browserName !== 'chromium', 'Engine-independent; runs in the Chromium projects only (15 s wait)');
    // pdf.js's worker is replaced by one that never answers, so the first draw hangs forever.
    const stuck = /\/assets\/pdfjsWorker[^/]*\.js$/;
    // (The tiny module that only holds the worker's address shares the name; it is left alone.)
    await page.route(stuck, async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      await route.fulfill(body.length < 10_000 ? { response, body } : { response, body: 'self.onmessage = () => {};' });
    });
    await newResume(page);
    await fillBasics(page);
    const preview = page.getByRole('complementary', { name: 'Preview and download' });
    await expect(preview.getByRole('alert')).toContainText('took longer than 15 seconds, so it was stopped', {
      timeout: 30_000,
    });
    await expect(status(page)).toHaveText('Preview unavailable');

    // With a working pdf.js again, "Try again" draws the pages: the stuck draw no longer holds the queue.
    await page.unroute(stuck);
    await preview.getByRole('button', { name: 'Try again' }).click();
    await expect(status(page)).toHaveText('1 page', { timeout: 30_000 });
    await expect(pages(page)).toHaveCount(1);
    await expect(preview.getByRole('alert')).toHaveCount(0);
  });

  test('downloads real PDF and Word files', async ({ page }) => {
    await newResume(page);
    await fillBasics(page);
    const preview = page.getByRole('complementary', { name: 'Preview and download' });
    await expect(status(page)).toHaveText('1 page', { timeout: 30_000 });

    const [pdf] = await Promise.all([
      page.waitForEvent('download'),
      preview.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    // The app names the file "Asha Rao – Resume.pdf". Some browsers replace spaces in downloaded file names with
    // underscores (WebKit on Linux, seen on GitHub on 2026-12-03); that is the browser's choice, not the app's.
    expect(pdf.suggestedFilename()).toMatch(/^Asha[ _]Rao[ _]–[ _]Resume\.pdf$/);
    expect((await readFile(await pdf.path())).subarray(0, 5).toString('latin1')).toBe('%PDF-');

    const [docx] = await Promise.all([
      page.waitForEvent('download'),
      preview.getByRole('button', { name: 'Download Word' }).click(),
    ]);
    expect(docx.suggestedFilename()).toMatch(/^Asha[ _]Rao[ _]–[ _]Resume\.docx$/);
    expect((await readFile(await docx.path())).subarray(0, 2).toString('latin1')).toBe('PK'); // DOCX is a ZIP package
  });

  test('problems flagged by the checks block downloads until fixed', async ({ page }) => {
    await newResume(page);
    const preview = page.getByRole('complementary', { name: 'Preview and download' });
    await expect(preview.getByRole('button', { name: 'Download PDF' })).toBeDisabled();
    await expect(preview.getByText('Fix the problem listed under Checks before downloading.')).toBeVisible();
    await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
    await expect(preview.getByRole('button', { name: 'Download PDF' })).toBeEnabled();
  });

  test('switching template and page size updates the preview and is saved', async ({ page }) => {
    await newResume(page);
    await fillBasics(page);
    await expect(status(page)).toHaveText('1 page', { timeout: 30_000 });
    await page.getByRole('tab', { name: 'Design', exact: true }).click();
    const design = page.getByRole('region', { name: 'Design' });
    await design.getByRole('button', { name: 'Choose a template…' }).click();
    const gallery = page.getByRole('dialog', { name: 'Choose a template' });
    // Thumbnails are real PDFs of this resume in each template.
    await expect(gallery.locator('[data-thumbnail] canvas').first()).toBeVisible({ timeout: 60_000 });
    await gallery.getByText('Professional Two-Column', { exact: true }).click();
    await expect(gallery.getByRole('radio', { name: /Professional Two-Column/ })).toBeChecked();
    await gallery.getByRole('button', { name: 'Done' }).click();
    await design.getByRole('combobox', { name: 'Page size' }).selectOption('Letter');
    await expect(status(page)).toHaveText('1 page', { timeout: 30_000 });
    const preview = page.getByRole('complementary', { name: 'Preview and download' });
    await preview.getByText('Outline (text)').click();
    await expect(preview.getByText('Side column')).toBeVisible();

    await expect(page.getByTestId('save-status')).toHaveText(/^Saved/);
    await page.reload();
    await page.getByRole('tab', { name: 'Design', exact: true }).click();

    await expect(
      page.getByRole('region', { name: 'Design' }).getByText('Professional Two-Column', { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('region', { name: 'Design' }).getByRole('combobox', { name: 'Page size' })).toHaveValue(
      'Letter',
    );
  });
});

test.describe('template gallery', () => {
  test.use({ viewport: { width: 1366, height: 900 } });

  test('lists every template with real thumbnails and has no axe violations', async ({ page, browserName }) => {
    test.fixme(browserName === 'firefox', 'R11: Firefox content process crashes while axe-core runs on the editor');
    await newResume(page);
    await fillBasics(page);
    await page.getByRole('tab', { name: 'Design', exact: true }).click();
    await page.getByRole('region', { name: 'Design' }).getByRole('button', { name: 'Choose a template…' }).click();
    const gallery = page.getByRole('dialog', { name: 'Choose a template' });
    await expect(gallery.getByRole('radio')).toHaveCount(14);
    await expect(gallery.getByRole('heading', { name: 'ATS-safe templates' })).toBeVisible();
    await expect(gallery.locator('[data-thumbnail] canvas')).toHaveCount(14, { timeout: 80_000 });
    await expectNoAxeViolations(page);
  });

  test('a brand-new resume shows sample content in the thumbnails; only the template is applied', async ({ page }) => {
    await newResume(page);
    await page.getByRole('tab', { name: 'Design', exact: true }).click();
    await page.getByRole('region', { name: 'Design' }).getByRole('button', { name: 'Choose a template…' }).click();
    const gallery = page.getByRole('dialog', { name: 'Choose a template' });
    await expect(gallery.getByRole('checkbox', { name: 'Show previews with sample content' })).toBeChecked();
    await expect(gallery.getByText(/invented example person/)).toBeVisible();
    await expect(gallery.locator('[data-thumbnail] canvas').first()).toBeVisible({ timeout: 60_000 });
    await gallery.getByText('Modern', { exact: true }).click();
    await gallery.getByRole('button', { name: 'Done' }).click();
    // The sample is never copied into the resume.
    await page.getByRole('tab', { name: 'Content', exact: true }).click();
    await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('');
  });
});

test.describe('small screens: preview in a dialog', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('content does not jump while autosave runs (the status text changes length)', async ({ page }) => {
    await newResume(page);
    // An element in the page flow (the preview button floats, so it cannot show a jump).
    const name = page.getByRole('textbox', { name: /Full name/ });
    await name.fill('Asha Rao');
    await expect(page.getByTestId('save-status')).toHaveText('Unsaved changes');
    const before = (await name.boundingBox())?.y;
    await expect(page.getByTestId('save-status')).toHaveText(/^Saved/);
    const after = (await name.boundingBox())?.y;
    expect(after).toBe(before);
  });

  test('the preview button can be reached from anywhere in the editor, and downloads work from the dialog', async ({
    page,
    hasTouch,
  }) => {
    // Reported on an Android phone (2026-12-04): the button was only at the top of the long editor.
    await newResume(page);
    await fillBasics(page);
    await page.getByRole('tab', { name: 'Review', exact: true }).click();
    await page.getByRole('region', { name: 'Job match' }).scrollIntoViewIfNeeded();
    const open = page.getByRole('button', { name: 'Show preview and download' });
    await expect(open).toBeInViewport();
    if (hasTouch) await open.tap();
    else await open.click();
    const dialog = page.getByRole('dialog', { name: 'Preview and download' });
    await expect(dialog.getByTestId('preview-status')).toHaveText('1 page', { timeout: 30_000 });
    const [pdf] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    expect((await readFile(await pdf.path())).subarray(0, 5).toString('latin1')).toBe('%PDF-');
    const [docx] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: 'Download Word' }).click(),
    ]);
    expect((await readFile(await docx.path())).subarray(0, 2).toString('latin1')).toBe('PK');
  });

  test('the preview works on phones whose browser lacks the newest features (Chrome before 140)', async ({
    page,
    hasTouch,
  }) => {
    // Reported on an Android phone (2026-12-04): "The preview could not be created. a.toHex is not a function".
    // Uint8Array.prototype.toHex only exists from Chrome 140; remove it from the page and from pdf.js's worker.
    const removeToHex = 'delete Uint8Array.prototype.toHex; delete Uint8Array.fromHex;\n';
    await page.addInitScript(removeToHex);
    let workerPatched = false;
    await page.route(/\/assets\/pdfjsWorker[^/]*\.js$/, async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (body.length < 10_000) return route.fulfill({ response, body }); // the module holding the worker's address
      workerPatched = true;
      await route.fulfill({ response, body: removeToHex + body });
    });
    await newResume(page);
    await fillBasics(page);
    const open = page.getByRole('button', { name: 'Show preview and download' });
    if (hasTouch) await open.tap();
    else await open.click();
    const dialog = page.getByRole('dialog', { name: 'Preview and download' });
    await expect(dialog.getByTestId('preview-status')).toHaveText('1 page', { timeout: 30_000 });
    await expect(dialog.locator('[data-pdf-pages] canvas')).toHaveCount(1);
    expect(workerPatched).toBe(true);
  });

  test('opens full-screen, shows the PDF, and closes back to the editor', async ({ page, hasTouch }) => {
    await newResume(page);
    await fillBasics(page);
    await expectNoHorizontalOverflow(page);
    const open = page.getByRole('button', { name: 'Show preview and download' });
    // Phones are used with touch: tap where the device has touch (React Aria handles touch and mouse separately).
    if (hasTouch) await open.tap();
    else await open.click();
    const dialog = page.getByRole('dialog', { name: 'Preview and download' });
    await expect(dialog.getByTestId('preview-status')).toHaveText('1 page', { timeout: 30_000 });
    await expect(dialog.locator('[data-pdf-pages] canvas')).toHaveCount(1);
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
  });
});
