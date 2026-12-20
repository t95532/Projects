/** Master profile in real browsers: create, persist, start a resume from it, accessibility, reflow. */
import { expect, test } from './fixtures.ts';
import { expectNoAxeViolations, expectNoHorizontalOverflow } from './helpers.ts';

const FIREFOX_AXE_CRASH = 'R11: Firefox content process crashes while axe-core runs on the editor (cause not isolated)';

test('fill in My profile once, then start a resume from it', async ({ page }) => {
  await page.goto('/profile');
  await expect(page.getByRole('heading', { level: 1, name: 'My profile' })).toBeVisible();
  await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
  await page.getByRole('textbox', { name: /^Email/ }).fill('asha@example.com');
  const card = page.getByRole('complementary', { name: 'Profile preview' });
  await expect(card.getByText('Asha Rao')).toBeVisible();
  await expect(card.getByText('asha@example.com')).toBeVisible();
  await expect(page.getByRole('tablist', { name: 'Resume studio' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Work Experience' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add section' })).toHaveCount(0);
  await expect(page.getByTestId('save-status')).toHaveText(/^Saved/);

  await page.reload();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Asha Rao');

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My resumes' }).click();
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await expect(dialog.getByRole('checkbox', { name: 'Copy my details from My profile' })).toBeChecked();
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('Analyst – Flipkart');
  await dialog.getByRole('button', { name: 'Create resume' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Analyst – Flipkart' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Asha Rao');
  await expect(page.getByRole('textbox', { name: /^Email/ })).toHaveValue('asha@example.com');
  await expect(page.getByRole('region', { name: 'Work Experience' })).toBeVisible();
});

test('My profile has no axe violations', async ({ page, browserName }) => {
  test.fixme(browserName === 'firefox', FIREFOX_AXE_CRASH);
  await page.goto('/profile');
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await expectNoAxeViolations(page);
});

test('My profile reflows at 320 CSS px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/profile');
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
