# ApplyMate Studio development log

## UI-03 · Application shell and entry

11 December 2026. Working directory is D:\GIT\Projects\Resume Maker.

### Objective and implementation

Make the existing application easier to enter and navigate. The landing page now groups the create/import/resume-library journey with a direct master-profile action. It describes working PDF and Word exports and links to device-data controls. The previous notice described these implemented features as future work.

The navigation uses a two-column grid at the narrowest widths and four columns from 360 px, with the existing desktop navigation. Header and footer widths follow the editor's wider container. Route titles, active links, focus handling and keyboard access use the existing shell.

Privacy explains the current local processing and identifies AI assistance as future work. A direct link brings users to the existing backup, restore and storage section.

### Files and dependencies

- `apps/web/src/app/AppShell.tsx`
- `apps/web/src/routes/LandingPage.tsx`
- `apps/web/src/routes/PrivacyPage.tsx`
- `e2e/shell.spec.ts`
- This log

Existing React Router, React Aria, ButtonLink and Page components supply the behavior. The regression case exercises landing links, profile active navigation, the data-controls destination and current AI wording.

### Review evidence

Desktop and phone screenshots are stored in the workspace root as `ApplyMate-UI03-desktop.png` and `ApplyMate-UI03-phone.png`. The preceding UI-02 captures supply the before comparison.

Formatting, lint, TypeScript and production build passed. Vitest reported 1,310 passes and 28 skips. Initial JavaScript measured 124.9 KB gzip against the existing 200 KB limit. The build retains the existing large-chunk warning for the PDF functionality.

Browser verification covered shell routes, entry actions, axe scans, focus, small-screen reflow, wide editor layout and save durability under the production security policy. Chromium, Edge and WebKit reported 126 passes and 12 configured skips. Firefox reported 23 passes. Total for the UI-03 regression selection is 149 passed, 12 skipped and zero failures. These results cover `shell.spec.ts` and `coverage.spec.ts`. The broader browser suite retains the UI-02 results in the workspace log.

The run used one worker because UI-02 experienced intermittent worker package-loading failures. Existing timeout values and assertions were retained. Logs are in the workspace root as `ApplyMate-UI03-check.log`, `ApplyMate-UI03-browser.log` and `ApplyMate-UI03-firefox.log`.

### Remaining work and coordination

The next milestone is UI-04, the library and creation experience, followed by the Studio editor in UI-05. Coordinate import-related work with the functional development workstream. Manual device, screen-reader and Word checks remain on the release checklist. UI-03 changes are local and await owner review before commit or deployment.
