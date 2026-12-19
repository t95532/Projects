import { expect, test, type Page } from './fixtures.ts';
import { expectNoAxeViolations } from './helpers.ts';

const intro = (page: Page) => page.getByRole('dialog', { name: 'How ProgressMiles works' });
const replay = (page: Page) => page.getByRole('button', { name: 'How it works · 1:30' });
const blockVideo = (page: Page) => page.route('**/intro/intro.*', (route) => route.abort());

/**
 * Playwright's Firefox on GitHub's Linux runners crashes the page once the video loads ("Page crashed", run
 * 50018102791, 2026-12-17), so there every test runs with the file blocked and checks the written-steps fallback.
 * Real Firefox playing the video is a manual check (MANUAL_RELEASE_CHECKLIST.md §5).
 */
test.beforeEach(async ({ page, browserName }) => {
  if (browserName === 'firefox') await blockVideo(page);
  // Starting Playwright's Firefox and its first page took over 45 s of the 60 s budget on the loaded 8 GB machine
  // (2026-12-17); the steps themselves take about 30 s. More time, like the WebKit projects; not a retry.
  test.slow(browserName === 'firefox', 'slow browser start on loaded machines');
});

test('opens on request, plays muted, closes with Skip and can be played again', async ({ page, browserName }) => {
  await page.goto('/');
  await expect(replay(page)).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
  await replay(page).click();
  const dialog = intro(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('listitem')).toHaveCount(4);
  // The accessibility scan takes about 20 s in Playwright's Firefox and has crashed it on other pages (R11); the
  // intro is scanned in Chromium and WebKit.
  if (browserName !== 'firefox') await expectNoAxeViolations(page);

  const video = dialog.locator('video');
  if (browserName === 'firefox') {
    await expect(dialog.getByText(/The video can’t be played here/)).toBeVisible(); // blocked, see above
  } else {
    await expect(video).toHaveJSProperty('muted', true);
  }
  // Playback is checked in Chromium only: Playwright's WebKit on Windows reports WebM as playable but never loads
  // the file (seen 2026-12-17). Real Safari is a manual check: MANUAL_RELEASE_CHECKLIST.md.
  if (browserName === 'chromium') {
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.5);
    expect(await video.evaluate((v: HTMLVideoElement) => v.duration)).toBeCloseTo(90, 0);
    await dialog.getByRole('button', { name: 'Job Match' }).click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(55);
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
  await blockVideo(page);
  await page.goto('/');
  await expect(replay(page)).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
  await replay(page).click();
  await expect(intro(page).getByText(/The video can’t be played here/)).toBeVisible();
  await expect(intro(page).locator('video')).toHaveCount(0);
  await expect(intro(page).getByRole('listitem')).toHaveCount(4);
});

test('"Start my resume" goes to My resumes', async ({ page }) => {
  await page.goto('/');
  await expect(replay(page)).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
  await replay(page).click();
  await intro(page).getByRole('link', { name: 'Start my resume' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My resumes' })).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
});

test('does not cover other pages opened directly', async ({ page }) => {
  await page.goto('/jobs');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
});

test('does not start by itself when reduced motion is asked for', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'the video is blocked in Playwright’s Firefox (see above)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(replay(page)).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
  await replay(page).click();
  const video = intro(page).locator('video');
  await expect(intro(page)).toBeVisible();
  await expect(video).toHaveJSProperty('autoplay', false);
  await page.waitForTimeout(1500);
  await expect(video).toHaveJSProperty('paused', true);
});
