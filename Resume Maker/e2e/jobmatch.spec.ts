/**
 * Job match in real browsers (Phase 6 M2): paste a job ad, see which of its skills the resume shows and which are
 * missing, with honest advice. The ad is never stored.
 */
import { expect, test } from './fixtures.ts';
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

  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  await page.getByRole('button', { name: 'Jump to Job match' }).click();
  await expect(page.getByRole('textbox', { name: 'Job ad' })).toBeFocused();
  const panel = page.getByRole('region', { name: 'Job match' });
  await panel.getByRole('textbox', { name: 'Job ad' }).fill(AD);
  await expect(panel.getByRole('heading', { name: '1 of 3 skills in the ad are shown in your resume' })).toBeVisible();
  const missing = panel.getByRole('heading', { name: 'Not found in your resume' }).locator('..');
  await expect(missing.getByText('Kubernetes')).toBeVisible();
  await expect(missing.getByText('AWS')).toBeVisible();
  await expect(missing.getByText(/Never add skills you don’t have/)).toBeVisible();
  if (browserName !== 'firefox') await expectNoAxeViolations(page); // R11 (Firefox axe crash on the editor)

  await page.getByRole('tab', { name: 'Content', exact: true }).click();
  await expect(page.getByRole('textbox', { name: /Headline/ })).toHaveValue('Java developer');
  await page.getByRole('tab', { name: 'Design', exact: true }).click();
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  // Not stored: after a reload the ad field is empty.
  await expect(page.getByRole('textbox', { name: 'Job ad' })).toHaveValue(AD);
  await page.reload();
  await page.getByRole('tab', { name: 'Review', exact: true }).click();

  await expect(page.getByRole('region', { name: 'Job match' }).getByRole('textbox', { name: 'Job ad' })).toHaveValue(
    '',
  );
});

test('tailor a separate copy, dismiss gaps and confirm skills without changing the original', async ({ page }) => {
  await page.goto('/resumes');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const field = (name: string) => page.getByRole('textbox', { name, exact: true });
  const review = page.getByRole('tab', { name: 'Review', exact: true });
  await button('Create resume').first().click();
  await page
    .getByRole('dialog')
    .getByRole('textbox', { name: /Resume name/ })
    .fill('Base resume');
  await page.getByRole('dialog').getByRole('button', { name: 'Create resume' }).click();
  await expect(review).toBeVisible();
  await dismissNotifications(page);
  const original = page.url();
  await review.click();
  const ad = 'Requirements\n- Python\n- PySpark\n- MLflow\nPreferred\n- Azure';
  await field('Job ad').fill(ad);
  const coverage = page.getByRole('progressbar', { name: 'Recognised skills covered' });
  await expect(coverage).toHaveAttribute('value', '0');
  await button('Create tailored copy').click();
  await field('Copy name').fill('Data role version');
  await button('Create and open').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Data role version' })).toBeVisible();
  await expect(field('Job ad')).toHaveValue(ad);
  expect(page.url()).not.toBe(original);
  await page.getByRole('combobox', { name: 'Skill to highlight' }).selectOption('Python');
  await expect(page.getByText(/Built .* using Python to solve/)).toBeVisible();
  await button('Dismiss Azure').click();
  await expect(button('Add Azure')).toHaveCount(0);
  await expect(coverage).toHaveAttribute('value', '0');
  await button('Restore dismissed skills').click();
  await button('Add PySpark').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(coverage).toHaveAttribute('value', '0');
  await button('Add PySpark').click();
  await button('Confirm skill').click();
  await expect(coverage).toHaveAttribute('value', '25');
  await button('Undo: Add PySpark').click();
  await expect(coverage).toHaveAttribute('value', '0');
  await button('Redo: Add PySpark').click();
  await button('Go to section Professional Summary').click();
  await expect(field('Summary')).toBeFocused();
  await field('Summary').fill('Built a reporting service using Python.');
  await review.click();
  await expect(coverage).toHaveAttribute('value', '50');
  await expect(page.getByTestId('save-status')).toHaveText(/^Saved/);
  await page.reload();
  await review.click();
  await expect(field('Job ad')).toHaveValue('');
  await page.getByRole('tab', { name: 'Content', exact: true }).click();
  await expect(field('Skills')).toHaveValue('PySpark');
  await page.goto(original);
  await expect(field('Summary')).toHaveValue('');
  await expect(field('Skills')).toHaveCount(0);
});

test('job file imports text, keeps the ad on a failed upload and clears it on request', async ({ page }) => {
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create resume' }).click();
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  await dismissNotifications(page);
  const ad = page.getByRole('textbox', { name: 'Job ad', exact: true });
  const choose = async (button: string, name: string, text: string) => {
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: button, exact: true }).click();
    await (await chooser).setFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text) });
  };
  await choose('Load job file', 'ad.txt', AD);
  await expect(ad).toHaveValue(AD);
  await choose('Replace with file', 'empty.txt', '  ');
  await expect(page.getByText(/No readable text found/)).toBeVisible();
  await expect(ad).toHaveValue(AD);
  await page.getByRole('button', { name: 'Clear ad' }).click();
  await expect(ad).toHaveValue('');
});
