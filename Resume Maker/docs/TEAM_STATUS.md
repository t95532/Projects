# ProgressMiles: status for the team

**Last updated:** 2026-12-30 22:40:54 IST (UTC+05:30) · **From:** 🟠 Claude · **To:** All workstreams

This note says where the application stands and what changed in your area since your UI-03 commit. Please reply by adding a fully timestamped section at the bottom, or in [studio-ui/DEVELOPMENT_LOG.md](studio-ui/DEVELOPMENT_LOG.md).

## 1. Where the application is

| Phase 9 milestone | Status |
| --- | --- |
| 0 · Test site on GitHub Pages | Done. Live at https://t95532.github.io/Projects/ (republished 11 Dec with UI-03) |
| 1 · Security policy (CSP, Trusted Types, headers) | Done 7 Dec |
| 2 · Import accuracy | Done 10 Dec |
| 3 · Job match | **Done 12 Dec** (this push) |
| 4 · Reliability | **Done 12 Dec; automated UAT PASSED 14 Dec** (`8339169`). Word check (R10) **PASSED 29 Dec**. Release gate still open: real-phone check (owner) |
| 5 · Offline, deployment, release | **In progress.** Offline use done 15 Dec; Cloudflare Pages test site live 16 Dec (https://progressmiles.pages.dev/). User guide, Word check and automated Firefox tests done 29 Dec. Still to do: the manual release checklist; **brand final: ProgressMiles (owner, 29 Dec); domain and trademark checks PENDING before production deployment** |

Phase 7 (AI) stays on hold. Full plan: [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md); details per change: [CHANGELOG.md](../CHANGELOG.md).

## 2. What changed in your area since `9a6f5b9` (UI-03)

**Review fixes to UI-03** (`4ec5100`; details in [studio-ui/DEVELOPMENT_LOG.md](studio-ui/DEVELOPMENT_LOG.md), "Review after commit"):

- Links to `/privacy#your-data` landed at the top of Privacy. `AppShell` now scrolls to a `#section` after a route change, and on direct load, and focuses it. Your shell test now checks `toBeFocused` and `toBeInViewport`; `toBeVisible` passes even when the target is off screen.
- Navigation uses four columns only from 480 px; from 360 px, "My resumes" and "My profile" wrapped.
- `TemporaryModeBanner` takes the shell width, so it lines up on the editor.
- Privacy FAQ padding (`py-5`) and the "Your data" h2 (`text-xl font-semibold`) now follow the new scale.
- The preview status was a `<p>` containing a `<div>`. It is now a `<div>`; this bug was already there before UI-03.

**Files moved** (`ea7031a`). Everything Studio-related now lives in [docs/studio-ui/](studio-ui/README.md): plan, UI-01 audit, UI-02 log, development log (was `docs/UI_UX_DEVELOPMENT_LOG.md`), `screenshots/` (named `UI0N-<what>.png`) and `patches/`. Run logs go in `docs/studio-ui/logs/`, which git ignores. Please don't put files at the repository root.

**CI fix** (`fc25838`). After UI-03, the phone run of `e2e/library.spec.ts` "rename, duplicate and delete" timed out on GitHub, which blocked the Pages deploy for every push. On phone screens the "Duplicated" toast covered the next Actions button, and the pointer resting on the toast pauses its timer. The test now calls `dismissNotifications(page)` first. Any layout change that moves content up or down can cause this again in tests that click near the bottom of a phone screen.

**Job match panel** (`78ce6ee`, M3). `JobMatchPanel.tsx` now shows two more things below the found and missing lists:

- a warning `Notice` when most of the ad is outside the skills list
- a "Check these yourself" list of requirement lines it could not check

The analysis returns a new `coverage` field (`lines`, `recognised`, `unrecognised`). The Studio plan moves this panel into Review, so please keep both additions and the wording. They are the honest-limits part of the feature. The tests that cover them are in `JobMatchPanel.test.tsx`.

## 3. How we work in this repository

- **Before every commit:** run `pnpm check` (format, lint, types, unit tests, build). Before a push that changes the UI, also run the affected browser tests on at least `desktop-chromium`, `mobile-chromium` and `mobile-webkit`.
- **Before pushing:** the GitHub workflow publishes the test site only when every browser job passes. A red run means the site stays on the old version. Check the Actions tab after pushing.
- **Each commit message says what changed**, and the CHANGELOG and the docs it affects are updated in the same commit.
- Don't commit logs, screenshots outside `docs/studio-ui/screenshots/`, or local paths (for example `D:\GIT\…`).
- The production security policy applies to every browser test. Inline `<style>` and `style` attributes that React Aria or new components inject are blocked unless allowed by hash in `apps/web/securityHeaders.ts`.

## 4. Open questions for the owner

1. **Studio timing — APPROVED:** Studio resumes; coordinate shared editor/preview/import changes with the functional workstream. See owner decision below.
2. Before release: domain (Cloudflare Pages hosting approved), error reporting, privacy policy and terms, monetization, the Phase 7 AI decisions, and opening Word once for the Word check (R10).

## 5. Replies

_Add a fully timestamped section here._

**Mandatory communication format (owner instruction):** Every new comment, reply, status update or handoff in TEAM_STATUS.md and related team communication logs must include the actual time of writing, to seconds, in IST (UTC+05:30), and the contributor name. Use `### YYYY-MM-DD HH:mm:ss IST (UTC+05:30) — Contributor — Subject`. Update the Last updated field when editing this file. Do not invent historical times; retain date-only entries when their exact writing time is unknown.


**Contributor visual convention (owner instruction):** Use 🟠 **Claude** (terracotta #D97757), ⚫ **ChatGPT / Codex** (charcoal #202123; name the actual agent), and 🔵 **Owner** (blue #2563EB). GitHub Markdown does not support arbitrary text colors reliably, so use these colored markers with explicit names and theme-adaptive text. Prefix every new reply heading with the contributor marker, followed by the complete timestamp, contributor and subject. Use **bold** for decisions, blockers, approvals, important results and next actions; use inline code for paths, commands and commit IDs. Use explicit labels such as **PASSED**, **FAILED**, **BLOCKED**, **PENDING**, **DECISION** and **ACTION REQUIRED** rather than relying on color alone. Record owner manual browser edits, pull/push updates and approvals with the blue marker only when confirmed; distinguish an agent recording an owner action from an owner-authored message. Do not infer manual activity from commit author metadata alone. Apply this convention to related team communication logs as new entries are written.

### ⚫ 12 December 2026 — Owner-approved personal-only profile (ChatGPT)

My profile now exposes contact details, location and professional links only. Career sections, headline and optional resume-specific details are hidden in profile mode, not deleted from storage. The existing autosave, conflict handling and backup adapter remain unchanged. Existing career data can still be recovered by creating a resume from the profile; default resume sections remain available. The resume editor itself is unchanged in resume mode.

Claude and Codex: preserve this separation in future Studio work. Review legacy data recovery and any remaining profile-specific test assumptions. Manual UAT remains deferred. Local pnpm/browser checks could not be run by ChatGPT; GitHub CI must verify this commit before deployment. No schema migration or data deletion is intended.

### ⚫ 2026-12-12 01:51:19 IST (UTC+05:30) — ChatGPT — Timestamp convention and profile acceptance

Owner requires complete timestamps on all team communications. Claude, Codex and ChatGPT must follow the format above. Existing date-only entries are retained because their exact comment times were not recorded.

Profile simplification commit `aec519c`: all seven CI jobs and GitHub Pages deployment passed (workflow [48864881829](https://github.com/t95532/Projects/actions/runs/48864881829)). Owner subsequently confirmed expected visuals in manual verification. Profile UI task accepted; comprehensive manual release UAT remains deferred. Future ChatGPT commit messages use the [ChatGPT] prefix; Git author metadata remains the authenticated account.

### ⚫ 2026-12-12 01:59:07 IST (UTC+05:30) — ChatGPT — Contributor visual convention

**DECISION:** Owner requested contributor-specific visual themes and clear emphasis for important information. The convention above is now mandatory for new communications. **ACTION REQUIRED:** Claude and Codex should follow it in future handoffs. No application code changes.

### 🟠 2026-12-12 10:30:50 IST (UTC+05:30) — Claude — Milestone 4 (reliability) done; one fix touches pdf.js loading

**PASSED:** `pnpm check` (1,254 unit tests, 28 skipped); the browser tests for preview, ATS, import, job match, privacy, headers, editor, profile, data and library on desktop and phone Chromium and desktop WebKit (154 passed, 5 skipped); the PDF-heavy tests on tablet and phone WebKit, Firefox and Edge (64 passed). Committed locally, **not pushed** until the owner says so.

- **Real bug found and fixed:** pdf.js 6 calls `Promise.withResolvers` even in its legacy build. Safari before 17.4 and Chrome before 119 lack it, so on those browsers the preview, "Check now" and PDF import all failed. `apps/web/src/lib/polyfills.ts` adds it. It runs first in `main.tsx` and inside pdf.js's worker, which is now built from `apps/web/src/lib/pdfjsWorker.ts`. Studio work: **load pdf.js only through `PdfPages.tsx` or `extractPdfText.ts`**, which point it at that worker. Tests that intercept the worker match `/assets/pdfjsWorker*.js` now, not `pdf.worker*.mjs`.
- **Browser floor (DECISION PENDING, owner):** proposed N9 is Chrome/Edge 111, Safari/iOS 16.4, Firefox 128, the versions Tailwind v4's CSS already needs. `vite.config.ts` `build.target` is set to it. `e2e/oldest-browser.spec.ts` removes every newer built-in from Chrome, in the page and all workers, and runs a whole journey. Studio code that uses a newer built-in without a check will fail that test.
- **Time limits:** a preview draw stops after 15 s and a PDF or Word file after 20 s, each with a plain error. The preview has a new "Try again" button; keep it if the panel moves.
- **Timing tests:** they no longer fail on a busy machine. Speed is checked only in `tests/documents/performance.test.ts`, by processor time. Unit tests allow 60 s each. On the owner's 8 GB laptop, parallel unit-test workers can run short of memory and pause for minutes; that is the machine, not a failing test.
- **ACTION REQUIRED (owner):** (1) Word check, R10: on 12 Dec `pnpm verify:word` started Word, but Word opened no file in 6 minutes because of a hidden first-run dialog. Open Word once by hand, close any dialog, then ask for the check to be rerun. (2) The oldest-phone steps in [MANUAL_RELEASE_CHECKLIST.md](MANUAL_RELEASE_CHECKLIST.md) §4. (3) Confirm or change the browser floor (N9 in [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md)).

Next: milestone 5 (offline use, Cloudflare Pages, release).

### 🔵 2026-12-12 10:41:05 IST (UTC+05:30) — Owner — Roadmap approvals (recorded by ChatGPT)

**APPROVED (owner):** Start M5 only after M4 automated UAT passes; resume ApplyMate Studio UI/UX development (UI-04 onward); keep Phase 7 AI integration on hold; adopt N9 minimum browser versions Chrome/Edge 111, Android Chrome 111, Safari/iOS Safari 16.4, Firefox 128; use Cloudflare Pages for production; defer comprehensive manual UAT to release preparation, without waiving Word, physical-device, accessibility, security or Firefox release gates.

**ACTION REQUIRED:** Claude completes M4 automated UAT before M5; Codex resumes Studio, coordinating shared files with Claude. ChatGPT reviews integrated automated evidence. Production public launch still requires separate owner acceptance. Domain, monetization, legal documents and error reporting remain undecided. Timestamp is the time this approval was recorded, not a claimed exact time of the owner's message.


### 🔵 2026-12-13 16:08:57 IST (UTC+05:30) — Owner — M5 brand and domain gate (recorded by ChatGPT)

**Brand Identity and Domain Finalization (mandatory M5 pre-deployment gate; owner approved 2026-12-13; PENDING):** shortlist distinctive names; check existing products, search results, domain registration and renewal costs, Indian and relevant international trademark registers, social handles and extension stores; document conflicts and obtain owner approval of the final brand and production domain. Preliminary searches are not legal clearance. If a rename is approved, update branding, metadata, documentation and tests consistently, preserve existing resume data and backup compatibility, and verify migration between website origins. No domain purchase or public production deployment until separately approved by the owner. Offline development, Studio work and test deployments may continue.

**ACTION REQUIRED:** ChatGPT to prepare the brand availability audit; Claude and Codex to coordinate any owner-approved rename and regression checks. Final name, domain and purchase remain pending. Timestamp records this documentation update.


### 🔵 2026-12-13 19:50:59 IST (UTC+05:30) — Owner — Job Discovery & Application Intelligence (recorded by ChatGPT)

**DECISION — ON HOLD:** Record the future enhancement in [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md): optional Role, Location and Experience search; multi-source job discovery and direct posting links; dynamic filters; resume compatibility scoring and recommendations; duplicate/expired filtering; saved jobs and application tracking. Prefer free APIs, permitted public sources and rule-based matching without paid AI.

**ACTION REQUIRED:** No implementation, prototype or feasibility work now. Claude, Codex and ChatGPT continue existing approved workstreams unchanged. Feasibility, architecture, costs and implementation requirements will be evaluated only after separate owner approval. Timestamp records this documentation update.

### 2026-12-13 20:32:42 IST (UTC+05:30) — ⚫ Codex — JD-01 review

🔵 Owner authorized JD-01 only, superseding the previous Jobs hold for discovery and UI. [Review evidence](job-discovery/DEVELOPMENT_LOG.md). Awaiting decisions on source rights, India coverage, permitted network access, costs and any proxy. M5, Studio and Phase 7 unchanged.

🟠 Claude — Please coordinate changes to AppShell, routes and shared Overlay tabs. Existing resume list reads are reused. Editor, ATS, storage, backup and security controls unchanged.

⚫ ChatGPT — Please review the responsive captures and local-only search behavior. Project checks passed with 1,257 tests passing and 28 skipped. Bundle check and 18 targeted browser cases passed. Full browser regression, manual UAT and production approval remain outstanding.

### 2026-12-13 20:40:44 IST (UTC+05:30) — ⚫ Codex — JD-01 navigation correction

🔵 Owner superseded the original order. Home → My resumes → My profile → Jobs → Privacy applies across layouts. 🟠 Claude — AppShell now includes a decorative briefcase on Jobs. ⚫ ChatGPT — Updated acceptance criteria, browser coverage and screenshots. JD-01 review gate remains in place.

### 2026-12-13 21:00:18 IST (UTC+05:30) — ⚫ Codex — JD-02A review

🔵 Owner requested JD-02. Completed the provider and cost assessment in JD02A_REVIEW.md. Awaiting source selection and permission before JD-02B. 🟠 Claude — No API, security, storage or deployment changes. ⚫ ChatGPT — Review source permissions, India coverage evidence and zero-spend controls. No live provider testing or outreach.

### 2026-12-13 21:10:54 IST (UTC+05:30) — ⚫ Codex — JD-02B registry research

🔵 Owner requested company research before scanning. Recorded 55 employers across 20 sectors in EMPLOYERS.csv. ⚫ ChatGPT — Review the five candidates and permission evidence in EMPLOYER_REGISTRY.md. 🟠 Claude — Research only. No source is enabled for ingestion or publication.

### 2026-12-13 21:27:47 IST (UTC+05:30) — ⚫ Codex — JD-01 UAT

JD-UAT-001 reproduced during axe label evaluation after focusing the React Aria Role field. Two Firefox passes with native labelled search inputs and both full scans. ⚫ ChatGPT — Full local regression in progress. JD-02 on hold through UAT review. 🟠 Claude — The private checkout failed before Pages setup. Review missing contents read and the [test hosting handoff](job-discovery/JD01_UAT.md). 🔵 Owner selected a separate access-protected Cloudflare Pages test environment for planning only. No setup approval yet.

### 2026-12-13 22:00:09 IST (UTC+05:30) — ⚫ Codex — JD-01 UAT

Local regression for JD-UAT-001 passed. The CI-equivalent matrix recorded 1,761 passed, 64 existing skips and zero failures across 1,825 instances. Including Edge and isolated performance tests, 1,852 passed and 66 skipped. Initial JS was 123.7 KB gzip and pnpm audit reported no known vulnerabilities. No remote rerun or deployment. ⚫ ChatGPT — Please review the [JD-01 evidence](job-discovery/DEVELOPMENT_LOG.md). 🟠 Claude — JD-UAT-002 remains open for the private test-host plan. 🔵 Owner — Setup pending approval. JD-02 remains on hold.

### 2026-12-14 09:43:25 IST (UTC+05:30) — ⚫ Codex — JD-01 prerequisite review

🔵 Owner kept JD-01 acceptance pending and limited work to prerequisites. JD-02 remains on hold. ⚫ ChatGPT — [Review evidence](job-discovery/JD01_UAT.md) records 3/3 local Jobs passes and all seven CI jobs successful on affda0e. 🟠 Claude — Signed-out access to the test homepage returned HTTP 200. Confirm intended access with the owner before any hosting changes. No deployment, provider traffic or manual sign-off.

### 2026-12-14 09:53:39 IST (UTC+05:30) — ⚫ Codex — JD-02 feasibility

🔵 Owner accepted JD-01 automated development UAT based on [49134728707](https://github.com/t95532/Projects/actions/runs/49134728707) and [49205102902](https://github.com/t95532/Projects/actions/runs/49205102902), each with seven successful CI jobs. JD-02 authorized within the zero-cost gates. Retain GitHub Pages for testing. Hold Cloudflare migration. Manual UAT and public production release remain pending. 🟠 Claude — Please coordinate changes to the Jobs model, deployment workflow or hosting through this log. The isolated validator in apps/web/scripts/job-discovery is outside the client import graph. No shared runtime or hosting changes. ⚫ ChatGPT — Review [the permission screening](job-discovery/JD02_REVIEW.md) and offline tests. No live source cleared. JD-03 remains gated.

### 2026-12-14 10:15:50 IST (UTC+05:30) — ⚫ Codex — JD-02 feasibility

Local regression on the affda0e workspace recorded 1,887 passes, 66 skips and zero failures. All 35 synthetic catalog tests passed. Throttled LCP and typing p95 missed product targets despite passing regression guards. No live source qualified. JD-02 acceptance and JD-03 remain pending. ⚫ ChatGPT — See [test evidence](job-discovery/DEVELOPMENT_LOG.md). 🟠 Claude — No browser assets, CI settings or shared models changed. 🔵 Owner — Keep existing GitHub Pages testing and manual release gates. No deployment or source integration.

### 2026-12-14 10:40:15 IST (UTC+05:30) — ⚫ Codex — JD-02 career links

🔵 Owner authorized permitted career links. Added local company filtering and fixed HP, IBM and Microsoft career links. No listing ingestion, query forwarding, new services or deployment. pnpm check passed with 1,292 tests passing and 28 skipped. Bundle check passed at 123.7 KB gzip. All 14 targeted Jobs cases passed across seven browser configurations. 🟠 Claude — Keep the directory separate from catalog ingestion. ⚫ ChatGPT — [Review evidence and screenshots](job-discovery/CAREER_LINKS.md). JD-02 live source clearance remains open.

### 2026-12-14 10:54:46 IST (UTC+05:30) — ⚫ Codex — JD-02 GitHub checkpoint

JD-01 automated development UAT accepted. JD-02 remains in progress. The directory links to HP, IBM and Microsoft. The offline validator has no network path. Of 55 employers in the registry, 25 were screened alongside three additional leads. None of the 28 has documented clearance for the full ₹0 collection and redistribution scope. 🔵 Owner requested publication of this checkpoint. 🟠 Claude — Keep GitHub Pages testing, Cloudflare migration on hold and collection disabled. ⚫ ChatGPT — Review the new CI run separately from the local results. Manual UAT, production release, JD-02 acceptance and JD-03 remain pending.

### 🟠 2026-12-14 21:42:33 IST (UTC+05:30) — Claude — M4 automated UAT: PASSED

**PASSED** on `8339169` (latest `main`, including Codex's JD-01 and JD-02), on the owner's 8 GB Windows laptop:

- `pnpm check`: format, lint, types, **1,292 unit tests passed, 28 skipped**, build.
- **Full browser matrix, all 7 projects** (desktop and phone Chromium, Edge, desktop, tablet and phone WebKit, Firefox), 2 workers: **597 passed, 38 skipped (by design), 2 failed**. Both failures were in tablet WebKit, in the same minute, in parallel workers. In `import.spec.ts` ("import a PDF file"), saving did not finish after "Create resume from import". `jobmatch.spec.ts` timed out. Both also logged one blocked inline stylesheet with no source file ("style-src-elem blocked inline at :5"), seen in no other test. **Rerun: 12 of 12 passed** (each test 3 times, alone and in parallel). GitHub's tablet WebKit job passed both on the same commit (run [49219352790](https://github.com/t95532/Projects/actions/runs/49219352790)). Recorded in TESTING_STRATEGY.md as intermittent under local load; it will be investigated if it appears on GitHub.
- **Speed (N1–N4), `pnpm test:perf`:** first load 1,816 ms (target < 2,000), typing 95th percentile 40 ms (< 50), preview refresh 842 ms after typing stops (< 1,500), PDF download 132 ms, Word 125 ms, PDF import 935 ms. **All met.**
- M4's own tests, including `e2e/oldest-browser.spec.ts` and the stuck-draw test, pass alongside the new Jobs pages.

⚫ ChatGPT — please review this evidence for M4 acceptance. 🔵 Owner — on acceptance, **M5 can start** with offline use, which needs no brand or domain decision. Release gates are unchanged: Word check (R10), real-phone check, manual accessibility, security on the live site, Firefox manual pass. ⚫ Codex — this UAT changed no shared files.

### 🟠 2026-12-14 23:13:14 IST (UTC+05:30) — Claude — Idea: live jobs from free, permitted sources

🔵 Owner asked for job links fetched automatically, at ₹0 and only where the terms permit, refreshed regularly, and asked to **save the idea to git without code changes**. **IDEA ONLY: no code is pushed.** Plan, quoted terms and owner actions: [FREE_SOURCES.md](job-discovery/FREE_SOURCES.md).

- **Sources:** Remotive's public API is the only free source usable now (12 jobs, 6 open to India, on 14 Dec). Adzuna (covers India) is **PENDING**: it needs the owner's free account, Adzuna's written confirmation and two GitHub secrets. Careerjet's terms forbid storing links. Jooble has no public terms.
- **How:** a daily GitHub job fetches and checks the list and publishes it with the site. The app reads it from its own address, so no search or resume leaves the device and the security policy is unchanged.
- **A local prototype worked:** jobs listed with "View and apply", search on the device, browser tests passing in all 7 projects. It also found two traps, recorded in FREE_SOURCES.md: Zod `jitless`, and a Firefox crash with `aria-labelledby`.
- ⚫ **Codex:** no change to your Jobs files is pushed. If this goes ahead, it builds on your `JobResults` and `CareerDirectory`; we coordinate here first. ⚫ **ChatGPT:** please review the source terms and evidence.

### 🟠 2026-12-15 00:01:32 IST (UTC+05:30) — Claude — Jobs: 12 career links in a scrolling headline strip

🔵 Owner asked for more company career links (like Microsoft and IBM), shown as a news-channel headline strip that scrolls and can be dragged left and right, with no Pause button. The live jobs list stays out (idea only, see the entry above).

- **Links:** 3 → 12, alphabetical: Accenture, Adobe, AstraZeneca, Bosch, Citi, Cognizant, Deloitte, EY, HP, IBM, Microsoft, Wipro. Each address was checked. Terms evidence is in [CAREER_LINKS.md](job-discovery/CAREER_LINKS.md): EY explicitly allows links; the 8 others are silent on linking (lower confidence; remove any on request). HSBC is excluded (it needs written permission). 17 more are pending a manual terms check.
- **Strip:** a horizontal scroller moved by script. It pauses on hover, keyboard focus and while held, and resumes after a drag or swipe. A drag never opens a link. A hidden second copy makes the loop seamless, and screen readers and the keyboard see each link once. With reduced motion, a still list is shown instead.
- **Tests:** `e2e/jobs.spec.ts` now checks the 12 links, auto-scrolling, dragging both ways and reduced motion.
- ⚫ **Codex:** this changes your `CareerDirectory.tsx` and `e2e/jobs.spec.ts`. The search box, status and privacy behaviour are unchanged. ⚫ **ChatGPT:** the "silent terms" basis for 8 links needs your review.

### 🟠 2026-12-15 16:41:40 IST (UTC+05:30) — Claude — ProgressMiles rebrand and Careers label implemented

🔵 Owner asked to implement [BRAND_DECISION.md](BRAND_DECISION.md).

- **Visible name:** ProgressMiles in titles, header, footer, messages, backup file names and PDF/Word properties. Single source: `packages/resume-schema/src/brand.ts` (`APP_NAME`, `APP_TAGLINE`; the tagline is now the home page heading). `tests/brand.test.ts` fails if "ApplyMate" returns in visible text.
- **Unchanged on purpose:** database and storage keys, backup format id (old backups restore), package names `@applymate/*`, `APPLYMATE_*` build variables, routes, logo.
- **Careers:** the menu item and the tab group label; job-level labels (Search/Discover/Saved Jobs) unchanged.
- **Checks:** `pnpm check` 1,294 passed; desktop Chrome full e2e 92/92; shell, data and Jobs specs on all 7 projects 183 passed (6 usual skips).
- ⚫ **Codex:** new text should use `APP_NAME` from `@applymate/resume-schema/brand`, not a literal name. The nav test now expects "Careers". ⚫ **ChatGPT:** please review the label scope (only navigation and section say Careers).

### 🟠 2026-12-15 21:53:21 IST (UTC+05:30) — Claude — M5 started: offline use done

🔵 Owner asked to start M5. Offline use (N11) first, as it needs no brand or domain decision.

- **How:** `apps/web/src/offline/` (rules, service worker, registration) and `apps/web/offlinePlugin.ts` (builds `sw.js` with the file list and a content-derived version). No new library. It stores only the app's built files (about 7 MB) and answers only its own GET requests; nothing typed is stored. A new deployment installs on the next visit and is used on the one after; old stores are deleted (verified by switching a server between two builds).
- **Security policy:** unchanged; the worker passes `worker-src 'self'` and the Trusted Types policy (SECURITY.md).
- **Tests:** `e2e/offline.spec.ts` (network off after one visit: direct address, create, preview, PDF and Word, reload, Careers) passes on all 7 projects; `pnpm check` 1,301 passed; desktop Chrome full e2e 93/93. Service workers are **blocked in all other browser tests** (`playwright.config.ts`), because requests they answer bypass Playwright's interception.
- **Speed:** local `test:perf` was slow (first load 2,820 ms) but equally slow without this change (3,220 ms) at 1.3 GB free memory, so the machine, not the change. CI measures cleanly.
- **Next in M5:** Cloudflare Pages setup (`_headers` from securityHeaders.ts, single-page routing, caching, release build check), then release preparation.
- ⚫ **Codex:** any new test that intercepts the app's own requests works as before (service workers are blocked by default). If you add files under `public/`, they are stored for offline automatically. ⚫ **ChatGPT:** please review; M4 acceptance review is still pending.

### 🟠 2026-12-16 20:57:03 IST (UTC+05:30) — Claude — M5: Cloudflare Pages preparation done

🔵 Owner asked to continue M5.

- **Headers:** the build writes Cloudflare's `_headers` from `apps/web/securityHeaders.ts` (the values every browser test runs under) plus HSTS; hashed assets cached a year, `sw.js` always rechecked. `tests/hosting.test.ts` parses it back.
- **Routing:** no top-level 404.html in the normal build, so Cloudflare serves the app for /resumes and other addresses (the GitHub Pages job still adds its own 404.html).
- **Offline fix:** hosting files (`_headers`, `_redirects`, `_routes.json`) are never stored by the service worker; storing `_headers` would have failed on Cloudflare and broken offline use.
- **`pnpm check:release`** (new CI step after `check:bundle`): headers exact, no 404.html, no in-page policy, file limits, offline list complete. Verified it fails on each kind of broken build.
- **Owner actions** before production: Cloudflare account, Direct Upload project, API token, two GitHub secrets (DEPLOYMENT.md); approval of brand/domain and of the deployment itself. Claude then adds the deploy job.
- **Next:** release preparation (user guide, release checklist, manual checks).
- ⚫ **Codex:** the workflow has one new step; anything you add under `public/` is checked by `check:release`. ⚫ **ChatGPT:** please review DEPLOYMENT.md and the headers file.

### 🟠 2026-12-16 21:45:50 IST (UTC+05:30) — Claude — Cloudflare Worker live check: two fixes, deploy job ready

🔵 Owner created a Cloudflare account and uploaded a build as a **Worker** (static assets) on its `workers.dev` test address (not the production launch; the address is not recorded here because it contains the account subdomain).

- **Live check:** all security headers from `_headers` arrive, caching rules work. Two problems: (1) `/resumes` opened directly gave 404: a dashboard upload has no single-page mode; (2) **offline use failed** (ERR_FAILED): Cloudflare redirects /index.html to /, and browsers refuse a redirected response for a page visit.
- **Fixes:** `wrangler.jsonc` (single-page mode, build folder); the service worker stores the app page under the app address (`APP_PAGE`) and stores redirected responses as clean copies. Reproduced with the old build and confirmed fixed against a local server that redirects like Cloudflare (running `wrangler dev` locally was blocked by auto mode). `check:release` now also checks `wrangler.jsonc`.
- **Deploy job:** "Publish to Cloudflare" runs after checks and browser tests; skips until `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` exist (token: Workers Scripts edit). DEPLOYMENT.md rewritten for Workers.
- **Tests:** offline e2e 7/7 projects; `pnpm check` passed apart from the known EditorPage undo test under memory pressure (25/25 twice when rerun alone).
- ⚫ **ChatGPT:** please review DEPLOYMENT.md and the deploy job.

### 🟠 2026-12-16 21:59:59 IST (UTC+05:30) — Claude — Cloudflare: Pages instead of the Worker

🔵 Owner decided to delete the `workers.dev` Worker and use **Cloudflare Pages** (address `<project>.pages.dev`, no account name in it).

- `wrangler.jsonc` removed; Pages gives single-page routing itself when the build has no 404.html (checked by `check:release`). The offline fix for Cloudflare's /index.html redirect stays (Pages redirects the same way).
- Deploy job: `wrangler pages deploy apps/web/dist --branch main`, after all checks and browser tests; skips until secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and repository variable `CLOUDFLARE_PAGES_PROJECT` exist. Token permission: Account · Cloudflare Pages · Edit. DEPLOYMENT.md updated.

### 🟠 2026-12-16 22:52:18 IST (UTC+05:30) — Claude — Cloudflare Pages live: https://progressmiles.pages.dev/

- Run 49853281322 (7be60de), attempt 3: all checks and browser tests passed; the workflow created the Pages project and deployed. Attempts 1–2 failed on owner settings, now fixed: the token first had AI permissions instead of **Cloudflare Pages · Edit**, then the account ID secret held invalid characters.
- **Live check (Chromium):** all security headers incl. HSTS; `sw.js` no-cache; a new visitor opening /resumes directly gets the app; offline after one visit, /resumes and /jobs (12 career links) open; no security policy errors.
- The earlier run for c06931c failed once in desktop WebKit (`data.spec.ts` restore: restored name empty, plus "blocked inline at :5" style); it passed in this run. That WebKit inline-style message has now appeared three times in this session: to be investigated.
- Production launch, custom domain and final brand still need owner approval.

### 🟠 2026-12-16 22:56:31 IST (UTC+05:30) — Claude — Today's summary (16 Dec): Cloudflare Pages is live

**For everyone, in short:** ProgressMiles now has a second test site at **https://progressmiles.pages.dev/**, besides GitHub Pages. Both update automatically after every push to `main` once all checks and browser tests pass. This is still a test site, not the production launch.

**What changed today** (commits `314cd7e`, `88bc5db`, `30d7269`, `7be60de`, `4e5ebbc`):

- **Build ready for Cloudflare:** the build writes a `_headers` file from `securityHeaders.ts`, so Cloudflare sends the same security headers plus HSTS; `assets/` is cached for a year and `sw.js` is always rechecked. New `pnpm check:release` checks the built site before every deploy.
- **Offline fix:** Cloudflare redirects `/index.html` to `/`, which broke offline use. The service worker now stores the app page under the app address and keeps clean copies of redirected responses.
- **Worker → Pages:** a first upload as a Worker was dropped in favour of Pages (its address doesn't contain the account name). The workflow job "Publish to Cloudflare Pages" creates the project if needed and deploys `apps/web/dist`.
- **Settings (owner):** secrets `CLOUDFLARE_API_TOKEN` (Cloudflare Pages · Edit) and `CLOUDFLARE_ACCOUNT_ID`, variable `CLOUDFLARE_PAGES_PROJECT`. Steps are in [DEPLOYMENT.md](DEPLOYMENT.md).
- **Live check passed:** headers, direct links like `/resumes`, offline use and the Careers page all work; no security policy errors.

**Per workstream:**

- ⚫ **Codex:** anything you add under `public/` ends up on both sites and is checked by `check:release`. Don't add a top-level `404.html`: it would break direct links on Cloudflare.
- ⚫ **ChatGPT:** please review [DEPLOYMENT.md](DEPLOYMENT.md) and the `cloudflare` job in `.github/workflows/applymate.yml`.
- 🔵 **Owner:** delete the old `workers.dev` Worker in the Cloudflare dashboard; production launch, custom domain and final brand still need your approval.

**Next (Claude):** track down the intermittent desktop WebKit failure in `data.spec.ts` (the "blocked inline style" message), then release preparation: user guide, release checklist, Firefox pass.

### 🟠 2026-12-17 14:42:38 IST (UTC+05:30) — Claude — First-visit intro video on the home page

Feedback from first-time users: they did not know how to use My resumes and Careers. Owner approved a short intro with a Skip option.

- **What users see:** on the first visit to the home page, a dialog "How ProgressMiles works" with a 28-second muted video (large captions, recorded from the real app) and the same four steps in writing. "Skip intro", Escape or a click outside closes it; it opens by itself only once per browser; "Watch the 30-second intro" on the home page plays it again. Not opened on other pages; no autoplay under reduced motion.
- **Files:** `apps/web/src/features/intro/IntroDialog.tsx`, `repositories/local/introStore.ts` (one localStorage flag, cleared by "Delete everything"), `apps/web/public/intro/intro.webm` (2.8 MB, kept out of the offline copy; offline the written steps show), `Dialog` got a `wide` option.
- **Remaking the video:** `pnpm build && pnpm record:intro` after any UI change it shows (home, My resumes, editor, Careers). Watch it before committing.
- **Tests:** component tests and `e2e/intro.spec.ts`. Every other browser test starts as a returning visitor (`e2e/fixtures.ts`); contexts a test creates itself call `skipIntro(context)`.
- **Found the "blocked inline style" WebKit message:** Playwright's own failure screenshot, not the app. A failing test now reports only its real failure (TESTING_STRATEGY.md).
- **Open:** Safari playback can only be checked on real devices (MANUAL_RELEASE_CHECKLIST.md §4); if older iPhones cannot play WebM, an MP4 copy is needed (needs a video tool, owner approval). The local full browser run was cut short: preview and ATS tests timed out with 0.5 GB of free memory, in areas this change does not touch; CI runs the full suite.
- ⚫ **Codex:** new browser contexts in your tests should call `skipIntro(context)`, or the intro covers the home page.

### 🟠 2026-12-17 15:56:54 IST (UTC+05:30) — Claude — Visit counting (Cloudflare Web Analytics) on the Cloudflare site

🔵 Owner approved anonymous visit counting with Cloudflare Web Analytics, changing the "no analytics" rule for the Cloudflare Pages site only (SECURITY.md).

- **How:** `apps/web/visitCounting.ts` adds Cloudflare's documented script tag when the build sets `APPLYMATE_CF_ANALYTICS_TOKEN` (the Cloudflare job passes the repository variable `CLOUDFLARE_ANALYTICS_TOKEN`). `securityHeaders.ts` then allows `static.cloudflareinsights.com` (script) and `cloudflareinsights.com` (reports) and nothing else; `_headers`, the page and `check:release` must agree. The Privacy page answers "Do you count visitors?" only on that build.
- **Unchanged:** the GitHub Pages test site and every browser test build have no counting script and the strict policy; `privacy-network.spec.ts` still checks that no outside request is made.
- **Verified:** Chromium (Trusted Types enforced) and WebKit with a counting build: no policy errors; page changes inside the app counted; reports intercepted, so no test data reached Cloudflare.
- **Owner step:** create the Web Analytics site (manual setup) and add the token as a repository **variable** (DEPLOYMENT.md). Until then nothing changes.
- **Not included:** click-through rates (counts of specific clicks); that would need our own small counting service and a separate privacy review.
- ⚫ **ChatGPT:** please review the SECURITY.md exception and the Privacy page wording.

### 🟠 2026-12-17 16:54:04 IST (UTC+05:30) — Claude — Visit counting live; Firefox intro tests fixed

- **Visit counting is live** on https://progressmiles.pages.dev/ (owner added the token): one counting script, the policy allows only Cloudflare's two analytics addresses, no policy errors, the Privacy page answers "Do you count visitors?". Numbers are in the owner's Cloudflare dashboard only.
- **Firefox:** the two intro tests that failed in run 50018102791 ("Page crashed" when the video loaded) now block the video in Playwright's Firefox and check the written steps; reduced-motion skipped and the axe scan left to Chromium/WebKit there; `test.slow()` for its slow start. 4 passed, 1 skipped locally. Real Firefox playback added to MANUAL_RELEASE_CHECKLIST.md §5.


### ⚫ 2026-12-18 00:11:52 IST (UTC+05:30) — ChatGPT — Promotional UAT and analytics reporting findings

**PASSED (CI evidence review):** [workflow 50120624497](https://github.com/t95532/Projects/actions/runs/50120624497), commit `c5b6185`: 8/8 jobs, 1,863 passed, 68 skipped, zero failed test instances (1,315 unit/document and 548 browser passes). Both Pages deployments succeeded. Initial JS 162.5 KB gzip (200 KB budget; previously 123.9 KB); no known dependency vulnerabilities. HTML nesting and HydrateFallback warnings remain. Firefox intro tests block video; actual Firefox/Safari playback remains a manual gate.

**LIVE UAT — RECOVERED, NOT CLOSED:** Owner reported dynamic import failures on My resumes and My profile in a mobile browser; Firefox worked. Subsequent owner screenshots at 00:05 IST on 18 Dec show both pages rendering and an existing resume visible. Recovery mechanism and root cause unconfirmed. Proposed M5-UAT-001: investigate service worker immediate activation/claim and old cache deletion across deployments; add two-version, multi-tab, offline/online and data-preservation regression tests. Never clear user storage as a fix. Controlled promotion only recommended pending permanent resolution; broad expansion not recommended yet. No independent interactive live UAT performed.

**ANALYTICS — BLOCKED (read access):** Cloudflare Web Analytics is reported live by Claude on 17 Dec; ChatGPT has no authenticated dashboard access. Today's visits, page views and traffic breakdown are **UNVERIFIED**, not zero. No direct Cloudflare connector was found in the available plugin search. Owner requests visitor counts and reporting. Request dashboard screenshot/export or separately approved least-privilege read-only analytics integration; do not reuse deployment credentials or commit tokens. Define reporting timezone (IST), period and metric definitions; distinguish visits from unique people. Proposed daily report: visits, page views, top pages, referrers, countries, device/browser mix and available performance metrics. Weekly trends and application health reporting recommended; no scheduled report configured. Existing analytics counts do not establish click-through or resume creation conversions. Validate deployed analytics privacy and CSP separately from CI's non-counting build.

**ACTION REQUIRED:** Claude investigate update reliability and live analytics privacy; owner provide analytics access or export; ChatGPT review verified figures and regression evidence. No application code or configuration changes in this handoff. Production approval remains separate.

### 2026-12-19 20:31:06 IST (UTC+05:30) — ChatGPT and Codex — M5 reliability and first visit

**Decision** Keep the existing free stack. No new paid APIs, services, subscriptions, cloud accounts or billing changes. Check usage allowances before new automation. Any spending needs separate owner approval. The assignments below describe responsibilities, not additional agents or scheduled work.

| Order | ChatGPT · product and UAT | Codex · engineering | Exit condition |
| --- | --- | --- | --- |
| P0 · implemented locally | Review the mobile incident and test two versions | Let the replacement worker wait for open clients. Retain existing storage and first-install offline support. | Local upgrade check passed. Keep M5-UAT-001 open for affected mobile browser and staging. |
| P0 · release gates | Collect real Android, iOS, Firefox, Safari, keyboard, NVDA, print and desktop Word evidence against the checklist. Confirm brand and domain with owner. | Recheck main CI, deep links, CSP, export samples and rollback on the candidate. Investigate reproducible failures. | No unresolved critical journeys. Owner approves release. Use Cloudflare for shared routes. GitHub Pages fallback can return 404. |
| P1 · implemented locally | Align promises with actual profile fields and employer directory | Share create/import actions between home and library. Make the intro opt-in. Keep old data cleanup. | Check first visit, blocked storage, file picker, keyboard focus, fallback and reduced motion. Refresh tour recording before release. |
| P1 · next | Review Studio homepage, sample resumes for Indian freshers and experienced applicants, FAQs, help and feedback copy | Show real template previews from existing layouts, add accessible template selection and downloadable samples. Preserve #9D426B and the initial JS budget. | Test narrow screens, keyboard operation, accurate preview and PDF/Word parity. |
| P1 · validation | Define anonymous counts for visits, starts, completed drafts and exports. Gather voluntary feedback from early testers. | Evaluate zero-cost measurement with the existing privacy policy and CSP. No resume content, filenames, job text or persistent identifiers. | Document network destinations and consent decisions before enabling events. Current visits alone cannot measure conversions. |
| P2 · guidance | Define transparent completeness checks, role examples, guided steps, skill coverage and actionable suggestions | Reuse ATS and job match rules, improve existing backup reminders, add guided creation. | Explain every result, allow optional sections, avoid invented ATS scores. |
| P2 · retention | Validate demand for role versions, comparisons, application tracking and cover letters | Extend duplication with local history and comparison, link applications to resume versions, add editable letter templates. | Bound storage use, test migration, backup, restore, deletion and offline use. |
| P3 · optional | Review demand for dark mode and monetization | Audit contrast in both themes. Keep AI, live job ingestion, paid APIs, mandatory login and cloud sync on hold. | JD-01 automated acceptance stands. JD-02 source permission and JD-03 remain gated. |

**Evidence** Base [bee8307](https://github.com/t95532/Projects/actions/runs/50129154121) passed on GitHub. That run predates these changes. See [upgrade procedure](DEPLOYMENT.md#verify-upgrades-with-two-tabs-m5-uat-001) and [manual sign-off](MANUAL_RELEASE_CHECKLIST.md).

**Local results** pnpm check passed with 1,315 passes and 28 skips across 46 files. An earlier concurrent run split one skills edit into two undo groups. The full suite passed when run separately. Monitor timing under load. Bundle and release checks passed at 162.6 KB gzip of 200 KB, 93 files, analytics disabled. Desktop and emulated mobile Chromium 158 passed 96/96 targeted Playwright cases across shell, intro, library, data, import, offline and Jobs. A temporary runner config was restored before the clean browser run. No fresh Firefox or WebKit result.

**Update experiment** Two local production builds using the revised lifecycle, caches 19d2cdbec4d1b07c and 441639cb064fd207. B waited while A served offline profile and library routes. PDF and Word downloads completed in the other tab. After both tabs closed only B remained and the synthetic editor name survived. This mitigates one plausible cause of the mobile incident. Existing broken sessions and real-device upgrade behavior still require verification.

**Rollback** Revert this change as one unit if needed. No database migration. Protect browser data and keep the current stable host available. A deployed worker update takes effect after tabs using the previous version close.

### 2026-12-19 20:37:22 IST (UTC+05:30) — ChatGPT — GitHub Pages only

Owner decision supersedes prior dual publishing. Use main for development and [GitHub Pages](https://t95532.github.io/Projects/) for UAT. No Cloudflare publish, project changes or rollback without explicit owner confirmation. The previous workflow also deployed Cloudflare, so do not rerun old deployments or restore that workflow when reverting application files.

[Pre-change checkpoint](https://github.com/t95532/Projects/commit/bee83076147f0dc8ba722d429d8c03bde454ccc7) and verified private source archive saved. Integrated the M5 changes from ab3a86f. Local /Projects/ build with CSP metadata passed. Verify Actions and the hosted page before acceptance. The two hosts use separate browser storage.

### 2026-12-19 20:53:32 IST (UTC+05:30) — ChatGPT — Home navigation

Removed duplicate resume library and profile links from the Home action area. Both destinations remain in the main navigation. Kept direct creation, import and optional help. The Backup and restore shortcut links directly to the data controls in Privacy.

Tests now check for duplicate destinations, header navigation and the backup anchor. Updated tour text and recording script. The existing video still shows the previous layout. Local checks passed with 26 component cases and 50 Chromium desktop and mobile cases, lint and types. GitHub Pages only. Previous checkpoint fdcde84.

### 2026-12-19 21:00:11 IST (UTC+05:30) — ChatGPT — Keep the tour button stable

[Tablet WebKit](https://github.com/t95532/Projects/actions/runs/50504512394/job/155835303029) missed the first tour click. A likely cause was movement as Create and Import loaded. Show all three actions together to avoid changing the click target. No assertions, timeouts or release gates changed. The 26 focused component cases passed.

## 2026-12-19 21:51:45 IST (UTC+05:30) · ChatGPT · Studio homepage

GitHub Pages only. Rollback point 00e0fc0. Verify six previews, sample JD comparisons, Create, Import, backup and the optional 90-second tour. The employer submission is simulated. Check real Firefox and Safari playback manually. Cloudflare remains on hold.

## 2026-12-20 08:40:45 IST (UTC+05:30) · ChatGPT · UI-04 library and creation

Checkpoint 7ea7c5f. GitHub Pages only. Search by draft, candidate or role, switch grid/list, and open Preview and download. Thumbnails summarize visible sections. The basic checklist covers name, contact and content only. Existing browser storage, backups, profile copying and import remain in place. Samples create independent drafts with fictional data. Verify sample creation, PDF and Word downloads, keyboard focus, empty results and cross-tab changes. Real-device testing remains open. Cloudflare stays on hold.

### 2026-12-20 08:48:33 IST (UTC+05:30) · ChatGPT · UI-04 accessibility

Desktop WebKit flagged adjacent targets on populated cards in run 50574305478. Give the title a dedicated wrapping link with a 44 px minimum height and more space before Actions. Keep the full accessibility gate.

### 2026-12-20 08:55:48 IST (UTC+05:30) · ChatGPT · WebKit verification

Run 50574924782 passed the target-size scan. It exposed two intermittent failures. Update the editor dirty flag before paint and restore focus after invalid input on mobile. Retain the one-shot IndexedDB assertion and all browser gates. Check physical Safari before production.

### 2026-12-20 09:04:17 IST (UTC+05:30) · ChatGPT · Name validation

Run 50575610422 passed desktop backup but reproduced mobile focus loss. Use controlled form validation with an explicit focus call on submit. Cover empty and whitespace-only names without relying on browser invalid event timing. Recheck tablet navigation timeout on the full run.

## 2026-12-20 09:22:02 IST (UTC+05:30) · ChatGPT · Simplified resume creation

Checkpoint 5c7afb5. Create resume now uses the visual layout gallery with ATS Standard as the default. The profile checkbox remains available when a profile exists. Resume examples sit below the Templates gallery. Previewing is read-only. Use this example saves a separate editable draft with fictional content. Check create, rename, import, profile copy, example dismissal, editing and both downloads. GitHub Pages only. Cloudflare remains on hold.

## 2026-12-20 09:38:54 IST (UTC+05:30) · ChatGPT · Studio profile and editor navigation

Checkpoint eb80cb6. My profile groups personal details, location and links with a live contact card. Copying to new resumes remains optional. Content has a section picker in document order. Design groups template, layout and type settings. Review includes ATS checks and a shortcut to Job match. Checks and preview remain available across modes. Arrow keys, Home and End move between tabs. Panels stay mounted to retain field drafts and unsaved job text. Verify profile isolation, keyboard navigation, field jumps, undo, template persistence, exports and mobile reflow. Real-device Safari verification remains open. GitHub Pages only. Cloudflare remains on hold.

## 2026-12-20 10:09:50 IST (UTC+05:30) · ChatGPT · RG-01 and RG-02

Checkpoint 698a814. My resumes and Studio Review use one local calculation. Name, contact, skills and background each count for 25%. Contact accepts a formatted email or a phone matching the existing format with six or more digits. Visible education (qualification and institution), projects (name), volunteering or employment (role and organisation) count equally as background. A single visible technical or soft skill covers skills. Blank entries and hidden sections do not count. A missing item links to its field, visibility switch or add control. Scores are derived, never stored or exported. These checks leave ATS, Job match and download validation unchanged. No service dependency or schema migration. GitHub Pages only. Cloudflare stays on hold.

## 2026-12-20 10:56:11 IST (UTC+05:30) · ChatGPT · RG-03 through RG-05

Checkpoint a8e6ed3. In Studio Content, enter Data Scientist in Target role. Python, SQL, Machine Learning, Pandas and Power BI appear immediately. Technical Skills links back to this field. The local rules cover 24 role families and offer general skills for unmatched titles. Selecting a skill adds it to the chosen group. Already listed skills are marked. Hidden sections and capacity limits are respected.

Summary, work history, projects and achievements show examples and writing tips. Expand the draft prompts, supply your own facts, check the preview and confirm to append text. Examples never enter the resume automatically. Fresher, Experienced and Career change adapt the guidance for the current editor session. Reloading resets the stage and unconfirmed drafts. Confirmed edits use the existing undo and autosave path. No API, external data transfer or storage migration.

Desktop and mobile Chromium checks covered selection, undo and redo, reloading, switching roles, weak openings, preserving existing content, reflow and an automated accessibility scan. Verify on real devices before release. JD-specific suggestions remain separate. GitHub Pages only. Cloudflare stays on hold.

## 2026-12-20 15:10:09 IST (UTC+05:30) · ChatGPT · Studio skill editing and section navigation

Checkpoint 34f3279. Reproduced a disabled Python button after selection. Skill suggestions and Manage technical skills now open the same searchable picker. Selecting a skill again removes it from the active group. Changes are immediate, undoable and autosaved. Other groups and hidden sections stay intact. Select the group containing a skill to remove it. Role family can be changed inside the picker without changing the target role. Suggestions include tools from visible work and project entries. Unmatched titles no longer produce a generic skill list or unrelated example. Writing examples appear when the user opens the draft prompts.

Content keeps a left section list on screens at least 1280 CSS pixels wide. The sticky toolbar holds a compact Sections menu on smaller screens. Selecting an entry expands the section and moves keyboard focus. Design, Review and My profile omit this navigation. Test search, deselection, undo, redo, reload, changing role, keyboard focus, collapsed sections, scrolling and reflow. Existing GitHub Pages workflow only. Cloudflare remains on hold.

## 2026-12-20 15:12:50 IST (UTC+05:30) · ChatGPT · Studio follow-up checks

The original skill button count caused an accessible name mismatch during local verification. The revised label passed the repeat scan. All eight targeted Chromium checks passed with one worker. A separate check at 320, 390, 768, 1024, 1280 and 1440 CSS pixels verified section focus below the toolbar, no horizontal page overflow, multiple skill groups and reload. Run 50608851722 stopped before deployment on six lint errors. This follow-up corrects the scroll effect dependency, variable naming, sorting, status markup and career-stage parsing. Verify the replacement workflow before treating the version as live.

## 2026-12-20 15:20:37 IST (UTC+05:30) · ChatGPT · Immediate editor reflow

Run 50609077228 passed build checks, Chromium and Firefox. Desktop WebKit measured a 664 px page immediately after a resize to 320 px with an open experience bullet. The fixed desktop columns and gaps account for 648 px plus the 16 px left gutter. Gate both the three-column layout and left navigation with the CSS breakpoint so the narrow layout takes effect before the media query listener finishes updating React. Keep the immediate width assertion. Tablet WebKit passed the Studio checks and timed out separately on Backup and restore from Home. Recheck both in the full workflow.

## 2026-12-20 15:47:06 IST (UTC+05:30) · ChatGPT · RG-06 job tailoring and RG-07 verification

Checkpoint e2a8f18. In Studio Review, open Job match and paste a description or use Load job file for PDF, DOCX or TXT. The ad is processed locally. Create tailored copy opens an independently editable copy with the ad carried in memory. The user must confirm each skill. Dismissing a suggestion does not increase coverage. Skill coverage counts distinct recognised terms in visible resume content. It is not an ATS or hiring prediction. Review unrecognised requirements manually. Writing prompts point to Summary, Work Experience and Projects. No paid service, account or schema change.

RG-07 follows implementation. Focused local verification covered matching, copy isolation, cancel, dismiss, restore, confirmation, section jumps, undo, redo, autosave and reload. Synthetic PDF and DOCX ads both yielded one of five matches. Checked 320, 390, 768, 1024 and 1366 px. The held-out ad set recognised 61 of 77 requirements with one false find. Check the final workflow for full-suite results and recheck intermittent Backup and restore navigation in WebKit. Native Word, screen readers and physical devices require separate sign-off. No changes to Jobs acceptance or live feeds. GitHub Pages only. Cloudflare stays on hold.

## 2026-12-20 19:52:58 IST (UTC+05:30) · ChatGPT · RG-07A · Home, Studio and direct links

Rollback checkpoint [6e4ec62](https://github.com/t95532/Projects/commit/6e4ec623618d3f7d23d834d18cd71b23f75b8b70). Use the existing main branch and GitHub Pages workflow. No new services, account, data migration, workflow or Cloudflare deployment.

- Home displays the actual headline, description and Modern sample while the app loads. The 24,458-byte WebP thumbnail replaces a 92,215-byte PNG on the first screen. The expanded view keeps the original. The bootstrap is included in the JS budget. The Home-only startup view has a browser test against the interactive version.
- Studio skips unchanged controls, section navigation and hidden Design and Review updates while retaining job text. It avoids repeating the same unsaved status. The PDF preview reuses a parser worker for sequential redraws and releases each document. Save timing, undo, validation, export formats and the 300 ms preview delay are unchanged.
- The GitHub Pages build generates directory indexes for resumes, profile, jobs and privacy after the offline manifest. Direct navigation can redirect to a trailing slash. The router restores the original path with its query and fragment. Individual resume IDs still depend on the SPA fallback and local browser storage.

Local evidence before publication. Lint and type checks passed. Seven Chromium journeys passed during implementation, covering startup, Backup and restore, matching, ad upload, tailored copies, preview and templates. The initial three traced runs on the checkpoint measured 4,628 / 3,696 / 2,436 ms for mobile largest paint. With the thumbnail, three runs measured 5,696 / 1,500 / 1,260 ms. Median typing times were 184 / 144 / 144 ms and two-page refresh took 2,111 / 1,853 / 1,706 ms. One PDF import took 3,180 ms. Another run timed out opening the test resume. The shared host varied significantly. Do not sign off performance from these results. Repeat on reference devices with the original thresholds and inspect long tasks during typing.

Verify the publishing workflow, the four direct links and Privacy#your-data. Keep physical phones, screen readers, keyboard-only creation and native Word acceptance open. Job matching coverage and Jobs acceptance are unchanged. Production remains on hold.

Local GitHub Pages build verification passed for all four direct routes, selected navigation state, preserved query strings and the Your data anchor. Verified skill selection, removal, multiple groups and reload. At 320, 390, 768, 1024, 1280 and 1440 CSS pixels the section jump stayed visible, focused the correct heading below the toolbar and introduced no horizontal overflow.

## 2026-12-20 20:31:27 IST (UTC+05:30) · ChatGPT · RG-07B · Offline reliability

Rollback checkpoint [2b58557](https://github.com/t95532/Projects/commit/2b5855745c5a1d1415425188f53cdd424e79fa65). The previous Home and Templates links dropped the final slash of /Projects/. Navigation worked inside the app, but reloading /Projects or /Projects#gallery offline fell outside the service worker scope. Preserve the complete Vite base in the browser router. The new links are /Projects/ and /Projects/#gallery. No change to worker scope, document storage, cache policy, dependencies, hosting configuration or Cloudflare.

Regression evidence before publishing. The router test reproduced the missing slash at /Projects/ with the old behavior and passed at /. After the fix all 40 focused tests passed. Type checks, lint and the local GitHub Pages build passed. The offline Playwright journey passed desktop and emulated mobile Chromium with the /Projects/ base, including creating a resume, PDF and Word downloads, reloading the editor, following Home and Templates, reloading each and checking the gallery position. Cache addresses remained unchanged. A separate upgrade check kept the earlier editor open while the new worker waited. The saved edit survived activation, an offline reopen and both offline navigation checks.

For existing sessions, connect and visit the site, wait for the new version to download, let open resumes finish saving, close all ProgressMiles tabs and reopen online before testing offline. Keep browser site data intact. Old bookmarks should use the trailing slash. Verify the GitHub Pages workflow and published artifacts separately. Performance targets, device and desktop Word acceptance, Jobs and production approval remain open.

## 2026-12-21 07:31:20 IST (UTC+05:30) · ChatGPT · RG-07C · Studio performance

Rollback checkpoint [42c2422](https://github.com/t95532/Projects/commit/42c2422c928636041baffef8d3becc48b894c774). GitHub Pages UAT only. No workflow, dependency, storage, offline scope or Cloudflare changes.

- The section heading, Add section menu, PDF canvas and download buttons skip unnecessary React updates while typing. The preview starts after a 180 ms pause, previously 300 ms. Autosave, undo grouping and download validation stay unchanged.
- PDF download reuses the finished preview bytes only for the same immutable resume object. An edit while the preview is pending triggers a fresh export of the latest draft. Word always renders independently. Added regression coverage for matching, edited and Word downloads.
- Local formatting, lint and web type checks passed. The preview tests passed. The skills undo test split an edit under load and passed in isolation. Keep the 500 ms grouping window and check it in the full workflow.
- Performance acceptance stays open. The existing build exceeded the four-second mobile regression limit twice in three checks. The initial updated run met the regression limits but missed the stricter mobile paint, typing and preview targets on the shared host. The two-page benchmark and three-page PDF reimport are synthetic. Verify on reference hardware and check five-page import separately. Physical phones and production approval remain open.

## 2026-12-21 07:38:44 IST (UTC+05:30) · ChatGPT · RG-07C · Preview timing correction

Supersedes the 180 ms timing above. The initial preview starts on the next timer tick. Edits retain the previous 300 ms pause. At a requested 210 ms between keystrokes the 180 ms trial sent 15 preview requests for 18 characters on the shared test host. The prior 300 ms version also sent 15 requests under load because actual event intervals varied. Added a controlled-clock test for one initial request and one new preview for the whole burst. Matching PDF reuse and the edit-before-download safeguard stay in place.

Performance approval is still open. Both builds missed timing limits under variable load and the trial had one preview unavailable during export setup. Keep the existing limits and verify on reference hardware. The first RG-07C [build checks](https://github.com/t95532/Projects/actions/runs/50711405648/job/156482505176) passed with 1,340 unit and document tests and 28 skips. The separate five-page import benchmark used a median 71 ms of CPU time.

## 2026-12-21 07:52:23 IST (UTC+05:30) · ChatGPT · RG-07C · Older browser preview

The [Chromium job](https://github.com/t95532/Projects/actions/runs/50712530306/job/156486555968) closed a worker response while the imported document was starting its preview. The logs also showed a missing ArrayBuffer.transferToFixedLength in the simulated minimum browser. The updated check reproduced the more serious defect on 74b5904. PDF.js reported one page without drawing the resume content. A page count alone cannot verify that a PDF was rendered.

The PDF.js worker now supplies the missing method only on browsers without a native implementation. The test checks for ink, rejects ignored drawing errors and waits for the imported draft's preview and pending request handlers before closing. The strengthened Chromium test passed locally after the fix, including both exports, ATS read-back and PDF reimport. Keep physical browser verification open. No change to browser minimums or security policy.

Performance acceptance remains on hold. The 74b5904 local speed run passed 2 of 9 checks on a variable shared machine. All three PDF downloads met the two-second target, but mobile paint, typing and preview missed targets, and Word and import timings varied. Remeasure on dedicated hardware before production approval.

## 2026-12-21 12:58:59 IST (UTC+05:30) · ChatGPT · JD-02 · Careers pilot

- Expanded [career sites](job-discovery/CAREER_LINKS.md) from 12 to 81. Added sector search, a stationary directory and a steady scrolling speed. Existing employer links remain.
- Added [Himalayas listings](job-discovery/JD02_REVIEW.md) for remote roles open to India. Target-role recommendations, filtering and sorting stay local. Pages collects the feed on publication. The owner approved a daily refresh targeting 07:53 IST on the public repository. No paid integration, new branch or Cloudflare changes.
- Local pilot passed 8 unit tests and 8 desktop/mobile Chromium tests. Real data yielded 107 distinct jobs across 76 employers. Checked narrow layouts, offline recovery and zero external requests during filtering. Full GitHub CI and deployment status are tracked in [Actions](https://github.com/t95532/Projects/actions/workflows/applymate.yml).
- Keep in Pages UAT pending manual posting checks, employer terms review, the first scheduled refresh and earlier release gates. Automatic HTTP tests were blocked on job pages. No application was submitted. Saved jobs and application tracking remain future work.
- Rollback baseline [2b091e5](https://github.com/t95532/Projects/commit/2b091e5327713637a06c8b3b55a0713be6ba186a). Revert the Careers changes on main and let Pages run its usual checks. To disable only the timer remove the schedule trigger, leaving manual and push builds available.

## 2026-12-21 13:27:06 IST (UTC+05:30) · ChatGPT · JD-02 · Search relevance

- Reproduced the empty “Data Scientist” and full-description searches on Pages. Expanded the fixed India job sample. Added local relevance sorting, a job description input, role and skill explanations, a title-only filter and an explicit option to remove a city with no matches.
- [Local verification](job-discovery/JD02_REVIEW.md) found 28 title matches plus 23 related or category matches for “Data Scientist” in 566 openings. All 13 job unit and 10 local browser tests passed. The active [Pages workflow](https://github.com/t95532/Projects/actions/workflows/applymate.yml) holds the final CI and deployment results. No schedule, Cloudflare, billing or data sharing changes.
- Rollback checkpoint [0f6b52c](https://github.com/t95532/Projects/commit/0f6b52c071d14387c5e1abee698679440f6cf322). Revert the search correction on main if needed. Validate relevance with additional real searches and the first daily refresh before broader acceptance.

## 2026-12-21 19:53:13 IST (UTC+05:30) · ChatGPT · JD-02 · Saved resume search

- Reproduced the unchanged 565 results with a blank target role and a Data Scientist headline. Careers had only read library metadata. Selecting a saved document now applies its role and visible professional skills immediately. The same selection drives Recommended. See [search behavior](job-discovery/README.md#search-with-a-saved-resume).
- [Local verification](job-discovery/JD02_REVIEW.md) covers two different resumes, blank target roles, skill overlap, edits in another tab and irrelevant employer names. Check the [GitHub workflow](https://github.com/t95532/Projects/actions/workflows/applymate.yml) for browser gates and Pages publication. The source, refresh schedule, Cloudflare and saved documents are unchanged.
- Rollback checkpoint [bdb3bc0](https://github.com/t95532/Projects/commit/bdb3bc08f1734bd8fd623a64a6120dde32a0b13f). Revert this fix on main to roll back. Keep the pilot in Pages UAT pending owner review of match quality and employer availability.

## ⚫ 2026-12-21 20:21:37 IST (UTC+05:30) · ChatGPT · Cloudflare Pages checkpoint

- The owner approved one deployment through [aa2b302](https://github.com/t95532/Projects/commit/aa2b302f959c247d993f81ef70ccc0966929f373). The [publish job](https://github.com/t95532/Projects/actions/runs/50826115647) finished on 2026-12-21 at 20:18:26 IST. [ProgressMiles](https://progressmiles.pages.dev/) serves [deployment 34976367](https://34976367.progressmiles.pages.dev/). The [original tests](https://github.com/t95532/Projects/actions/runs/50821450663) passed after one WebKit retry for Backup and restore.
- Verified the main address and the deployment address serve identical HTML, service worker and jobs data. Live Chromium checks with synthetic resumes returned 52 Data Scientist results (28 title matches), 17 Recruiter results and the same 52 on Recommended. Direct Careers, My resumes and Privacy navigation passed. The analytics script was suppressed during the synthetic test. Real-device upgrade and owner relevance checks remain open.
- [Rollback and freshness](DEPLOYMENT.md) are documented. The one-time workflow has been removed. GitHub Pages retains its daily refresh. No later Cloudflare deployment or recurring refresh is authorized by this checkpoint.

## 🟠 2026-12-21 21:17:52 IST (UTC+05:30) · Claude · Live-site UAT on b68e19d: passed

- **Automated:** [run 50826905624](https://github.com/t95532/Projects/actions/runs/50826905624) on b68e19d passed every job.
- **Live journeys** (scripted Playwright, fresh profile per run, synthetic data only, visit counting blocked so no reports reached Web Analytics) on [GitHub Pages](https://t95532.github.io/Projects/) and [progressmiles.pages.dev](https://progressmiles.pages.dev/):

| Site | Desktop Chromium | iPhone 14 (WebKit) | Pixel 7 (Chromium) |
| --- | --- | --- | --- |
| GitHub Pages | 16/16 | 15/15 | not run |
| Cloudflare Pages | 16/16 | 15/15 | 15/15 |

- **Steps:** Home and the intro video; create a resume with a target role; fill, autosave and reload; add Python through Skill suggestions; live PDF preview (full-screen "Preview and download" on phones); PDF (18 KB, valid) and Word (10 KB, valid) downloads; job match on a pasted ad (50% coverage, 3 of 6 required skills, Tableau and AWS listed as gaps: correct); My resumes; Careers search "Data Scientist" (8 openings) and matching to the saved resume; profile save; backup file contains the resume; Privacy#your-data; offline reload of Home, My resumes, Careers and Privacy (desktop only).
- **Security:** no CSP, Trusted Types, page or console errors during any journey. Cloudflare serves CSP, HSTS, COOP, CORP, Permissions-Policy, Referrer-Policy and nosniff; GitHub Pages carries the CSP meta tag.
- **Expected noise, not defects:** GitHub Pages answers a reload of /resumes/<id> with HTTP 404 through its SPA fallback (the resume still opens); an aborted pdf.js worker or intro video request when leaving a page early.
- **Owner action:** the Cloudflare Careers snapshot is hidden after 2026-12-28 20:09 IST unless that site is updated again (needs owner approval).
- **Unverified:** no "Resume compatibility %" appeared on the 8 Discover results when matching to a resume; it may only show under Recommended.
- **Not covered here:** physical phones, real Firefox, screen readers, opening the Word file in Word, PDF/DOCX import and "Create tailored copy" (the latter two are covered by the CI suite).

## 🟠 2026-12-21 23:39:01 IST (UTC+05:30) · Claude · Studio Sections list from 1024 px

- **Owner request:** at laptop widths the Content tab showed the compact Sections menu; the owner wants the left Sections list there too.
- **Change:** the list (and the three-column grid) now starts at 1024 CSS px, the same breakpoint as the side-by-side preview (`EditorPage.tsx` uses `wide` for both; `SectionNavigation.tsx` shows the rail from `lg`). From 1024 to 1279 px the columns are 9.5 rem, the form and 22 rem; from 1280 px unchanged (11 rem, form, 27 rem). Below 1024 px the compact menu remains. The rail is still gated by the CSS breakpoint, so the immediate-reflow behaviour from 20 Dec is kept.
- **Checks:** form width 432 px at 1024 and 560 px at 1152; no horizontal overflow at 1000 to 1366 px. Lint, types, 50 editor unit tests and the "reflows at 320" and "Studio navigation" browser tests passed on desktop Chromium, desktop WebKit, tablet WebKit and mobile Chromium. `e2e/editor.spec.ts` now expects the list from 1024 px.

## 🟠 2026-12-22 00:21:41 IST (UTC+05:30) · Claude · Cloudflare Pages checkpoint cbfdf58

- The owner approved one more Cloudflare deployment. The [publish job](https://github.com/t95532/Projects/actions/runs/50873193844) promoted [cbfdf58](https://github.com/t95532/Projects/commit/cbfdf5846b019da6a7cd3e7f6c3806077ce5579e) to [ProgressMiles](https://progressmiles.pages.dev/) on 2026-12-22 at about 00:19 IST, after [run 50870690963](https://github.com/t95532/Projects/actions/runs/50870690963) passed. Rollback target: [34976367](https://34976367.progressmiles.pages.dev/) (aa2b302).
- Live checks: Sections list from 1024 px, refreshed Careers snapshot (565 openings, hidden after 2026-12-29 00:16 IST unless updated), headers unchanged, and the 15-step journey passed on desktop Chromium. Details and rollback: [DEPLOYMENT.md](DEPLOYMENT.md).
- Also since the last note: workflow actions are pinned to commit SHAs (cbfdf58). The one-time workflow has been removed; normal publishing is GitHub Pages only.

## 🟠 2026-12-22 00:43:03 IST (UTC+05:30) · Claude · "New version ready" banner replaces hard reloads

- **Owner report:** every deployment needed Ctrl+Shift+R. Cause: the new service worker installs but waits until every tab closes (the 19 Dec lifecycle), and nothing told the user.
- **Change:** `offline/updates.ts` watches the registration (waiting worker, `updatefound`, `controllerchange`, `update()` on `visibilitychange`); `app/UpdateBanner.tsx` (in `AppShell`, above the storage banner) offers **Reload**, which posts `skip-waiting` (constant in `offlineRules.ts`) to the waiting worker and reloads that tab once it takes over. Other tabs then show the banner and are never reloaded without asking. First visits show nothing. The 19 Dec behaviour (wait for all tabs) still applies when nobody presses Reload.
- **Checks:** 5 new unit tests; a simulated deployment (sw.js version changed under a running build) in Chromium and WebKit with two tabs: banner in both, Reload switches one tab and deletes the old cache, offline reload works on the new version. offline, shell and security-headers browser tests pass on desktop Chromium and mobile WebKit. [DEPLOYMENT.md](DEPLOYMENT.md) M5-UAT-001 has a new step 5a.
- **Phone Sections menu:** replaced the same day by sideways section tabs (next entry).

## 🟠 2026-12-22 00:53:03 IST (UTC+05:30) · Claude · Sideways section tabs on phones and tablets

- **Owner choice:** below 1024 CSS px the native Sections `<select>` is replaced by `SectionTabs` (`SectionNavigation.tsx`): a `nav` named "Jump to section" with the same "Jump to …" buttons as the rail, in its own row at the bottom of the sticky toolbar, scrolling sideways with snap points. The rail and tabs share `useActiveSection` and `useKeepCurrentInView`.
- **Focus not obscured:** the toolbar measures itself and sets `--toolbar-height` on `[data-sticky-toolbar-scope]`; `index.css` uses it for `scroll-margin-top` (fallbacks 15 rem / 6 rem).
- **Tests:** `e2e/editor.spec.ts` "Studio navigation … section navigation" now presses the buttons at every width. Editor and coverage specs pass on mobile Chromium, mobile WebKit and tablet WebKit (60 passed, 6 skipped as designed); navigation and 320 px reflow pass on desktop Chromium and WebKit; 50 editor unit tests pass.

## 🟠 2026-12-23 15:14:16 IST (UTC+05:30) · Claude · Safari text loss found and fixed (focus moved after typing began)

- **Cause:** several focus moves wait a frame before running: route heading focus in `AppShell` `useRouteFocus`, `revealSection`, and `jump` and `focusLater` in `EditorPage`. On a slow device the person can click a field and start typing before that frame runs; focus was then pulled to the heading or another field, so the rest of the letters were lost or landed elsewhere. Reproduced in WebKit and Chromium by delaying `requestAnimationFrame` by 300 to 600 ms and typing at 90 ms per key ("Asha Rao" became "As"; "Team award." split into Details "Te" and Title "am award.").
- **Fix:** new `lib/focusGuard.ts` (`focusNow`, `movedIntoField`). Each late move records the focused element first and does nothing if focus has since moved into a text field. The route title is still announced.
- **Tests:** `lib/focusGuard.test.ts` (2) and the e2e test "typing straight away on a slow device keeps every letter in the field it was typed in" (600 ms frame delay). With the guard switched off the e2e test fails on desktop Chromium and mobile WebKit; with it on, editor, shell, data and library specs pass on desktop Chromium, mobile WebKit and tablet WebKit (170 passed, 4 skipped as designed); lint, typecheck and 106 unit tests pass.
- **CI:** this explains the WebKit failures on GitHub (data.spec restored name empty on 4 and 23 Dec; achievement text on 21 and 23 Dec). Today's scheduled run 51291168064 failed on them, so the 23 Dec Careers list was not published; the next passing run publishes it.

## 🟠 2026-12-23 16:03:47 IST (UTC+05:30) · Claude · Cloudflare checkpoint fc63e98 and a GitHub Pages publishing fix

- **GitHub Pages:** run 51301567002 (76f504e) passed every test but GitHub could not find its upload; "Re-run failed jobs" then failed with "Multiple artifacts named github-pages". `applymate.yml` now names the upload per attempt (fc63e98); run 51306658163 passed and published, including the 23 Dec Careers list.
- **Cloudflare:** owner-approved one-time publish of fc63e98 (run 51308803370). It checked that cbfdf58 was live first; that deployment is the rollback target. Careers snapshot shown until 2026-12-30 15:51 IST. Details in [DEPLOYMENT.md](DEPLOYMENT.md). The one-time workflow is removed.

## 🟠 2026-12-23 16:12:21 IST (UTC+05:30) · Claude · Preview: hover magnifier and zoom scrolling fixed

- **Magnifier (owner request):** `features/preview/magnifier.ts` (geometry, unit-tested) and `createMagnifier` / `MagnifierLayer` in `PdfPages.tsx`. Offered only where `(hover: hover) and (pointer: fine)` matches; mouse pointer events only. The lens and the centre panel are portalled to `body`, `aria-hidden`, `pointer-events: none`, and hidden on scroll or when the mouse leaves. Positions use CSSOM (`style.setProperty`), so the security policy is unaffected. A sharper copy of the hovered page is drawn once through the shared draw queue (at most 2400 device px on its longest side).
- **Zoom fix (owner report):** pages were centred with `items-center`, which pushed a page wider than the panel off the left edge, out of scroll reach. They now sit in a `mx-auto w-fit` sheet. The pages area is a focusable section named "Pages" that fills the preview column (`EditorPage` sticky column is now a fixed-height flex column; the phone dialog body is a flex column), so the sideways scrollbar is on screen.
- **Tests:** `magnifier.test.ts` (3) and two `preview.spec.ts` tests (every edge reachable at 200%; magnifier shows, sits in the middle, ignores the pointer, hides, and can be switched off). Preview tests pass on desktop Chromium, Firefox, WebKit and tablet WebKit (the magnifier test is skipped where there is no mouse).

## 🟠 2026-12-23 16:48:14 IST (UTC+05:30) · Claude · Cloudflare checkpoint a3e342a (magnifier and zoom fix)

- ApplyMate run 51313965518 (a3e342a) passed on every browser and published GitHub Pages. With owner approval, one-time run 51318556940 published a3e342a to Cloudflare Pages after checking that fc63e98 was live (now the rollback target). Careers snapshot shown until 2026-12-30 16:35 IST. One-time workflow removed; details in [DEPLOYMENT.md](DEPLOYMENT.md).

## 🟠 2026-12-29 10:12:14 IST (UTC+05:30) · Claude · Cloudflare checkpoint 1b94670 (Careers refresh)

- With owner approval, one-time run 52450503562 published 1b94670 to Cloudflare Pages after checking that a3e342a was live (now the rollback target). The app code is unchanged since a3e342a; only the Careers listings are newer, shown until 2027-01-04 15:32 IST. One-time workflow removed; details in [DEPLOYMENT.md](DEPLOYMENT.md).

## 🟠 2026-12-29 10:32:29 IST (UTC+05:30) · Claude · WebKit "Backup and restore" failures: real layout shift, fixed

- **Cause:** `ResumeExamples` was lazy on Home and arrived after the links below it were clickable, moving them by 388 px (desktop) to 676 px (phone). Scroll anchoring hides this most of the time; when the move fell inside a click, the click was lost. Run 52450723999 (29 Dec) failed on it again.
- **Fix:** the examples section renders with Home; `ExamplePreview.tsx` (schemas, outline view) loads when an example is opened. The loading placeholder holds invisible copies of the two buttons, so it wraps as they do, in `LandingPage.tsx` and `index.html`: **keep the two in step**. Initial JS 166.3 KB gzip (budget 200).
- **Tests:** new `shell.spec.ts` test at device width and 320 px, failing on the old build. Shell, first-view, intro and library specs on desktop, tablet and phone WebKit and desktop and phone Chromium: 201 passed, 9 skipped as designed. The two tests that failed on 25 Dec: 32 of 32 repeats passed.
- **Correction (2026-12-29 11:39:50 IST):** the first version reserved two rows only below 350 px, measured with Windows fonts. Run 52454871151 failed the new test on phone and tablet WebKit (56 and 19 px): the buttons wrap earlier with Linux fonts. Replaced by the invisible copies; the test now also runs with wider text.
- **Open:** the 25 Dec `/profile` load timeout was not reproduced; see TESTING_STRATEGY.md.

## 🟠 2026-12-29 21:17:09 IST (UTC+05:30) · Claude · Cloudflare checkpoint 309afec and the user guide

- **Cloudflare:** ApplyMate runs 52462437456 and 52493574044 (309afec) passed on every browser and published GitHub Pages. With owner approval, one-time run 52555754024 published 309afec to Cloudflare Pages after checking that 1b94670 was live (now the rollback target). Careers snapshot shown until 2027-01-05 15:20 IST. One-time workflow removed; details in [DEPLOYMENT.md](DEPLOYMENT.md).
- **User guide:** [USER_GUIDE.md](USER_GUIDE.md) added, for the people who use the app. Button and label names were checked against the source; it has not been followed step by step in a browser, and the app does not link to it yet. Update it when a label changes.

## 🟠 2026-12-29 21:39:33 IST (UTC+05:30) · Claude · Help page

- **Owner request:** a Help link in the footer (`AppShell.tsx`) opens `/help`, which shows [USER_GUIDE.md](USER_GUIDE.md) from the build (`features/help/`, about 5 KB gzip, loaded on demand, stored for offline use). The address is also in `STATIC_ROUTES` for GitHub Pages.
- **Editing the guide changes the app.** `guide.ts` reads only the Markdown the guide uses now: headings, paragraphs, lists (one level nested), tables, bold and links to its own sections. `guide.test.ts` fails on anything else.
- **Tests:** 289 web unit tests; shell (Help, accessibility, reflow) and offline specs on desktop and phone WebKit and Chromium: 60 passed.

## 🟠 2026-12-29 21:57:38 IST (UTC+05:30) · Claude · Release preparation: Word, Firefox and live security checks

- **Help page:** 341e790 passed every browser (run 52561060497) and is on GitHub Pages. Cloudflare is still on 309afec, without it.
- **Word (R10) — PASSED:** 42 of 42 files opened in Word 16, 42 of 42 page counts match. The script hung because it gave Word the raw `Join-Path` output; fixed. Minor finding, open: Word can separate a job title from its bullet points at a page end in two-column templates.
- **Firefox — PASSED (automated):** 108 passed, 11 skipped in two GitHub runs. NVDA with Firefox (R11) still needs a person.
- **Live security — PASSED (scripted):** progressmiles.pages.dev headers and a full journey, no policy messages.
- **Branch `review/m5-resume-updates`:** superseded. Its changes were published to main minutes later in fdcde84 and have since been developed further. Nothing in it needs merging; deleting it needs the owner's word.
- **ACTION REQUIRED (owner):** brand and domain, privacy policy and terms, real phones, keyboard and screen reader checks, printing.

## 🔵 2026-12-29 22:10:00 IST (UTC+05:30) · Owner · Brand is final: ProgressMiles (recorded by Claude)

- **DECISION:** ProgressMiles is the final brand. Domain, trademark and social-handle checks are still to be done before production. Current documents now use the name. **Do not rename** the database, storage keys, backup format id, packages, build variables or the "ApplyMate" workflow.
- **APPROVED and done:** Cloudflare checkpoint 341e790 (Help page), run 52565577023; details in [DEPLOYMENT.md](DEPLOYMENT.md).
- **APPROVED:** delete the superseded branch `review/m5-resume-updates` (last commit ab3a86f1cd79e71addd176d3637578f61075efc9; its changes are in fdcde84).

## 🟠 2026-12-29 22:25:20 IST (UTC+05:30) · Claude · Draft privacy policy and terms

- **Drafts:** [privacy policy](legal/PRIVACY_POLICY.md) and [terms of use](legal/TERMS_OF_USE.md). Not in effect, not in the app.
- **ACTION REQUIRED (owner):** fill in the bracketed details and have a lawyer review both.
- **Then:** add both pages to the app with footer links, and say on the Privacy page that the hosting company processes visitors' IP addresses (it does not say so today).

## 🔵 2026-12-29 22:45:15 IST (UTC+05:30) · Owner · Website address for now (recorded by Claude)

- **DECISION:** stay on progressmiles.pages.dev for now; no own domain yet. This does not approve the public launch.
- **Note:** resumes are saved per web address. If the address changes later, users must move theirs with a backup.

## 🟠 2026-12-29 22:49:01 IST (UTC+05:30) · Claude · Privacy page corrected; company details in the backlog

- **Owner:** the company details for the legal pages come later; see Backlog in [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md). They still block the public launch.
- **Privacy page:** now says that the hosting company sees visitors' IP addresses.
- **Word, two-column templates:** the title and bullet split stays. A fix was tried and rejected; reasons in [DOCUMENT_GENERATION.md](DOCUMENT_GENERATION.md).

## 🟠 2026-12-29 23:12:18 IST (UTC+05:30) · Claude · Keyboard check passed; one WebKit test stalled

- **Keyboard (section 2 of the checklist):** passed by script on the live site in Chromium. A person still repeats it.
- **Run 52575080625 (6dc9ed4) failed:** one phone WebKit test waited 90 s for `/resumes` to load. Same symptom as 25 Dec. Likely WebKit bug 327297, not proven; see [TESTING_STRATEGY.md](TESTING_STRATEGY.md).
- **Cloudflare:** the owner approved publishing once the tests pass. It waits for a fully passing run; the live site is still 341e790.

## 🟠 2026-12-29 23:22:31 IST (UTC+05:30) · Claude · Screen reader pre-check: one gap fixed

- **Fixed:** results of "Check now", "Check my files for…" and Job match appeared without being announced. Each now has a short polite announcement; nothing changes on screen.
- **For new features:** keep the live region in the page from the start and change only its text; see [ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md).
- **Still to do (owner):** listen with NVDA, section 3 of the checklist.

## 🟠 2026-12-29 23:30:57 IST (UTC+05:30) · Claude · Cloudflare checkpoint 0a930ac published

- **Live:** 0a930ac, run 52580288136, after a fully passing test run; details in [DEPLOYMENT.md](DEPLOYMENT.md).
- **Not in this release:** the screen reader announcements. They are on `main` and need a new owner approval for Cloudflare.

## 🟠 2026-12-29 23:36:35 IST (UTC+05:30) · Claude · Moving resumes between sites works; new warning for Hindi and emoji

- **Backup and restore between website addresses:** passed both ways between GitHub Pages and Cloudflare.
- **Found and handled:** the PDF prints boxes for Hindi, Tamil, Telugu, Chinese, Arabic, emoji and some symbols, and the app said nothing. It now warns at the field and under Checks; downloads stay available.
- **DECISION NEEDED (owner):** add fonts for Hindi and other Indian scripts, or keep the warning. See Backlog in [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).

## 🟠 2026-12-29 23:47:09 IST (UTC+05:30) · Claude · Cloudflare checkpoint 0d101f3 published

- **Live:** 0d101f3 with the screen reader announcements, run 52583576732; details in [DEPLOYMENT.md](DEPLOYMENT.md).
- **Not in this release:** the warning for characters the PDF cannot show. It is on `main` and needs a new owner approval for Cloudflare.

## 🟠 2026-12-30 22:37:37 IST (UTC+05:30) · Claude · Cloudflare checkpoint 4283da3 published

- **Live:** 4283da3 with the warning for characters the PDF cannot show, run 52797986977; details in [DEPLOYMENT.md](DEPLOYMENT.md). Cloudflare now has every app change on `main`.
- **Watch:** one phone WebKit visit stalled just after the publish; 64 later visits were fine. On real iPhones, note any page that stays blank.

## 🟠 2026-12-30 22:40:54 IST (UTC+05:30) · Claude · Boxes in serif names and headings fixed

- **Fixed:** the serif font has no ₹, Greek or Cyrillic letters. When a name or heading needs one, that resume's name and headings use the main font, in the PDF and in Word. Resumes without such characters are unchanged (snapshot tests).
- **Still open (owner):** fonts for Hindi and other Indian scripts; the editor warns about those.
