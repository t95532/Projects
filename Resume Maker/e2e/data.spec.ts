/**
 * "Your data" in real browsers: backup download, restore (add as copies / replace), invalid files,
 * delete everything (database really gone, other tabs told), temporary mode when IndexedDB is blocked.
 */
import { readFile } from 'node:fs/promises';
import { expect, skipIntro, test, type Page } from './fixtures.ts';
import { expectNoAxeViolations } from './helpers.ts';

const titles = (page: Page) => page.getByRole('list', { name: 'Resumes' }).getByRole('heading', { level: 2 });
const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));

/** What IndexedDB really holds: [title, full name] of every stored resume (read directly, not through the app). */
const storedResumes = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<[string, string][]>((resolve, reject) => {
        const open = indexedDB.open('applymate');
        open.onerror = () => reject(new Error('open failed'));
        open.onsuccess = () => {
          const all = open.result.transaction('resumes').objectStore('resumes').getAll();
          all.onsuccess = () => {
            // JSON keeps it simple: records are plain data; a missing value shows as undefined.
            const rows: unknown = JSON.parse(JSON.stringify(all.result));
            const list: { title?: unknown; basics?: { fullName?: unknown } }[] = Array.isArray(rows) ? rows : [];
            resolve(list.map((r) => [String(r.title), String(r.basics?.fullName)]));
            open.result.close();
          };
          all.onerror = () => reject(new Error('read failed'));
        };
      }),
  );

async function createResume(page: Page, title: string) {
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill(title);
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
}

async function downloadBackup(page: Page): Promise<Buffer> {
  await page.goto('/privacy');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download a backup' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^ProgressMiles-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  return readFile(path);
}

async function chooseBackup(page: Page, buffer: Buffer, name = 'backup.json') {
  await page.goto('/privacy');
  await page.locator('#your-data input[type="file"]').setInputFiles({ name, mimeType: 'application/json', buffer });
}

test('download a backup, then restore it as copies in a fresh browser', async ({ page, browser }) => {
  await createResume(page, 'Data Analyst');
  await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
  await expect(page.getByTestId('save-status')).toHaveText(/^Saved/);
  // Each step checks the real data, so a failure shows where a value went missing (GitHub WebKit tablet,
  // 2026-12-04: the restored resume opened without the name once, and passed on the next run).
  // 1. Stored in this browser. Checked once, not retried: "Saved" on screen must mean it is stored.
  expect(await storedResumes(page), 'IndexedDB when the screen says Saved').toEqual([['Data Analyst', 'Asha Rao']]);
  // 2. In the backup file.
  const backup = await downloadBackup(page);
  const parsed: unknown = JSON.parse(backup.toString('utf8'));
  expect(parsed).toMatchObject({
    format: 'applymate-backup',
    formatVersion: 1,
    resumes: [{ title: 'Data Analyst', basics: { fullName: 'Asha Rao' } }],
  });

  // A different browser profile (empty storage).
  const context = await browser.newContext();
  await skipIntro(context);
  const fresh = await context.newPage();
  await chooseBackup(fresh, backup);
  const dialog = fresh.getByRole('alertdialog', { name: 'Restore from this backup?' });
  await expect(dialog.getByText(/1 resume\./)).toBeVisible();
  await expect(dialog.getByRole('radio', { name: /Add as copies/ })).toBeChecked();
  await dialog.getByRole('button', { name: 'Add 1 resume' }).click();
  await expect(dialog).toHaveCount(0);
  // 3. Stored in the fresh browser after the restore.
  expect(await storedResumes(fresh), 'IndexedDB after the restore').toEqual([['Data Analyst', 'Asha Rao']]);
  // 4. Shown by the editor.
  await fresh.goto('/resumes');
  await expect(titles(fresh)).toHaveText(['Data Analyst']);
  await titles(fresh).getByRole('link').click();
  await expect(fresh.getByRole('textbox', { name: /Full name/ })).toHaveValue('Asha Rao');
  await context.close();
});

test('replace everything asks for confirmation, offers a backup first, and replaces the data', async ({ page }) => {
  await createResume(page, 'In the backup');
  const backup = await downloadBackup(page);
  await createResume(page, 'Made after the backup');

  await chooseBackup(page, backup);
  const dialog = page.getByRole('alertdialog', { name: 'Restore from this backup?' });
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await dialog.getByText('Replace everything', { exact: true }).click();
  await expect(dialog.getByText('Everything currently in this browser will be replaced.')).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Download a backup of current data first' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^ProgressMiles-backup-/);
  await expectNoAxeViolations(page);
  await dialog.getByRole('button', { name: 'Replace everything' }).click();
  await expect(dialog).toHaveCount(0);
  await page.goto('/resumes');
  await expect(titles(page)).toHaveText(['In the backup']);
});

test('a file that is not a backup is rejected and nothing changes', async ({ page }) => {
  await createResume(page, 'Untouched');
  await chooseBackup(page, Buffer.from('{"hello":"world"}'), 'notes.json');
  await expect(page.getByRole('alert').getByText('This file can’t be restored')).toBeVisible();
  await expect(page.getByRole('alert').getByText(/not a ProgressMiles backup/)).toBeVisible();
  await page.goto('/resumes');
  await expect(titles(page)).toHaveText(['Untouched']);
});

test('delete everything removes the database, and other open tabs stop using it', async ({ page, context }) => {
  await createResume(page, 'Will be deleted');
  const other = await context.newPage();
  await other.goto('/resumes');
  await expect(titles(other)).toHaveText(['Will be deleted']);

  await page.goto('/privacy');
  await page.getByRole('button', { name: 'Delete everything…' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Delete all ProgressMiles data from this browser?' });
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await expect(dialog.getByRole('button', { name: 'Download a backup first' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('All ProgressMiles data was deleted from this browser')).toBeVisible();

  await expect(other.getByText('All ProgressMiles data was deleted')).toBeVisible();
  // No ProgressMiles data remains on the device (DATABASE_SCHEMA.md §10).
  await expect.poll(() => databases(page)).not.toContain('applymate');

  await other.getByRole('button', { name: 'Start again' }).click();
  await expect(other.getByRole('heading', { name: 'No resumes yet' })).toBeVisible();
});

test.describe('temporary mode', () => {
  test.beforeEach(async ({ page }) => {
    // Simulate a browser that blocks IndexedDB (some private modes, enterprise policy).
    // Make the browser's own indexedDB.open() throw, as some private modes do. (Replacing window.indexedDB
    // does not take effect in WebKit.) The in-memory fallback uses its own classes, so it is unaffected.
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        throw new DOMException('IndexedDB is disabled', 'InvalidStateError');
      };
    });
  });

  test('the app still works in memory, warns on every page, and data is gone after a reload', async ({ page }) => {
    await createResume(page, 'Kept in memory');
    const banner = page.getByText(/Temporary mode\./);
    await expect(banner).toBeVisible();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My resumes' }).click();
    await expect(titles(page)).toHaveText(['Kept in memory']);
    await expect(banner).toBeVisible();
    await expectNoAxeViolations(page);

    // A backup can still be downloaded.
    await page.getByRole('link', { name: 'Download a backup' }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#your-data').getByRole('button', { name: 'Download a backup' }).click(),
    ]);
    const parsed: unknown = JSON.parse((await readFile(await download.path())).toString('utf8'));
    expect(parsed).toMatchObject({ resumes: [{ title: 'Kept in memory' }] });

    await page.goto('/resumes');
    await expect(page.getByRole('heading', { name: 'No resumes yet' })).toBeVisible();
  });
});
