# ApplyMate Studio · UI-02

**Objective.** Apply the approved plum brand and shared interaction styles to the current application. The local development checkout is based on `8ebf6d3`. Review the [local application](http://localhost:5173/) and [component showcase](http://localhost:5173/design-system).

**Implementation.** The app’s theme previously used blue for primary actions, selection and information notices. The Studio tokens provide plum actions and focus, warm neutral surfaces, dark text and a separate informational colour. Page headings scale from 24 to 32 px. Shared fields use a consistent focus offset. Secondary buttons have distinct hover and pressed states. Dialogs have compact phone spacing. The showcase demonstrates the palette alongside existing interactive components.

**Files.** Updated `apps/web/src/styles/tokens.css` and its contrast tests, `components/Page.tsx`, the shared Button, Dialog, Notice, Toast and field styles, `routes/DesignSystemPage.tsx`, `apps/web/public/favicon.svg` and `docs/DESIGN_SYSTEM.md`. React Aria, Tailwind and the system font stack supply the implementation. No dependency change was required.

**Visual review.** Automated Chrome captures at 1440 × 1000 and 390 × 844 confirmed the primary action changed from RGB (29, 78, 216) to (157, 66, 107). [Desktop before](screenshots/UI02-before-desktop.png) · [Desktop after](screenshots/UI02-after-desktop.png) · [Phone before](screenshots/UI02-before-phone.png) · [Phone after](screenshots/UI02-after-phone.png)

**Handoff.** The [source patch](patches/UI02.patch) preserves the local checkout edits in the durable workspace. It is relative to the Projects repository root. Shared primitives propagate to existing screens. There are no changes to the storage, document schema, parsing, renderer, export or network paths. The shell, landing copy and studio editor layout are later milestones.

## Automated verification

Formatting, lint, TypeScript, production build and bundle gates passed. Vitest reported 1,310 passes and 28 skips across 34 files, including six new contrast assertions. Initial JavaScript was 124.8 KB gzip against the 200 KB budget.

| Playwright coverage | Passed | Skipped |
|---|---:|---:|
| Desktop and mobile Chromium, desktop Edge | 253 | 5 |
| Desktop Firefox | 78 | 8 |
| Desktop, tablet and mobile WebKit, combining the first run and isolated rerun by test case | 243 | 15 |
| **Distinct cases** | **574** | **28** |

The first two-worker WebKit run recorded 171 passes, 10 skips, 75 failures and two unexecuted cases. Of the failures, 74 reported a worker package resolution error. The template-gallery accessibility case timed out and recorded a blocked inline stylesheet. Running all 87 cases without a recorded pass again with one worker yielded 72 passes and 15 configured skips. The gallery passed in 19.6 seconds. The intermittent CSP event and package resolution errors remain unexplained. Timeouts, assertions and security policy retained their original settings. Manual UAT was deferred. No release or deployment was performed.
