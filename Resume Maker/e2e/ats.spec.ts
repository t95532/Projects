/**
 * ATS check in real browsers (Phase 6): explained formatting checks, and the read-back test on the real PDF
 * (generated in the browser, text extracted with pdf.js). No overall score is ever shown.
 */
import { expect, test, type Page } from './fixtures.ts';
import { dismissNotifications, expectNoAxeViolations } from './helpers.ts';

test.use({ viewport: { width: 1366, height: 900 } });
test.describe.configure({ timeout: 90_000 }); // the read-back creates a real PDF

async function newResume(page: Page) {
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('ATS test');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  await dismissNotifications(page);
  await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
  await page.getByRole('textbox', { name: /^Email/ }).fill('asha@example.com');
  await page.getByRole('textbox', { name: /^Phone/ }).fill('+91 98765 43210');
}

test('read-back test on the real PDF: text, order, headings and contact details', async ({ page }) => {
  await newResume(page);
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  const ats = page.getByRole('region', { name: 'ATS check' });
  await expect(ats.getByText(/no overall score/)).toBeVisible();
  // Screen readers announce only changes inside a live region that already exists.
  const announced = await ats.locator('[aria-live="polite"]').first().elementHandle();
  expect(await announced?.textContent()).toBe('');
  await ats.getByRole('button', { name: 'Check now' }).click();
  const results = ats.getByRole('list', { name: 'Read-back results' });
  await expect(results).toBeVisible({ timeout: 60_000 });
  expect(await announced?.textContent()).toBe('Read-back test finished: 4 of 4 checks OK.');
  await expect(results.getByText(/Text recovered from the PDF \(\d+ of \d+ lines\)/)).toBeVisible();
  await expect(results.getByText('OK:')).toHaveCount(4);
  await expect(results.getByText(/Email and phone found as written/)).toBeVisible();
  // Nothing anywhere claims a single ATS score.
  await expect(page.getByText(/ATS score\s*:?\s*\d/i)).toHaveCount(0);
});

test('platform notes: sourced facts and a check of the real PDF and DOCX files', async ({ page }) => {
  await newResume(page);
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  const ats = page.getByRole('region', { name: 'ATS check' });
  await ats.getByRole('button', { name: /Application system/ }).click();
  await page.getByRole('option', { name: 'Greenhouse', exact: true }).click();
  await expect(ats.getByText('Resumes larger than 2.5 MB cannot be parsed.')).toBeVisible();
  await expect(ats.getByRole('link', { name: /Greenhouse Support: Supported formats/ })).toHaveAttribute(
    'href',
    'https://support.greenhouse.io/hc/en-us/articles/360052218132',
  );
  await ats.getByRole('button', { name: 'Check my files for Greenhouse' }).click();
  const results = ats.getByRole('list', { name: 'File check for Greenhouse' });
  await expect(results.getByText(/^OK:/)).toHaveCount(2, { timeout: 60_000 });
  await expect(results.getByText(/PDF is accepted, and your file \(\d+ KB\) is under the 2.5 MB limit/)).toBeVisible();

  // An unverified system shows no facts.
  await ats.getByRole('button', { name: /Application system/ }).click();
  await page.getByRole('option', { name: 'Workday (not verified)' }).click();
  await expect(ats.getByText(/could not find Workday’s own documentation/)).toBeVisible();
  await expect(ats.getByRole('button', { name: /Check my files/ })).toHaveCount(0);
});

test('a two-column template is flagged as a risk, with why and how to fix', async ({ page, browserName }) => {
  await newResume(page);
  await page.getByRole('tab', { name: 'Design', exact: true }).click();
  await page.getByRole('region', { name: 'Design' }).getByRole('button', { name: 'Choose a template…' }).click();
  const gallery = page.getByRole('dialog', { name: 'Choose a template' });
  await gallery.getByText('Professional Two-Column', { exact: true }).click();
  await gallery.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  const ats = page.getByRole('region', { name: 'ATS check' });
  await expect(ats.getByText('Two-column layout')).toBeVisible();
  await expect(ats.getByText(/choose an ATS-safe template/)).toBeVisible();
  if (browserName !== 'firefox') await expectNoAxeViolations(page); // R11 (Firefox axe crash on the editor)
});
