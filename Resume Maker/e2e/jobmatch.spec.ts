/**
 * Job match in real browsers (Phase 6 M2): paste a job ad, see which of its skills the resume shows and which are
 * missing, with honest advice. The ad is never stored.
 */
import { expect, test } from '@playwright/test';
import { dismissNotifications, expectNoAxeViolations } from './helpers.ts';

test.use({ viewport: { width: 1366, height: 900 } });

const AD = `Requirements:
- Strong Java skills
- Experience with Kubernetes
Nice to have
- AWS is a plus`;

test('found and missing skills from a pasted job ad; the ad is not saved', async ({ page, browserName }) => {
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('Job match test');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
  await page.getByRole('textbox', { name: /Headline/ }).fill('Java developer');

  const panel = page.getByRole('region', { name: 'Job match' });
  await panel.getByRole('textbox', { name: 'Job ad' }).fill(AD);
  await expect(panel.getByRole('heading', { name: '1 of 3 skills in the ad are shown in your resume' })).toBeVisible();
  const missing = panel.getByRole('heading', { name: 'Not found in your resume' }).locator('..');
  await expect(missing.getByText('Kubernetes')).toBeVisible();
  await expect(missing.getByText('AWS')).toBeVisible();
  await expect(missing.getByText(/Never add skills you don’t have/)).toBeVisible();
  if (browserName !== 'firefox') await expectNoAxeViolations(page); // R11 (Firefox axe crash on the editor)

  // Not stored: after a reload the ad field is empty.
  await expect(page.getByRole('textbox', { name: 'Job ad' })).toHaveValue(AD);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Job match' }).getByRole('textbox', { name: 'Job ad' })).toHaveValue(
    '',
  );
});
