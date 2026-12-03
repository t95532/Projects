/**
 * Real-browser tests for forms, validation, dialogs, menus, notifications and focus management,
 * driven by keyboard where the behaviour is keyboard-specific.
 */
import { expect, test } from '@playwright/test';
import { expectNoAxeViolations, expectNoHorizontalOverflow, tabTo } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await page.goto('/design-system');
  await expect(page.getByRole('heading', { level: 1, name: 'Design system' })).toBeVisible();
});

/**
 * Known issue R11 (docs/SYSTEM_ARCHITECTURE.md): Firefox's content process crashes while axe-core computes
 * the accessible name of the React Aria Select trigger. Scans on pages containing a Select are marked
 * fixme in Firefox only; they run in Chromium and WebKit, and functional tests still run in Firefox.
 */
const FIREFOX_AXE_SELECT_CRASH = 'R11: Firefox crashes in axe-core accessible-name computation on the Select trigger';

test('design-system page has no horizontal overflow', async ({ page }) => {
  await expectNoHorizontalOverflow(page);
});

test('design-system page has no axe violations', async ({ page, browserName }) => {
  test.fixme(browserName === 'firefox', FIREFOX_AXE_SELECT_CRASH);
  await expectNoAxeViolations(page);
});

test.describe('form validation (keyboard only)', () => {
  test('submitting empty shows all errors, focuses the first invalid field, and is accessible', async ({ page }) => {
    const save = page.getByRole('button', { name: 'Save example' });
    await tabTo(page, save);
    await page.keyboard.press('Enter');

    const name = page.getByRole('textbox', { name: /Full name/ });
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    for (const msg of [
      'Enter your full name.',
      'Enter your email.',
      'Choose an experience level.',
      'Confirm to continue.',
    ]) {
      await expect(page.getByText(msg)).toBeVisible();
    }
    await expect(name).toHaveAccessibleDescription(/Enter your full name\./);
  });

  test('the form error state has no axe violations', async ({ page, browserName }) => {
    test.fixme(browserName === 'firefox', FIREFOX_AXE_SELECT_CRASH);
    await page.getByRole('button', { name: 'Save example' }).click();
    await expect(page.getByText('Enter your full name.')).toBeVisible();
    await expectNoAxeViolations(page, 'form');
  });

  test('a malformed email gets a specific message', async ({ page }) => {
    await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
    await page.getByRole('textbox', { name: /Email/ }).fill('asha-at-example');
    await page.getByRole('button', { name: 'Save example' }).click();
    await expect(page.getByText('Enter an email like name@example.com.')).toBeVisible();
  });

  test('completing the form by keyboard submits it, shows a pending state, then a success notification', async ({
    page,
  }) => {
    const name = page.getByRole('textbox', { name: /Full name/ });
    await tabTo(page, name);
    await page.keyboard.type('Asha Rao');
    await page.keyboard.press('Tab');
    await page.keyboard.type('asha@example.com');

    const level = page.getByRole('button', { name: /Experience level/ });
    await tabTo(page, level);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(level).toContainText(/Fresh graduate|Student/);

    const consent = page.getByRole('checkbox', { name: /I confirm/ });
    await tabTo(page, consent);
    await page.keyboard.press('Space');
    await expect(consent).toBeChecked();

    const save = page.getByRole('button', { name: 'Save example' });
    await tabTo(page, save);
    await page.keyboard.press('Enter');
    await expect(save.getByRole('progressbar', { name: 'Working…' })).toBeVisible();

    const toasts = page.getByRole('region', { name: /Notifications/ });
    await expect(toasts.getByText('Example saved')).toBeVisible();
    await expect(page.getByText('Enter your full name.')).toHaveCount(0);
  });

  test('a failed save shows a persistent error notification that can be dismissed', async ({ page }) => {
    await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
    await page.getByRole('textbox', { name: /Email/ }).fill('asha@example.com');
    await page.getByRole('button', { name: /Experience level/ }).click();
    await page.getByRole('option', { name: 'Student' }).click();
    // Click the visible labels, as a user would (the native inputs are visually hidden by React Aria).
    await page.getByText('I confirm these details are accurate').click();
    await expect(page.getByRole('checkbox', { name: /I confirm/ })).toBeChecked();
    await page.getByText('Simulate a save failure').click();
    await expect(page.getByRole('switch', { name: /Simulate a save failure/ })).toBeChecked();
    await page.getByRole('button', { name: 'Save example' }).click();

    const toasts = page.getByRole('region', { name: /Notifications/ });
    await expect(toasts.getByText('Could not save the example')).toBeVisible();
    await page.waitForTimeout(9000); // longer than the 8 s auto-dismiss used for success toasts
    await expect(toasts.getByText('Could not save the example')).toBeVisible();
    await toasts.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(toasts.getByText('Could not save the example')).toHaveCount(0);
  });

  test('combobox filters options as the user types', async ({ page }) => {
    const country = page.getByRole('combobox', { name: /Country/ });
    await country.click();
    await page.keyboard.type('ind');
    await expect(page.getByRole('option', { name: 'India' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Germany' })).toHaveCount(0);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(country).toHaveValue('India');
  });
});

test.describe('dialogs (keyboard only)', () => {
  test('modal dialog traps focus, closes with Escape and restores focus to the trigger', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Open information dialog' });
    await tabTo(page, trigger);
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'About templates' });
    await expect(dialog).toBeVisible();
    await expectNoAxeViolations(page);

    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('menu → confirm delete: Cancel is focused first; confirming deletes and notifies', async ({ page }) => {
    const item = 'Data Analyst – Flipkart';
    const menuButton = page.getByRole('button', { name: `Actions for ${item}` });
    await tabTo(page, menuButton);
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await page.getByRole('menuitem', { name: 'Delete…' }).focus();
    await page.keyboard.press('Enter');

    const confirm = page.getByRole('alertdialog', { name: 'Delete this example?' });
    await expect(confirm).toBeVisible();
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await expectNoAxeViolations(page);

    await page.keyboard.press('Tab');
    await expect(confirm.getByRole('button', { name: 'Delete' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(confirm).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Example items' }).getByText(item)).toHaveCount(0);
    await expect(page.getByRole('region', { name: /Notifications/ }).getByText(`Deleted “${item}”`)).toBeVisible();
  });

  test('cancelling the confirmation keeps the item', async ({ page }) => {
    const item = 'Backend Engineer – Infosys';
    await page.getByRole('button', { name: `Actions for ${item}` }).click();
    await page.getByRole('menuitem', { name: 'Delete…' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Example items' }).getByText(item)).toBeVisible();
  });
});

test('tabs switch with arrow keys', async ({ page }) => {
  const tabs = page.getByRole('tablist', { name: 'Example tabs' });
  await tabTo(page, tabs.getByRole('tab', { name: 'PDF' }));
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Word' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toContainText('editable .docx');
});

test('tooltip appears on keyboard focus and closes with Escape (WCAG 1.4.13)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Tooltips are hover/focus affordances; touch devices rely on visible labels instead');
  const btn = page.getByRole('button', { name: 'With tooltip' });
  await tabTo(page, btn);
  const tip = page.getByRole('tooltip');
  await expect(tip).toHaveText('Downloads a PDF of the current resume');
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
});
