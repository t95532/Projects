import { expect, test } from './fixtures.ts';
import { expectNoAxeViolations, expectNoHorizontalOverflow, tabTo, WEBKIT_LINK_TAB_REASON } from './helpers.ts';

const PAGES = [
  { path: '/', h1: 'Your story, on paper.', title: 'ProgressMiles — private resume maker' },
  { path: '/resumes', h1: 'My resumes', title: 'My resumes · ProgressMiles' },
  { path: '/privacy', h1: 'Privacy', title: 'Privacy · ProgressMiles' },
  { path: '/help', h1: 'Help', title: 'Help · ProgressMiles' },
  { path: '/no-such-page', h1: 'Page not found', title: 'Page not found · ProgressMiles' },
];

test('the Help link in the footer opens the user guide, and its contents list jumps to a section', async ({ page }) => {
  await page.goto('/resumes');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Help', exact: true }).click();
  await expect(page).toHaveURL(/\/help$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Help' })).toBeFocused();
  await page.getByRole('main').getByRole('link', { name: 'Fix a problem', exact: true }).click();
  await expect(page).toHaveURL(/\/help#fix-a-problem$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Fix a problem' })).toBeInViewport();
  // Opening a section's address directly also lands on it, though the page loads later.
  await page.goto('/privacy');
  await page.goto('/help#use-it-offline');
  await expect(page.getByRole('heading', { level: 2, name: 'Use it offline' })).toBeInViewport();
});

test('entry actions reach the library, profile and data controls', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(page.getByRole('button', { name: 'Create resume', exact: true })).toBeVisible();
  for (const path of ['/resumes', '/profile']) {
    await expect(page.getByRole('main').locator(`a[href$="${path}"]`)).toHaveCount(0);
  }
  await nav.getByRole('link', { name: 'My resumes', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My resumes' })).toBeVisible();
  await page.goto('/');
  await nav.getByRole('link', { name: 'My profile', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My profile' }),
  ).toHaveAttribute('aria-current', 'page');
  await page.goto('/');
  await page.getByRole('link', { name: 'Backup and restore' }).click();
  await expect(page).toHaveURL(/\/privacy#your-data$/);
  // The link lands on the data controls (not the top of Privacy) and moves focus there.
  await expect(page.getByRole('heading', { level: 2, name: 'Your data' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Download a backup', exact: true })).toBeInViewport();
  // Opening the address directly also reaches the controls, though they load after the page.
  await page.goto('/privacy#your-data');
  await expect(page.getByRole('heading', { level: 2, name: 'Your data' })).toBeInViewport();
  await expect(page.getByText('AI assistance is planned for a future version.', { exact: false })).toBeVisible();
});

// Wider text stands in for other systems' fonts: on GitHub's Linux the buttons wrap where they do not on Windows.
for (const [width, spacing] of [
  [undefined, 0],
  [undefined, 1],
  [320, 0],
] as const) {
  test(`home content does not move when its later parts load (${width ?? 'device'} width${spacing ? ', wider text' : ''})`, async ({
    page,
  }) => {
    if (width) await page.setViewportSize({ width, height: 640 });
    // Regression: "Resume examples" arrived late and pushed "Backup and restore" down (676 px on a phone), so a click
    // in progress landed elsewhere. Measured in the document: scroll anchoring can hide the move on screen.
    let release: (() => void) | undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/assets\/Resume[^/]*\.js$/, async (route) => {
      await held;
      await route.continue();
    });
    // Not the load event: it can wait for the files held above.
    await page.goto('/', { waitUntil: 'commit' });
    await page.evaluate((px) => document.documentElement.style.setProperty('letter-spacing', `${px}px`), spacing);
    const link = page.getByRole('link', { name: 'Backup and restore' });
    const top = () => link.evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));
    await expect(page.getByText('Loading resume tools…')).toBeVisible();
    await expect(link).toBeVisible();
    const before = await top();
    release?.();
    await expect(page.getByRole('button', { name: 'Create resume', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Resume examples' })).toBeVisible();
    expect(Math.abs((await top()) - before), 'pixels moved').toBeLessThanOrEqual(1);
  });
}

for (const p of PAGES) {
  test.describe(`page ${p.path}`, () => {
    test('renders, has a title and one h1', async ({ page }) => {
      await page.goto(p.path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.h1);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page).toHaveTitle(p.title);
    });

    test('has no WCAG 2.2 A/AA axe violations (incl. colour contrast)', async ({ page }) => {
      await page.goto(p.path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAxeViolations(page);
    });

    test('reflows without horizontal scrolling', async ({ page }) => {
      await page.goto(p.path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  });
}

test('WCAG 1.4.10 reflow: no horizontal scrolling at 320 CSS px on any page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const p of [...PAGES, { path: '/design-system' }]) {
    await page.goto(p.path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});

test('skip link is first in tab order, becomes visible on focus and moves focus to main', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', WEBKIT_LINK_TAB_REASON);
  await page.goto('/privacy');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await expect(page.locator('#main')).toBeFocused();
});

test('keyboard navigation: activating a nav link moves focus to the new h1', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', WEBKIT_LINK_TAB_REASON);
  await page.goto('/');
  const privacy = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Privacy' });
  await tabTo(page, privacy);
  await page.keyboard.press('Enter');
  const h1 = page.getByRole('heading', { level: 1, name: 'Privacy' });
  await expect(h1).toBeFocused();
  await expect(privacy).toHaveAttribute('aria-current', 'page');
});

test('pointer navigation announces the new page in the live region', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My resumes' }).click();
  await expect(page.getByTestId('route-announcer')).toHaveText('My resumes · ProgressMiles');
});

test('keyboard focus shows a visible indicator of at least 2px (WCAG 2.4.7 / 2.4.13)', async ({ page }) => {
  await page.goto('/design-system');
  const button = page.getByRole('button', { name: 'Primary', exact: true });
  await tabTo(page, button);
  const style = await button.evaluate((el) => {
    const s = getComputedStyle(el);
    return { width: s.outlineWidth, style: s.outlineStyle };
  });
  expect(style.style).toBe('solid');
  expect(parseFloat(style.width)).toBeGreaterThanOrEqual(2);
});

test('production bundle respects reduced motion preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/design-system');
  const duration = await page
    .locator('.animate-pulse')
    .first()
    .evaluate((el) => getComputedStyle(el).animationDuration);
  expect(parseFloat(duration)).toBeLessThan(0.05);
});

test('home offers creation and file import without opening the tour', async ({ page }) => {
  await page.goto('/');
  const create = page.getByRole('button', { name: 'Create resume', exact: true });
  await expect(create).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await create.click();
  await expect(page.getByRole('dialog', { name: 'Create a resume' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(create).toBeFocused();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: /Import a resume/ }).click(),
  ]);
  await chooser.setFiles([]);
});

test('Studio samples and template previews', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Next template' }).click();
  await page.getByRole('button', { name: 'Open full resume preview' }).click();
  await expect(page.getByRole('dialog', { name: 'Creative' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByLabel('Sample job description').selectOption({ label: 'Data analyst' });
  await expect(page.getByText('Power BI', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Templates', exact: true }).click();
  await expect(page.locator('#gallery')).toBeInViewport();
  await expect(page.locator('#gallery button')).toHaveCount(6);
});
