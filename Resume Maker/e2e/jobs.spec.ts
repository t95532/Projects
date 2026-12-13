import { test, expect } from './fixtures.ts';
import { expectNoAxeViolations, expectNoHorizontalOverflow } from './helpers.ts';

test('Jobs precedes Privacy and supports reload, optional searches and keyboard tabs', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link')).toHaveText(['Home', 'My resumes', 'My profile', 'Jobs', 'Privacy']);
  const jobs = nav.getByRole('link', { name: 'Jobs', exact: true });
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
