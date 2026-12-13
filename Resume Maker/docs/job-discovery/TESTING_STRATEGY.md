# Verification

## JD-01 navigation acceptance criteria

- Home → My resumes → My profile → Jobs → Privacy in visual and DOM order at all supported sizes. Jobs and Privacy stay side by side, including at 320 px, without horizontal scrolling.
- The briefcase inherits the link color and leaves the accessible name as Jobs. Only Jobs is current on /jobs, including after reload.
- Verify forward and reverse Tab order where browsers tab to links, Enter activation, workspace arrow keys and axe checks. WebKit uses direct focus for link activation under the existing test convention.

Baseline: repository TEAM_STATUS records the earlier profile CI result and M4 checks. Pre-change App.test.tsx passed 21 tests locally. Run pnpm check, pnpm check:bundle and Playwright with production policies. Include desktop and phone Chromium, WebKit tablet and phone, keyboard navigation, axe and 320 px reflow.

Use synthetic records only in JobResults.test.tsx. Exercise absent fields, escaped text, invalid URLs, conditional facets, loading, error and empty states. Check deep links, optional inputs and clear/reset behavior through e2e/jobs.spec.ts. Keep existing resume tests and policy guard enabled. Real provider quality, persisted tracking and physical-device UAT require later validation.
