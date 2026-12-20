/**
 * Resume library in real browsers: persistence in IndexedDB, keyboard journeys, multiple tabs,
 * damaged-data handling, accessibility and reflow.
 */
import { expect, test, type Page } from './fixtures.ts';
import { dismissNotifications, expectNoAxeViolations, expectNoHorizontalOverflow, tabTo } from './helpers.ts';

const FIREFOX_AXE_SELECT_CRASH = 'R11: Firefox crashes in axe-core accessible-name computation on the Select trigger';

const list = (page: Page) => page.getByRole('list', { name: 'Resumes' });
const titles = (page: Page) => list(page).getByRole('heading', { level: 2 });

const navLink = (page: Page) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My resumes' });

/** Creates a resume (which opens the editor). Returns to the library unless `stayInEditor`. */
async function createResume(page: Page, title: string, { stayInEditor = false } = {}) {
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill(title);
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  if (stayInEditor) return;
  await navLink(page).click();
  await expect(titles(page).filter({ hasText: title })).toHaveCount(1);
}

test('pages that do not need storage never open IndexedDB; the library does', async ({ browser }) => {
  // Fresh context: IndexedDB starts empty.
  const context = await browser.newContext();
  const page = await context.newPage();
  const databases = () => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
  for (const path of ['/', '/privacy']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await databases()).not.toContain('applymate');
  }
  await page.goto('/resumes');
  await expect(page.getByRole('heading', { name: 'No resumes yet' })).toBeVisible();
  expect(await databases()).toContain('applymate');
  await context.close();
});

test.beforeEach(async ({ page }) => {
  await page.goto('/resumes');
  await expect(page.getByRole('heading', { name: 'No resumes yet' })).toBeVisible();
});

test('empty library has no axe violations', async ({ page }) => {
  await expectNoAxeViolations(page);
});

test('keyboard only: create a resume, which opens the editor, and it survives a page reload', async ({ page }) => {
  await tabTo(page, page.getByRole('button', { name: 'Create resume' }));
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  const nameField = dialog.getByRole('textbox', { name: /Resume name/ });
  await expect(nameField).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Data Analyst – Flipkart');
  await page.keyboard.press('Enter');

  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('region', { name: /Notifications/ }).getByText('Created “Data Analyst – Flipkart”'),
  ).toBeVisible();
  const heading = page.getByRole('heading', { level: 1, name: 'Data Analyst – Flipkart' });
  await expect(heading).toBeFocused(); // route change moves focus to the new page's h1
  await expect(page).toHaveURL(/\/resumes\/[0-9a-f-]{36}$/);

  await page.goto('/resumes');
  await expect(titles(page)).toHaveText(['Data Analyst – Flipkart']);
  await page.reload();
  await expect(titles(page)).toHaveText(['Data Analyst – Flipkart']);
});

test('a resume title opens the editor', async ({ page }) => {
  await createResume(page, 'Open me');
  await list(page).getByRole('link', { name: 'Open me' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Open me' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
});

test('empty name is rejected with a message and focus on the field', async ({ page }) => {
  await page.getByRole('button', { name: 'Create resume' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('   ');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(dialog.getByText('Enter a name for this resume.')).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: /Resume name/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'No resumes yet' })).toBeVisible();
});

test('rename, duplicate and delete (with confirmation) persist', async ({ page }) => {
  await createResume(page, 'Backend Engineer');

  await page.getByRole('button', { name: 'Actions for Backend Engineer' }).click();
  await page.getByRole('menuitem', { name: 'Rename…' }).click();
  const rename = page.getByRole('dialog', { name: 'Rename resume' });
  await rename.getByRole('textbox', { name: /Resume name/ }).fill('Senior Backend Engineer');
  await rename.getByRole('button', { name: 'Save name' }).click();
  await expect(titles(page)).toHaveText(['Senior Backend Engineer']);

  await page.getByRole('button', { name: 'Actions for Senior Backend Engineer' }).click();
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await expect(titles(page)).toHaveCount(2);
  await expect(titles(page).filter({ hasText: 'Copy of Senior Backend Engineer' })).toHaveCount(1);

  // On phones the "Duplicated" toast can cover this row's Actions button, and the pointer resting on the
  // toast pauses its timer, so the click would wait forever (GitHub, 2026-12-11, mobile Chromium and WebKit).
  await dismissNotifications(page);
  await page.getByRole('button', { name: 'Actions for Senior Backend Engineer' }).click();
  await page.getByRole('menuitem', { name: 'Delete…' }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Delete this resume?' });
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await confirm.getByRole('button', { name: 'Delete resume' }).click();
  await expect(titles(page)).toHaveText(['Copy of Senior Backend Engineer']);

  await page.reload();
  await expect(titles(page)).toHaveText(['Copy of Senior Backend Engineer']);
});

test('changes in one tab appear in another open tab without reloading', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto('/resumes');
  // A second browser tab can take a while to start on a busy machine.
  await expect(other.getByRole('heading', { name: 'No resumes yet' })).toBeVisible({ timeout: 15_000 });

  await createResume(page, 'Made in tab A', { stayInEditor: true });
  await expect(titles(other)).toHaveText(['Made in tab A']);

  // Tab A has the resume open in the editor; deleting it in tab B is reported there.
  await other.getByRole('button', { name: 'Actions for Made in tab A' }).click();
  await other.getByRole('menuitem', { name: 'Delete…' }).click();
  await other.getByRole('alertdialog').getByRole('button', { name: 'Delete resume' }).click();
  await expect(other.getByRole('heading', { name: 'No resumes yet' })).toBeVisible();
  await expect(page.getByRole('alert').getByText('This resume was deleted in another tab')).toBeVisible();
});

test('damaged data is set aside (not deleted) and can be removed', async ({ page }) => {
  await createResume(page, 'Healthy resume');
  // Corrupt a record directly in IndexedDB, as a bug, extension or manual edit might.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('applymate');
        req.onsuccess = () => {
          const tx = req.result.transaction('resumes', 'readwrite');
          tx.objectStore('resumes').put({ id: 'broken-record', schemaVersion: 1, title: 42 });
          tx.oncomplete = () => {
            req.result.close();
            resolve();
          };
          tx.onerror = () => reject(new Error(String(tx.error)));
        };
        req.onerror = () => reject(new Error(String(req.error)));
      }),
  );
  await page.reload();
  await expect(page.getByText('1 resume could not be opened')).toBeVisible();
  await expect(titles(page)).toHaveText(['Healthy resume']);

  await page.getByRole('button', { name: 'Delete unreadable resume 1 permanently' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete permanently' }).click();
  await expect(page.getByText('1 resume could not be opened')).toHaveCount(0);
  await expect(titles(page)).toHaveText(['Healthy resume']);
});

