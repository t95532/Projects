/**
 * Importing an existing resume in real browsers (Phase 6 M4): a PDF and a DOCX made by ApplyMate itself are
 * downloaded, then imported back through the library page's file picker, reviewed, and opened in the editor.
 */
import { expect, test, type Page } from '@playwright/test';
import { dismissNotifications, expectNoAxeViolations } from './helpers.ts';

// Creates real PDF and DOCX files. The tests in this file run one after another (not 'serial': a failure does not
// skip the rest): two of them in parallel, each drawing the live preview, overloaded the 8 GB machine in WebKit
// (about 15 s each alone, over 90 s side by side; 2026-11-26).
test.describe.configure({ timeout: 90_000, mode: 'default' });

/** Creates a resume in the app and downloads it in one format (each test needs only its own file). */
async function makeResumeFile(page: Page, format: 'PDF' | 'Word', hasTouch: boolean) {
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('Source');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
  await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
  await page.getByRole('textbox', { name: /^Email/ }).fill('asha@example.com');
  await page.getByRole('textbox', { name: /^Phone/ }).fill('+91 98765 43210');
  await page
    .getByRole('region', { name: 'Professional Summary' })
    .getByRole('textbox', { name: 'Summary' })
    .fill('Data analyst with four years of experience in retail analytics.');
  // Each device at its own screen size: beside the editor on wide screens, in a dialog on phones and tablets.
  const open = page.getByRole('button', { name: 'Show preview and download' });
  if (await open.isVisible()) {
    if (hasTouch) await open.tap();
    else await open.click();
  }
  const preview = page
    .getByRole('complementary', { name: 'Preview and download' })
    .or(page.getByRole('dialog', { name: 'Preview and download' }));
  await expect(preview.getByTestId('preview-status')).toHaveText('1 page', { timeout: 30_000 });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    preview.getByRole('button', { name: `Download ${format}` }).click(),
  ]);
  const { readFile } = await import('node:fs/promises');
  return readFile(await download.path());
}

// One test per format, each device at its own screen size. The first version did both formats in one test and forced
// a 1366 px desktop window on the phone profiles too: the live preview then drew 3x-density canvases at desktop width,
// and mobile WebKit ran past its 90 s budget although every step succeeded (2026-11-26).
for (const [format, name] of [
  ['PDF', 'Asha Rao – Resume.pdf'],
  ['Word', 'Asha Rao – Resume.docx'],
] as const) {
  test(`import a ${format} file: review what was found, then edit the new resume`, async ({
    page,
    browserName,
    hasTouch,
  }) => {
    const buffer = await makeResumeFile(page, format, hasTouch);

    await page.goto('/resumes');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import a resume…' }).click();
    await (await chooser).setFiles({ name, mimeType: 'application/octet-stream', buffer });

    const review = page.getByRole('dialog', { name: 'Review the import' });
    await expect(review).toBeVisible({ timeout: 30_000 });
    const found = review.getByRole('list', { name: 'Contact details found' });
    await expect(found.getByText('Name found')).toBeVisible();
    await expect(found.getByText('Email found')).toBeVisible();
    await expect(found.getByText('Phone found')).toBeVisible();
    await expect(review.getByText(/Professional Summary \(1 entry\)/)).toBeVisible();
    if (browserName !== 'firefox') await expectNoAxeViolations(page); // R11 (Firefox axe crash)

    await review.getByRole('button', { name: 'Create resume from import' }).click();
    await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Asha Rao');
    await expect(page.getByRole('textbox', { name: /^Email/ })).toHaveValue('asha@example.com');
    await expect(
      page.getByRole('region', { name: 'Professional Summary' }).getByRole('textbox', { name: 'Summary' }),
    ).toHaveValue('Data analyst with four years of experience in retail analytics.');

    // The import is in the library, named after its file, beside the resume it came from.
    await page.goto('/resumes');
    await expect(page.getByRole('link', { name: 'Asha Rao – Resume' })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Source' })).toHaveCount(1);
  });
}

test('a file that is not a resume document is refused with a clear message, and nothing is saved', async ({ page }) => {
  await page.goto('/resumes');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import a resume…' }).click();
  await (await chooser).setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('just some text') });
  await expect(page.getByRole('alert')).toContainText('Only PDF and Word (.docx) files can be imported.');
  await expect(page.getByRole('alert')).toContainText('Nothing was saved.');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
