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

### 2026-12-13 21:00:18 IST (UTC+05:30) — ⚫ Codex — JD-02A review

🔵 Owner requested JD-02. Completed the provider and cost assessment in JD02A_REVIEW.md. Awaiting source selection and permission before JD-02B. 🟠 Claude — No API, security, storage or deployment changes. ⚫ ChatGPT — Review source permissions, India coverage evidence and zero-spend controls. No live provider testing or outreach.

### 2026-12-13 21:10:54 IST (UTC+05:30) — ⚫ Codex — JD-02B registry research

🔵 Owner requested company research before scanning. Recorded 55 employers across 20 sectors in EMPLOYERS.csv. ⚫ ChatGPT — Review the five candidates and permission evidence in EMPLOYER_REGISTRY.md. 🟠 Claude — Research only. No source is enabled for ingestion or publication.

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

### 2026-12-14 09:43:25 IST (UTC+05:30) — ⚫ Codex — JD-01 prerequisite review

🔵 Owner kept JD-01 acceptance pending and limited work to prerequisites. JD-02 remains on hold. ⚫ ChatGPT — [Review evidence](JD01_UAT.md) records 3/3 local Jobs passes and all seven CI jobs successful on affda0e. 🟠 Claude — Signed-out access to the test homepage returned HTTP 200. Confirm intended access with the owner before any hosting changes. No deployment, provider traffic or manual sign-off.

### 2026-12-14 09:53:39 IST (UTC+05:30) — ⚫ Codex — JD-02 feasibility

🔵 Owner accepted JD-01 automated development UAT based on [49134728707](https://github.com/t95532/Projects/actions/runs/49134728707) and [49205102902](https://github.com/t95532/Projects/actions/runs/49205102902), each with seven successful CI jobs. JD-02 authorized within the zero-cost gates. Retain GitHub Pages for testing. Hold Cloudflare migration. Manual UAT and public production release remain pending. Rechecked both CI runs. Screened 28 leads and found no complete licence and no-fee evidence. Implemented only the provider-independent offline boundary. Initial schema API and lint failures were corrected. All 35 new tests passed, with the broader regression in progress.

### 2026-12-14 10:15:50 IST (UTC+05:30) — ⚫ Codex — JD-02 feasibility

Local regression on the affda0e workspace recorded 1,887 passes, 66 skips and zero failures. All 35 synthetic catalog tests passed. Throttled LCP and typing p95 missed product targets despite passing regression guards. No live source qualified. JD-02 acceptance and JD-03 remain pending.

| Local suite | Passed | Skipped | Failed |
|---|---:|---:|---:|
| Vitest, including catalog | 1292 | 28 | 0 |
| Firefox desktop | 80 | 10 | 0 |
| Chromium desktop and mobile | 175 | 5 | 0 |
| WebKit desktop, tablet and mobile | 249 | 21 | 0 |
| Edge desktop | 88 | 2 | 0 |
| Isolated performance | 3 | 0 | 0 |

pnpm check and check:bundle passed, with initial JavaScript at 123.7 KB gzip. pnpm audit --audit-level high reported no known vulnerabilities. Ran all seven browser projects sequentially with two workers each under Vite preview and production security headers. Performance ran on desktop Chromium with one worker. Focused tests and two additional performance repetitions are excluded from totals. Existing gates unchanged. The offline validator and synthetic markers were absent from production JS. Documentation links and 28 unique screening rows passed local checks.

Three runs measured throttled LCP of 2280, 3316 and 3436 ms against 2000 ms. Typing medians were 32, 48 and 32 ms, p95 was 56 ms each and preview refresh took 879, 904 and 854 ms. All regression guards passed but performance targets were not consistently met. No attribution to this offline change has been established. Local logs in docs/studio-ui/logs/jd02-*.log. No new remote workflow or deployment. Manual UAT still pending.

### 2026-12-14 10:40:15 IST (UTC+05:30) — ⚫ Codex — JD-02 career links

Added local company filtering and fixed HP, IBM and Microsoft career links. No listing ingestion, query forwarding, new services or deployment. pnpm check passed with 1,292 tests passing and 28 skipped. Bundle check passed at 123.7 KB gzip. All 14 targeted Jobs cases passed across seven browser configurations. Initial Firefox axe scans crashed. In the final implementation the directory region is named directly with aria-label instead of referencing a heading ID. Both focused Jobs journeys passed in Firefox and the full targeted matrix without skips. New navigation checks use intercepted destinations and verify the exact URL, isolated tab and omitted referrer. [Link decisions](CAREER_LINKS.md) and screenshots are recorded. No new full browser suite or manual UAT is claimed.

### 2026-12-14 10:54:46 IST (UTC+05:30) — ⚫ Codex — JD-02 GitHub checkpoint

JD-01 automated development UAT accepted. JD-02 remains in progress. The directory links to HP, IBM and Microsoft. The offline validator has no network path. Of 55 employers in the registry, 25 were screened alongside three additional leads. None of the 28 has documented clearance for the full ₹0 collection and redistribution scope. The full local run before the directory change recorded 1,887 passed and 66 skipped. After the UI change, pnpm check passed with 1,292 passed and 28 skipped. The bundle check measured 123.7 KB gzip. All 14 targeted Jobs cases passed. The earlier performance target misses remain open. A push to main triggers the existing test workflow. No hosted result is assumed.
