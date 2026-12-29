/**
 * Privacy (N7, Phase 8 security review): a full journey with personal details sends no request anywhere except
 * the app's own origin. Every request the page and its workers make is recorded; anything to another origin fails.
 */
import { expect, test, type Request } from './fixtures.ts';
import { dismissNotifications } from './helpers.ts';

test.use({ viewport: { width: 1366, height: 900 } });
test.describe.configure({ timeout: 90_000 });

test('a full journey makes no request outside the app (create, preview, download, ATS check, Job match, import)', async ({
  page,
  baseURL,
}) => {
  const appOrigin = new URL(baseURL ?? 'http://localhost').origin;
  const outside: string[] = [];
  // Only network requests count. Browser-internal pages (Edge's download panel loads edge://downloads-hub when a
  // file is saved), data: and blob: URLs never leave the computer.
  const record = (r: Request) => {
    const url = new URL(r.url());
    if (!['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)) return;
    if (url.origin !== appOrigin) outside.push(`${r.method()} ${r.url()}`);
  };
  page.context().on('request', record);

  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('Privacy check');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
  await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
  await page.getByRole('textbox', { name: /^Email/ }).fill('asha.private@example.com');
  await page.getByRole('textbox', { name: /^Phone/ }).fill('+91 98765 43210');
  await page
    .getByRole('region', { name: 'Professional Summary' })
    .getByRole('textbox', { name: 'Summary' })
    .fill('Data analyst with four years of experience in retail analytics, SQL and Python.');

  // Live preview and both downloads.
  const preview = page.getByRole('complementary', { name: 'Preview and download' });
  await expect(page.getByTestId('preview-status')).toHaveText('1 page', { timeout: 30_000 });
  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    preview.getByRole('button', { name: 'Download PDF' }).click(),
  ]);
  await Promise.all([page.waitForEvent('download'), preview.getByRole('button', { name: 'Download Word' }).click()]);

  // ATS read-back and Job match.
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  const ats = page.getByRole('region', { name: 'ATS check' });
  await ats.getByRole('button', { name: 'Check now' }).click();
  await expect(ats.getByRole('list', { name: 'Read-back results' })).toBeVisible({ timeout: 60_000 });
  await page
    .getByRole('region', { name: 'Job match' })
    .getByRole('textbox', { name: 'Job ad' })
    .fill('Requirements: SQL, Python and Tableau.');
  await expect(
    page.getByRole('region', { name: 'Job match' }).getByRole('heading', { name: /skills in the ad are shown/ }),
  ).toBeVisible();

  // Import the PDF just downloaded.
  const { readFile } = await import('node:fs/promises');
  const buffer = await readFile(await pdf.path());
  await page.goto('/resumes');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import a resume…' }).click();
  await (await chooser).setFiles({ name: 'Asha Rao – Resume.pdf', mimeType: 'application/pdf', buffer });
  await expect(page.getByRole('dialog', { name: 'Review the import' })).toBeVisible({ timeout: 30_000 });

  expect(outside).toEqual([]);
});
