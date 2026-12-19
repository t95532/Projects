import { test, expect } from './fixtures.ts';
import { expectNoAxeViolations, expectNoHorizontalOverflow } from './helpers.ts';

test('career links filter locally and open only the selected employer without a referrer', async ({
  page,
  context,
  baseURL,
  isMobile,
}) => {
  const destinations = [
    'https://www.accenture.com/in-en/careers/jobsearch',
    'https://careers.adobe.com/us/en/search-results',
    'https://careers.astrazeneca.com/search-jobs/jobs-in-india',
    'https://www.bosch.in/careers/job-offers/',
    'https://jobs.citi.com/location/india/6502/1269750/2/2',
    'https://careers.cognizant.com/india-en/jobs/',
    'https://southasiacareers.deloitte.com/go/Deloitte-India/718244/',
    'https://www.ey.com/en_in/careers/job-search',
    'https://apply.hp.com/careers',
    'https://www.ibm.com/in-en/careers/search',
    'https://careers.microsoft.com/v2/global/en/locations/india.html',
    'https://careers.wipro.com/go/India/9649255/',
  ];
  const ibm = destinations[9];
  const external: string[] = [];
  await context.route('**/*', async (route) => {
    const req = route.request();
    if (new URL(req.url()).origin === new URL(baseURL!).origin) return route.continue();
    external.push(req.url());
    expect(req.headers()['referer']).toBeUndefined();
    await route.fulfill({ contentType: 'text/html', body: '<title>Mock employer</title>' });
  });
  await page.goto('/jobs');
  const directory = page.getByRole('region', { name: 'Company career sites' });
  const links = directory.getByRole('link');
  // The scrolling strip repeats its run for a seamless loop; the copy is hidden from assistive tech.
  await expect(links).toHaveCount(12);
  for (const [index, url] of destinations.entries()) {
    await expect(links.nth(index)).toHaveAttribute('href', url);
    await expect(links.nth(index)).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(links.nth(index)).toHaveAttribute('target', '_blank');
  }
  await expect(directory.locator('a[href="' + ibm + '"]')).toHaveCount(3);
  // The strip moves by itself, stops under the pointer and can be dragged either way without opening a link.
  const strip = directory.locator('.career-ticker-mask');
  const offset = () => strip.evaluate((el) => el.scrollLeft);
  const start = await offset();
  await expect.poll(offset).not.toBe(start);
  const run = await strip.evaluate((el) => el.scrollWidth / 2);
  const moved = (from: number, to: number) => Math.round((((from - to) % run) + run) % run);
  // Mouse drag is for desktops and tablets. Phones swipe natively, and Playwright's emulated iPhone maps mouse
  // input differently (wrong distance, spurious selection), so it is not a meaningful check there.
  if (!isMobile) {
    const box = await strip.boundingBox();
    const [x, y] = [box!.x + box!.width / 2, box!.y + box!.height / 2];
    await page.mouse.move(x, y);
    const held = await offset();
    await page.mouse.down();
    await page.mouse.move(x + 150, y, { steps: 6 });
    await page.mouse.up();
    const dragged = await offset();
    expect(Math.abs(moved(held, dragged) - 150)).toBeLessThanOrEqual(1);
    await page.mouse.down();
    await page.mouse.move(x - 100, y, { steps: 6 });
    await page.mouse.up();
    expect(Math.abs(moved(await offset(), dragged) - 250)).toBeLessThanOrEqual(1);
    expect(external).toEqual([]);
  }
  const search = directory.getByRole('textbox', { name: 'Find a company' });
  await search.fill('unknown');
  await expect(directory.getByRole('status')).toContainText('No company found');
  await expect(links).toHaveCount(0);
  await search.fill('  iBm ');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAccessibleName('IBM Careers (opens in a new tab)');
  await expectNoAxeViolations(page);
  await page.getByLabel('Role', { exact: true }).fill('Private example');
  expect(external).toEqual([]);
  const popup = context.waitForEvent('page');
  await links.press('Enter');
  const employer = await popup;
  await expect(employer).toHaveTitle('Mock employer');
  expect(external).toEqual([ibm]);
  expect(await employer.evaluate(() => window.opener === null)).toBe(true);
  await employer.close();
  await search.clear();
  await expect(links).toHaveCount(12);
  await expect(page.getByLabel('Role', { exact: true })).toHaveValue('Private example');
});

test('career links stay still and fully listed when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/jobs');
  const directory = page.getByRole('region', { name: 'Company career sites' });
  await expect(directory.getByRole('link')).toHaveCount(12);
  await expect(directory.locator('.career-ticker')).toBeHidden();
  await expectNoAxeViolations(page);
});

test('Careers precedes Privacy and supports reload, optional searches and keyboard tabs', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link')).toHaveText([
    'Home',
    'Templates',
    'My resumes',
    'My profile',
    'Careers',
    'Privacy',
  ]);
  const jobs = nav.getByRole('link', { name: 'Careers', exact: true });
  const privacy = nav.getByRole('link', { name: 'Privacy' });
  await expect(jobs.locator('svg[aria-hidden="true"]')).toBeVisible();
  if (browserName !== 'webkit') {
    await nav.getByRole('link', { name: 'My profile' }).focus();
    await page.keyboard.press('Tab');
    await expect(jobs).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(privacy).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(jobs).toBeFocused();
  }
  await jobs.press('Enter');
  await expect(page).toHaveURL(/\/jobs$/);
  await page.reload();
  await expect(jobs).toHaveAttribute('aria-current', 'page');
  await expect(privacy).not.toHaveAttribute('aria-current', 'page');
  await expectNoHorizontalOverflow(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Find your next opportunity');
  // JD-UAT-001: the Firefox crash starts on focus, even before the first keystroke.
  const role = page.getByRole('textbox', { name: 'Role', exact: true });
  await role.focus();
  await expect(role).toBeFocused();
  await expectNoAxeViolations(page);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('textbox', { name: 'Location', exact: true })).toBeFocused();
  const search = page.getByRole('button', { name: 'Search Jobs' });
  await search.click();
  await expect(page.getByText('Search: All opportunities')).toBeVisible();
  for (const [name, value] of [
    ['Role', 'Analyst'],
    ['Location', 'Hyderabad'],
    ['Experience', 'Fresher'],
  ] as const) {
    await page.getByRole('button', { name: 'Clear filters' }).click();
    if (name === 'Experience') await page.getByRole('combobox', { name }).selectOption(value);
    else await page.getByLabel(name, { exact: true }).fill(value);
    await search.click();
    await expect(page.getByText('Search: ' + value)).toBeVisible();
  }
  await expectNoAxeViolations(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await expectNoHorizontalOverflow(page);
  await page.getByRole('tab', { name: 'Discover Jobs' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Recommended' })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Create or import a resume' })).toBeVisible();
});