test.describe('populated library', () => {
  test.beforeEach(async ({ page }) => {
    await createResume(page, 'Data Analyst – Flipkart');
    await createResume(page, 'Backend Engineer – Infosys');
  });

  test('has no axe violations', async ({ page, browserName }) => {
    test.fixme(browserName === 'firefox', FIREFOX_AXE_SELECT_CRASH);
    await expectNoAxeViolations(page);
  });

  test('sorting by name is remembered after reload', async ({ page }) => {
    await page.getByRole('button', { name: /Sort by/ }).click();
    await page.getByRole('option', { name: 'Name (A–Z)' }).click();
    await expect(titles(page)).toHaveText(['Backend Engineer – Infosys', 'Data Analyst – Flipkart']);
    await page.reload();
    await expect(titles(page)).toHaveText(['Backend Engineer – Infosys', 'Data Analyst – Flipkart']);
  });

  test('reflows at 320 CSS px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await expectNoHorizontalOverflow(page);
  });
});

test('choose a visual template without sample content', async ({ page }) => {
  await page.getByRole('button', { name: 'Create resume' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByLabel('Resume name').fill('Analyst draft');
  await expect(dialog.getByText('Starting point')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Choose a template…' }).click();
  const gallery = page.getByRole('dialog', { name: 'Choose a template' });
  await gallery.getByText('Modern', { exact: true }).click();
  await gallery.getByRole('button', { name: 'Done' }).click();
  await expect(dialog.getByText('Modern', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Analyst draft' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('');
  await navLink(page).click();
  await expect(list(page).getByText('Modern', { exact: true })).toBeVisible();
});
test('preview and copy a sample, filter and download the saved draft', async ({ page, browserName }) => {
  await page.getByRole('link', { name: 'browse resume examples' }).click();
  const examples = page.getByRole('region', { name: 'Resume examples' });
  await expect(examples.getByRole('button')).toHaveCount(4);
  const name = 'Career change · Finance to analytics';
  const example = examples.getByRole('button', { name: /Career change/ });
  await example.click();
  const reader = page.getByRole('dialog', { name });
  await expect(reader.getByText('Neha Rao', { exact: true })).toBeVisible();
  await reader.getByRole('button', { name: 'Close' }).click();
  await navLink(page).click();
  await expect(page.getByRole('heading', { name: 'No resumes yet' })).toBeVisible();
  await page.getByRole('link', { name: 'browse resume examples' }).click();
  await example.click();
  await reader.getByRole('button', { name: 'Use this example' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await navLink(page).click();
  await page.getByRole('button', { name: 'List', exact: true }).click();
  const search = page.getByRole('searchbox', { name: 'Search resumes' });
  await search.fill('neha');
  await expect(titles(page)).toHaveText([name]);
  await search.fill('unrelated');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await list(page).getByRole('button', { name: 'Preview and download' }).click();
  const preview = page.getByRole('dialog', { name });
  await expect(preview.getByRole('button', { name: 'Download Word' })).toBeEnabled();
  if (browserName === 'chromium') {
    for (const [label, ext] of [
      ['Download PDF', '.pdf'],
      ['Download Word', '.docx'],
    ] as const) {
      const download = page.waitForEvent('download');
      await preview.getByRole('button', { name: label }).click();
      expect((await download).suggestedFilename().endsWith(ext)).toBe(true);
    }
  }
  await preview.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(preview).toHaveCount(0);
});
