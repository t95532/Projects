# Development log

## 2026-12-13 20:31:53 IST (UTC+05:30) — ⚫ Codex — JD-01

🔵 Owner authorized discovery, feasibility and UI work. Reviewed the release roadmap, team status, product requirements, security and testing guidance, Studio history and changelog. Baseline App.test.tsx passed 21 tests before edits.

The existing React shell supplies routing, titles, focus and active links. Library reads already handle unavailable storage. The main integration risks are narrow navigation, changes to shared tabs, untrusted posting links, provider permissions and local backup compatibility.

- Updated AppShell and routes. Jobs includes a decorative briefcase. Jobs and Privacy share the second row on phones.
- Updated Overlay tab layout for wrapping and touch targets. Added JobsPage, JobSearch and opt-in local resume selection. No listing provider is registered.
- Added standalone JobResults and JobCard with conditional filters and sorting. Only synthetic component tests provide records. Loading and failure rendering are exercised in isolation.
- Added e2e/jobs.spec.ts, JobResults.test.tsx, the job-discovery documents, roadmap and team updates and changelog.
- [Desktop](../studio-ui/screenshots/JD01-desktop.png) · [Tablet](../studio-ui/screenshots/JD01-tablet.png) · [Phone](../studio-ui/screenshots/JD01-phone.png)

Initial browser runs exposed a select locator timeout and an interrupted shared preview server. Switched the test to the named combobox and ran a separate browser verification. No manual UAT, release, provider agreement or deployment is implied.

## 2026-12-13 20:32:42 IST (UTC+05:30) — Verification

pnpm check passed formatting, lint, types, 1,257 tests across 41 files (28 skipped) and build. Vite warned about the large PDF chunk. pnpm check:bundle passed at 123.5 KB gzip against a 200 KB limit. Playwright passed 18 of 18 targeted tests across desktop Chromium, Edge and WebKit, tablet WebKit and mobile Chromium and WebKit. Cases covered Jobs including axe and 320 px reflow, shell entry links and keyboard resume creation through editor reload. The complete browser suite and physical-device checks remain outstanding.

Stop at JD-01 pending owner review. No provider traffic, persistence or matching changes.

## 2026-12-13 20:40:44 IST (UTC+05:30) — ⚫ Codex — Navigation correction

Jobs now precedes Privacy with a decorative briefcase. Verified placement at 320, 390, 768 and 1440 px and refreshed all three captures. The updated Jobs test passed in all six browser configurations. WebKit used direct focus and Enter. Chromium and Edge also exercised Tab and Shift+Tab. Project checks passed with 1,257 tests passing and 28 skipped.

### 2026-12-13 21:27:47 IST (UTC+05:30) — ⚫ Codex — JD-01 UAT

Reproduced the original Firefox failure in [workflow 49127448235](https://github.com/t95532/Projects/actions/runs/49127448235) locally. Isolated a focus-dependent axe label crash consistent with R11. Controlled native inputs and the additional focused scan passed twice in Firefox. [Investigation and JD-UAT-002 handoff](JD01_UAT.md) cover the experiments, checkout failure and proposed restricted test origin. JD-02 paused.

### 2026-12-13 22:00:09 IST (UTC+05:30) — ⚫ Codex — JD-01 UAT

Local regression for JD-UAT-001 passed. The CI-equivalent matrix recorded 1,761 passed, 64 existing skips and zero failures across 1,825 instances. Including Edge and isolated performance tests, 1,852 passed and 66 skipped. Initial JS was 123.7 KB gzip and pnpm audit reported no known vulnerabilities. No remote rerun or deployment.

| Local run | Passed | Skipped | Failed |
| --- | ---: | ---: | ---: |
| Vitest web and document suites | 1257 | 28 | 0 |
| Firefox desktop | 80 | 10 | 0 |
| Chromium desktop | 90 | 0 | 0 |
| Chromium mobile | 85 | 5 | 0 |
| WebKit desktop | 85 | 5 | 0 |
| WebKit tablet | 82 | 8 | 0 |
| WebKit mobile | 82 | 8 | 0 |
| Additional Edge desktop | 88 | 2 | 0 |
| Additional isolated performance | 3 | 0 | 0 |

Ran pnpm check, pnpm check:bundle and pnpm audit --audit-level high. Playwright used the same Vite e2e build with production security headers, two workers per browser project in sequence and one worker for desktop Chromium performance. The Jobs journey passed in all seven projects. The two focused Firefox repetitions are excluded from the totals. Initial paint measured as LCP 1,672 ms, typing p95 40 ms and preview refresh 886 ms. Vite still warns about the large PDF chunk. Logs are local under docs/studio-ui/logs/uat-*.log. Manual assistive technology review, hosted verification, JD-UAT-002 and owner sign-off remain open.
