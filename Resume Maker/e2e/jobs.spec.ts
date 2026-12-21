import { employers } from '../apps/web/src/features/jobs/employers.ts';
import { test, expect } from './fixtures.ts';
import { expectNoAxeViolations, expectNoHorizontalOverflow } from './helpers.ts';
const destinations = employers.map((company) => company.url);

test('career links filter locally and open only the selected employer without a referrer', async ({
  page,
  context,
  baseURL,
  isMobile,
}) => {
  const originalLinks = [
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
  const ibm = originalLinks[9];
  expect(destinations).toEqual(expect.arrayContaining(originalLinks));
  expect(destinations.length).toBeGreaterThanOrEqual(80);
  expect(new Set(destinations).size).toBe(destinations.length);
  expect(destinations.every((url) => new URL(url).protocol === 'https:')).toBe(true);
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
  await expect(links).toHaveCount(destinations.length);
  expect(
    await links.evaluateAll((nodes) =>
      nodes.map((a) => [
        a.getAttribute('href'),
        a.getAttribute('rel'),
        a.getAttribute('target'),
        a.getAttribute('referrerpolicy'),
      ]),
    ),
  ).toEqual(destinations.map((url) => [url, 'noopener noreferrer', '_blank', 'no-referrer']));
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
  await directory.getByRole('button', { name: 'Show all companies' }).click();
  await expect(links).toHaveCount(destinations.length);
  await expect(strip).toHaveCount(0);
  await directory.getByRole('button', { name: 'Collapse directory' }).click();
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
  await expect(links).toHaveCount(destinations.length);
  await expect(page.getByLabel('Role', { exact: true })).toHaveValue('Private example');
});

test('career links stay still and fully listed when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/jobs');
  const directory = page.getByRole('region', { name: 'Company career sites' });
  await expect(directory.getByRole('link')).toHaveCount(destinations.length);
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

test('India listings filter locally, hide expired posts and recover from a failed refresh', async ({
  page,
  baseURL,
}) => {
  const now = Date.now();
  const link = 'https://himalayas.app/companies/example/jobs/analyst?utm_source=api';
  const opening = {
    title: 'Data analyst',
    name: 'Example',
    posted: now - 10000,
    expires: now + 86400000,
    link,
    levels: ['Entry-level'],
    tags: ['SQL'],
    type: 'Full Time',
    excerpt: 'Remote in Hyderabad',
  };
  const jobs = [
    opening,
    ...Array.from({ length: 8 }, (_, i) => ({
      ...opening,
      title: 'Senior engineer ' + i,
      name: 'Engineering company with a very long official corporate name',
      link: link.replace('analyst', 'senior-' + i),
      levels: ['Senior'],
    })),
    { ...opening, expires: now - 1000, title: 'Expired', link: link.replace('analyst', 'expired') },
  ];
  let fail = false;
  const requests: string[] = [];
  await page.route('**/jobs/openings-v2.json*', async (route) => {
    requests.push(route.request().url());
    if (fail) return route.fulfill({ status: 503, body: '' });
    return route.fulfill({ json: { version: 2, updated: now, partial: false, jobs } });
  });
  await page.goto('/jobs');
  const listings = page.getByRole('region', { name: 'Remote job listings' });
  const cards = listings.getByRole('article');
  await expect(cards).toHaveCount(8);
  await listings.getByRole('button', { name: 'Show more jobs' }).click();
  await expect(cards).toHaveCount(9);
  await expect(listings.getByText('Expired', { exact: true })).toHaveCount(0);
  await listings.getByRole('combobox', { name: 'Company', exact: true }).selectOption({ label: 'Example' });
  await expect(cards).toHaveCount(1);
  await page.getByRole('textbox', { name: 'Role', exact: true }).fill('SQL');
  await page.getByRole('combobox', { name: 'Experience' }).selectOption('Fresher');
  await page.getByRole('button', { name: 'Search Jobs' }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.getByRole('link')).toHaveAttribute('href', link);
  await expect(cards.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer');
  await expectNoAxeViolations(page);
  expect(requests).toEqual([new URL('/jobs/openings-v2.json', baseURL).href]);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(cards).toHaveCount(8);
  await page.setViewportSize({ width: 320, height: 700 });
  await expectNoHorizontalOverflow(page);
  fail = true;
  await listings.getByRole('button', { name: 'Refresh listings' }).click();
  await expect(listings.getByText(/Listings are unavailable/)).toBeVisible();
  fail = false;
  await listings.getByRole('button', { name: 'Refresh listings' }).click();
  await expect(cards).toHaveCount(8);
});

test('Data Scientist and a pasted description rank titles first and preserve the location filter', async ({ page }) => {
  const now = Date.now();
  const jobs = ['Machine Learning Engineer', 'Water Quality Scientist', 'Senior Data Scientist', 'Data Scientist'].map(
    (title, i) => ({
      title,
      name: 'Example Team',
      posted: now - 10000 - i,
      expires: now + 86400000,
      link: 'https://himalayas.app/companies/example/jobs/opening-' + i + '?utm_source=api',
      levels: ['Mid-level'],
      tags: [],
      skills: i === 1 ? [] : ['Python', 'SQL'],
      excerpt: i === 1 ? 'Gather environmental data' : '',
    }),
  );
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.route('**/jobs/openings-v2.json', (route) =>
    route.fulfill({ json: { version: 2, updated: now, partial: false, jobs } }),
  );
  await page.goto('/jobs');
  const listings = page.getByRole('region', { name: 'Remote job listings' });
  const cards = listings.getByRole('article');
  await expect(cards).toHaveCount(4);
  const role = page.getByRole('textbox', { name: 'Role', exact: true });
  const submit = page.getByRole('button', { name: 'Search Jobs' });
  await role.fill('Data Scientist');
  await submit.click();
  await expect(cards).toHaveCount(3);
  await expect(cards.first().getByRole('heading')).toHaveText('Data Scientist');
  await expect(cards.last()).toContainText('Related role');
  const titles = listings.getByRole('checkbox', { name: 'Title matches only (2)' });
  await titles.check();
  await expect(cards).toHaveCount(2);
  await titles.uncheck();
  await expect(cards).toHaveCount(3);
  await expect(listings.getByRole('combobox', { name: 'Sort by' })).toHaveValue('relevance');
  await page.getByRole('textbox', { name: 'Location', exact: true }).fill('Hyderabad');
  await submit.click();
  await expect(cards).toHaveCount(0);
  await listings.getByRole('button', { name: 'Show 3 across India' }).click();
  await expect(cards).toHaveCount(3);
  await expect(role).toHaveValue('Data Scientist');
  await role.clear();
  await page.getByText('Paste a job description', { exact: true }).click();
  const jd = page.getByRole('textbox', { name: 'Job description', exact: true });
  await jd.fill(
    'Hiring a Data Scientist at PrivateExample with 3 years of experience.\nBuild models using Python and SQL.',
  );
  await submit.click();
  await expect(cards.first().getByRole('heading')).toHaveText(/Data Scientist/);
  await expect(cards.first()).toContainText('Python');
  await expect(listings.getByText('Water Quality Scientist')).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  expect(requests.some((url) => /PrivateExample|scientist|Hyderabad/i.test(url))).toBe(false);
  expect(requests.filter((url) => url.includes('openings-v2.json'))).toHaveLength(1);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(jd).toHaveValue('');
  await expect(cards).toHaveCount(4);
});

test('a saved resume changes results immediately, including when the target role is blank', async ({ page }) => {
  const now = Date.now();
  const jobs = ['Recruiter', 'Data Scientist', 'Senior Data Scientist', 'Backend Developer'].map((title, i) => ({
    title,
    name: 'Example Team',
    posted: now - 10000 - i,
    expires: now + 86400000,
    link: 'https://himalayas.app/companies/example/jobs/opening-' + i + '?utm_source=api',
    levels: ['Mid-level'],
    tags: [],
    skills: i === 2 ? ['Python', 'SQL'] : i === 3 ? ['SQL'] : [],
    excerpt: 'Remote in India',
  }));
  const requests: string[] = [];
  await page.route('**/jobs/openings-v2.json*', async (route) => {
    requests.push(route.request().url());
    return route.fulfill({ json: { version: 2, updated: now, partial: false, jobs } });
  });
  for (const [name, headline] of [
    ['Research sample', 'Data Scientist | Python and SQL'],
    ['Hiring sample', 'Recruiter'],
  ] as const) {
    await page.goto('/resumes');
    await page.getByRole('button', { name: 'Create resume' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Create a resume' });
    await dialog.getByRole('textbox', { name: /Resume name/ }).fill(name);
    await dialog.getByRole('button', { name: 'Create resume' }).click();
    await page.getByRole('textbox', { name: /^Headline/ }).fill(headline);
    await expect(page.getByTestId('save-status')).toHaveText(/^Saved/);
  }
  await page.goto('/jobs');
  const cards = page.getByRole('region', { name: 'Remote job listings' }).getByRole('article');
  await expect(cards).toHaveCount(4);
  const role = page.getByLabel('Role', { exact: true });
  await role.fill('Backend Developer');
  await page.getByRole('button', { name: 'Search Jobs' }).click();
  const useResume = page.getByRole('checkbox', { name: 'Use an existing resume' });
  await useResume.check();
  const picker = page.getByRole('combobox', { name: 'Resume', exact: true });
  await picker.selectOption({ label: 'Research sample' });
  await expect(role).toHaveValue('Data Scientist');
  await expect(cards).toHaveCount(2);
  await expect(cards.first().getByRole('heading')).toHaveText('Senior Data Scientist');
  await expect(cards.first()).toContainText('Skills in common');
  await page.getByRole('button', { name: 'Search by skills only' }).click();
  await expect(cards.last().getByRole('heading')).toHaveText('Backend Developer');
  await page.getByRole('button', { name: 'Restore resume role' }).click();
  await expect(role).toHaveValue('Data Scientist');
  await picker.selectOption({ label: 'Hiring sample' });
  await expect(cards).toHaveCount(1);
  await expect(cards.first().getByRole('heading')).toHaveText('Recruiter');
  await useResume.uncheck();
  await expect(role).toHaveValue('Backend Developer');
  await expect(cards.first().getByRole('heading')).toHaveText('Backend Developer');
  expect(requests).toHaveLength(1);
  await useResume.check();
  await picker.selectOption({ label: 'Research sample' });
  await page.getByRole('tab', { name: 'Recommended' }).click();
  await expect(cards).toHaveCount(2);
  await expect(cards.first().getByRole('heading')).toHaveText('Senior Data Scientist');
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
  expect(requests.every((url) => url.endsWith('/jobs/openings-v2.json'))).toBe(true);
});
