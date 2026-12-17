/**
 * Every browser test runs under the production security policy (served by `vite preview`, see
 * apps/web/securityHeaders.ts) and fails if anything breaks it during the test (Phase 9 milestone 1, SECURITY.md §3).
 *
 * A violation is caught two ways: the page's own `securitypolicyviolation` event (logged with a fixed prefix), and
 * the browser's console message ("Refused to …" in Chromium and WebKit, "Content-Security-Policy: …" in Firefox),
 * which also covers workers. Pages a test opens in a context it creates itself (`browser.newContext()`) are not
 * watched; the journeys in those tests are covered by other tests in the normal context.
 */
import { expect, test as base, type BrowserContext, type Page } from '@playwright/test';

export { expect } from '@playwright/test';
export type { Locator, Page, Request } from '@playwright/test';

const VIOLATION =
  /CSP violation:|Content[- ]Security[- ]Policy|Refused to (apply|execute|load|evaluate|create|connect|frame)/i;

/** Same key as apps/web/src/repositories/local/introStore.ts. */
const INTRO_SEEN_KEY = 'applymate.introSeen';

/**
 * Starts a browser context as a returning visitor, so the home page does not open the first-visit intro over the
 * page under test. For contexts a test creates itself; every test's own context does this unless it sets
 * `test.use({ firstVisit: true })` (e2e/intro.spec.ts).
 */
export async function skipIntro(context: BrowserContext): Promise<void> {
  await context.addInitScript((key) => {
    try {
      localStorage.setItem(key, '1');
    } catch {
      // storage blocked: the intro then never opens by itself anyway
    }
  }, INTRO_SEEN_KEY);
}

export const test = base.extend<{ securityPolicyGuard: void; firstVisit: boolean; returningVisitor: void }>({
  firstVisit: [false, { option: true }],
  returningVisitor: [
    async ({ context, firstVisit }, use) => {
      if (!firstVisit) await skipIntro(context);
      await use();
    },
    { auto: true },
  ],
  securityPolicyGuard: [
    async ({ context }, use, testInfo) => {
      const violations: string[] = [];
      await context.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
          console.error(
            `CSP violation: ${e.violatedDirective} blocked ${e.blockedURI || 'inline'} at ${e.sourceFile}:${e.lineNumber}`,
          );
        });
      });
      const watch = (page: Page) =>
        page.on('console', (message) => {
          if (VIOLATION.test(message.text())) violations.push(message.text());
        });
      for (const page of context.pages()) watch(page);
      context.on('page', watch);
      await use();
      if (testInfo.status !== testInfo.expectedStatus) {
        // The test has already failed. Playwright's failure screenshot adds a <style> to hide the text cursor, which
        // the policy blocks in WebKit ("style-src-elem blocked inline at :5", reproduced 2026-12-17): reporting it as
        // a second, security-looking failure hid the real one. Anything seen is attached to the report instead.
        if (violations.length > 0)
          testInfo.annotations.push({
            type: 'security policy messages (test already failed)',
            description: violations.join('\n'),
          });
        return;
      }
      expect(violations, 'The page broke the production security policy during this test').toEqual([]);
    },
    { auto: true },
  ],
});
