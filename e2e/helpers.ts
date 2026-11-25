import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

/**
 * WCAG 2.0/2.1/2.2 A and AA rules, including colour contrast (computed in a real browser).
 *
 * Excludes React Aria's internal live announcer (`[data-live-announcer]`): it keeps transient
 * `role="img"` nodes pointing at already-announced content for ~7 s, which axe reports as
 * role-img-alt. Known issue R15 — the nodes are visually hidden, already read, and self-removing.
 */
export async function expectNoAxeViolations(page: Page, include?: string) {
  let builder = new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .exclude('[data-live-announcer]');
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const summary = results.violations.flatMap((v) => v.nodes.map((n) => `${v.id} (${v.impact}): ${n.target.join(' ')}`));
  expect(summary).toEqual([]);
}

/** No horizontal scrolling at the current viewport (WCAG 1.4.10 Reflow). */
export async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `page is ${scrollWidth}px wide in a ${innerWidth}px viewport`).toBeLessThanOrEqual(innerWidth);
}

const isFocused = (target: Locator) => target.evaluate((el) => el === document.activeElement);

/** Presses `key` (keyboard only) until `target` has focus; fails if it is not reachable within `max` presses. */
export async function tabTo(page: Page, target: Locator, { max = 40, key = 'Tab' } = {}) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(key);
    if (await isFocused(target)) return;
  }
  throw new Error(`Not reachable with ${key}: ${target.toString()}`);
}

/**
 * Safari/WebKit skips links on Tab by default ("Press Tab to highlight each item" is off; macOS users
 * use Option+Tab). Playwright's WebKit on Windows/Linux has no equivalent, so link keyboard paths are
 * verified in Chromium and Firefox here and in real Safari via the manual checklist (TESTING_STRATEGY.md).
 */
export const WEBKIT_LINK_TAB_REASON =
  'WebKit skips links on Tab by default; covered in Chromium/Firefox and by manual Safari testing';

/**
 * Makes sure no notification is showing. The "Created" toast covers the bottom of phone-width screens for 8 s;
 * twice (mobile WebKit) a tap right after creating a resume did nothing, consistent with the tap landing on the
 * toast. The toast also closes by itself, so it is clicked only if still there.
 */
export async function dismissNotifications(page: Page) {
  const dismiss = page
    .getByRole('region', { name: /Notifications/ })
    .getByRole('button', { name: 'Dismiss notification' });
  for (let i = 0; i < 3 && (await dismiss.count()) > 0; i++) {
    await dismiss
      .first()
      .click({ timeout: 2000 })
      .catch(() => undefined);
  }
  await expect(dismiss).toHaveCount(0, { timeout: 15_000 });
}
