/**
 * First-visit intro (apps/web/src/features/intro): the home page opens a short muted video once per browser, with
 * the same steps in writing; it can be skipped and played again. Every other test starts as a returning visitor
 * (e2e/fixtures.ts).
 */
import { expect, test, type Page } from './fixtures.ts';
import { expectNoAxeViolations } from './helpers.ts';

test.use({ firstVisit: true });

const intro = (page: Page) => page.getByRole('dialog', { name: 'How ProgressMiles works' });
const replay = (page: Page) => page.getByRole('button', { name: 'Watch the 30-second intro' });

test('opens once on the first visit, plays muted, closes with Skip and can be played again', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  const dialog = intro(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('listitem')).toHaveCount(4);
  await expectNoAxeViolations(page);

  const video = dialog.locator('video');
  await expect(video).toHaveJSProperty('muted', true);
  // Playback is checked in Chromium only: Playwright's WebKit on Windows reports WebM as playable but never loads
  // the file (seen 2026-12-17). Real Safari is a manual check: MANUAL_RELEASE_CHECKLIST.md.
  if (browserName === 'chromium') {
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.5);
  }

  await dialog.getByRole('button', { name: 'Skip intro' }).click();
  await expect(dialog).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(intro(page)).toHaveCount(0);

  await replay(page).click();
  await expect(intro(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(intro(page)).toHaveCount(0);
  await expect(replay(page)).toBeFocused();
});

test('shows the written steps with a note when the video cannot be loaded', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright’s WebKit on Windows never requests the video (see above)');
  await page.route('**/intro/intro.webm', (route) => route.abort());
  await page.goto('/');
  await expect(intro(page).getByText(/The video can’t be played here/)).toBeVisible();
  await expect(intro(page).locator('video')).toHaveCount(0);
  await expect(intro(page).getByRole('listitem')).toHaveCount(4);
});

test('"Start my resume" goes to My resumes', async ({ page }) => {
  await page.goto('/');
  await intro(page).getByRole('link', { name: 'Start my resume' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My resumes' })).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
});

test('does not cover other pages opened directly', async ({ page }) => {
  await page.goto('/jobs');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
});

test('does not start by itself when reduced motion is asked for', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const video = intro(page).locator('video');
  await expect(intro(page)).toBeVisible();
  await expect(video).toHaveJSProperty('autoplay', false);
  await page.waitForTimeout(1500);
  await expect(video).toHaveJSProperty('paused', true);
});
