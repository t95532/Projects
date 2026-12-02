/**
 * Coverage gaps closed in Phase 8 M4 (PRODUCT_REQUIREMENTS.md §5):
 *  - N10 responsive up to 2560 px: every page and the editor at 1920 and 2560 px wide.
 *  - N6 durability: closing the tab right after typing loses nothing; persistent storage is requested.
 */
import { expect, test, type Page } from '@playwright/test';
import { dismissNotifications, expectNoHorizontalOverflow } from './helpers.ts';

async function createResume(page: Page, title: string) {
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill(title);
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
}

test.describe('wide screens (N10)', () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(isMobile, 'Phones and tablets cannot be 1920 px or wider');
  });

  for (const width of [1920, 2560]) {
    test(`every page and the editor at ${width} px: no horizontal scrolling, content stays readable`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1080 });
      for (const path of ['/', '/resumes', '/profile', '/privacy']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectNoHorizontalOverflow(page);
      }
      await createResume(page, `Wide ${width}`);
      await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
      await expectNoHorizontalOverflow(page);
      // The preview sits beside the editor and shows the real PDF.
      await expect(page.getByRole('complementary', { name: 'Preview and download' })).toBeVisible();
      await expect(page.getByTestId('preview-status')).toHaveText('1 page', { timeout: 30_000 });
      // Text fields do not stretch across the whole screen: lines stay a readable length.
      const field = await page.getByRole('textbox', { name: /Full name/ }).boundingBox();
      expect(field?.width ?? 0).toBeLessThan(1000);
    });
  }
});

test('closing the tab right after typing loses nothing (N6)', async ({ page, context }) => {
  await createResume(page, 'Close test');
  const url = page.url();
  await page.getByRole('textbox', { name: /Full name/ }).fill('Typed just before closing');
  await page.close({ runBeforeUnload: true });

  const again = await context.newPage();
  await again.goto(url);
  await expect(again.getByRole('textbox', { name: /Full name/ })).toHaveValue('Typed just before closing');
});

test('persistent storage is requested once the first resume exists (N6)', async ({ page }) => {
  await createResume(page, 'Persist test');
  // The app records when it asked the browser to keep this site's data (settings table, DATABASE_SCHEMA.md §3.4).
  const askedAt = await page.evaluate(
    () =>
      new Promise<unknown>((resolve, reject) => {
        const open = indexedDB.open('applymate');
        open.onerror = () => reject(new Error('open failed'));
        open.onsuccess = () => {
          const get = open.result.transaction('settings').objectStore('settings').get('storage.persistRequestedAt');
          get.onsuccess = () => {
            const row: unknown = get.result;
            resolve(typeof row === 'object' && row !== null ? Reflect.get(row, 'value') : undefined);
          };
          get.onerror = () => reject(new Error('read failed'));
        };
      }),
  );
  expect(typeof askedAt).toBe('string');
});
