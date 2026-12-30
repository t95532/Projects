# Changelog

### 12 December 2026 — Personal-only My profile

- Simplified the profile interface to contact details, location and professional links; retained stored career data and existing resume-copy behavior. Updated profile regression tests and team communication.

All notable changes to ApplyMate AI. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The project has not been released yet.

## [Unreleased]

- 2026-12-30 22:40:54 IST · Templates · In serif templates, names and headings with ₹, Greek or Cyrillic letters no longer print as boxes: they use the main font. Other resumes look the same.
- 2026-12-30 22:37:37 IST · Release · Cloudflare checkpoint 4283da3 published with owner approval (run 52797986977): warning for characters the PDF cannot show; Careers snapshot shown until 2027-01-05 23:56 IST. Rollback target: the 0d101f3 deployment. One-time workflow removed.
- 2026-12-29 23:47:09 IST · Release · Cloudflare checkpoint 0d101f3 published with owner approval (run 52583576732): screen reader announcements; Careers snapshot shown until 2027-01-05 23:39 IST. Rollback target: the 0a930ac deployment. One-time workflow removed.
- 2026-12-29 23:36:35 IST · Checks · The editor warns when the PDF cannot show characters such as Hindi letters, emoji or ✓ (they print as boxes). The Help page explains it.
- 2026-12-29 23:30:57 IST · Release · Cloudflare checkpoint 0a930ac published with owner approval (run 52580288136): Privacy page text; Careers snapshot shown until 2027-01-05 23:25 IST. Rollback target: the 341e790 deployment. One-time workflow removed.
- 2026-12-29 23:22:31 IST · Accessibility · Screen readers now announce the results of "Check now", "Check my files for…" and Job match. Nothing changes on screen.
- 2026-12-29 23:12:18 IST · Tests · Keyboard-only journey passed on the live site in Chromium. Rare WebKit page-load stall on GitHub: likely a WebKit bug, recorded in TESTING_STRATEGY.md.
- 2026-12-29 22:49:01 IST · Privacy page · Says that the hosting company sees visitors' IP addresses.
- 2026-12-29 22:45:15 IST · Release · Website address for now: progressmiles.pages.dev (owner decision). Filled in the draft privacy policy and terms.
- 2026-12-29 22:25:20 IST · Docs · Draft privacy policy and terms of use in docs/legal, with placeholders for the owner's details. Not in effect and not linked in the app.
- 2026-12-29 22:10:00 IST · Brand · ProgressMiles is the final name (owner decision). Current documents use it; dated history, the GitHub workflow name and internal storage names keep the old one, so saved resumes and backups still open.
- 2026-12-29 22:10:00 IST · Release · Cloudflare checkpoint 341e790 published with owner approval (run 52565577023): Help page; Careers snapshot shown until 2027-01-05 21:52 IST. Rollback target: the 309afec deployment. One-time workflow removed.
- 2026-12-29 21:57:38 IST · Release checks · All 42 generated Word files open in Microsoft Word with the same page counts as the PDFs (R10 resolved). `verify-docx-in-word.ps1` no longer hangs at the PDF export. README and roadmap status brought up to date.
- 2026-12-29 21:39:33 IST · Help · A Help link at the bottom of every page opens the user guide inside the app, also offline. The page is built from docs/USER_GUIDE.md, so there is one copy to keep up to date.
- 2026-12-29 21:17:09 IST · Release · Cloudflare checkpoint 309afec published with owner approval (run 52555754024): Home no longer moves while it loads, so clicks are not lost; Careers snapshot shown until 2027-01-05 15:20 IST. Rollback target: the 1b94670 deployment. One-time workflow removed.
- 2026-12-29 10:32:29 IST · Home · A click on "Backup and restore" (or anything else below "Resume examples") is no longer lost while the page is still loading. The examples arrived late and pushed the content under them down (388 px on a computer, 676 px on a phone). They are now part of the first view, and only an opened example loads its preview. The space for the Create and Import buttons is reserved too, however they wrap. This was the cause of the occasional WebKit failures of "entry actions reach the library, profile and data controls" (20, 21, 25 and 29 Dec). New browser test: home content does not move when its later parts load.
- 2026-12-29 10:12:14 IST · Release · Cloudflare checkpoint 1b94670 published with owner approval (run 52450503562): refreshed Careers listings only, shown until 2027-01-04 15:32 IST; the app code is the same as a3e342a. Rollback target: the a3e342a deployment. One-time workflow removed.
- 2026-12-23 16:48:14 IST · Release · Cloudflare checkpoint a3e342a published with owner approval (run 51318556940): hover magnifier, zoom scrolling fix, Careers snapshot shown until 2026-12-30 16:35 IST. Rollback target: the fc63e98 deployment. One-time workflow removed.
- 2026-12-23 16:12:21 IST · Preview · Hover magnifier on computers with a mouse: a lens follows the pointer over a page and a panel in the middle of the screen shows that part 2.5× larger, drawn from a sharper copy of the page (owner request; like a shop's product photo). "Magnify on hover" turns it off. It ignores clicks and is hidden from screen readers; Zoom and Outline stay the accessible ways to read the page.
- 2026-12-23 16:12:21 IST · Preview · Zoom above "Fit width" no longer cuts off the left side of the page, and the pages area now fills the height left beside the editor (and in the phone dialog), so both scrollbars stay on screen. The area can be focused and scrolled with the keyboard.
- 2026-12-23 16:03:47 IST · Release · Cloudflare checkpoint fc63e98 published with owner approval (run 51308803370): update banner, phone section tabs, slow-device typing fix, Careers snapshot of 23 Dec (shown until 2026-12-30 15:51 IST). Rollback target: the cbfdf58 deployment. One-time workflow removed.
- 2026-12-23 15:42:43 IST · Release · GitHub Pages publishing now names its upload per attempt, so "Re-run failed jobs" can publish (run 51301567002 failed twice with "Multiple artifacts named github-pages" after GitHub briefly could not find the first upload).
- 2026-12-23 15:14:16 IST · Studio · Typing straight away on a slow phone or computer no longer loses letters or sends them into another field. Focus moves that run a moment later (the page heading after opening a resume, the first field of a new entry, jumping to a section, revealing a named section) now give way if the person has already moved into a text field. New unit test for the check and a browser test that delays screen updates by 600 ms and types at 90 ms per key. This was the cause of the occasional WebKit failures on GitHub (empty restored name since 4 Dec, achievement text split across Title and Details on 21 and 23 Dec).
- 2026-12-22 00:53:03 IST · Studio · Phones and tablets (below 1024 CSS px) get a row of section tabs that scrolls sideways in the sticky toolbar instead of the compact Sections menu (owner choice). The current section is highlighted and kept in view; tapping a tab expands and focuses the section. The toolbar now publishes its height (`--toolbar-height`), so a section you jump to always lands below it. Checked on iPhone 14, Pixel 7, iPad and 320 px: no page overflow, headings clear of the toolbar.

- 2026-12-22 00:43:03 IST · Offline · After a deployment, open tabs show "A new version of ProgressMiles is ready" with a Reload button (owner request: a hard reload was needed to see each new version). Reload tells the waiting service worker to take over and reloads that tab only; other tabs keep the banner and are never reloaded without asking; returning to a tab checks for a new version; first visits show nothing. New `offline/updates.ts`, `app/UpdateBanner.tsx`, a `skip-waiting` message in the service worker, and 5 unit tests. Checked with a simulated deployment in Chromium and WebKit (two tabs, offline afterwards).

- 2026-12-21 23:58:02 IST · Security · Pinned every GitHub Action in the workflow to a full commit SHA (version kept as a comment), so a moved or compromised tag cannot change what runs with Pages deploy rights. Found in the 21 Dec security scan.

- 2026-12-21 23:39:01 IST · Studio · The left Sections list now shows from 1024 CSS px instead of 1280 px (owner request), so laptops and zoomed browsers get the list instead of the compact Sections menu. Between 1024 and 1279 px the list and preview columns are narrower (9.5 rem and 22 rem); below 1024 px the menu remains. Verified at 1000, 1024, 1152, 1280 and 1366 px without horizontal overflow.

- 2026-12-21 19:53:13 IST · JD-02 · Selecting a saved resume now updates Discover Jobs and Recommended immediately, even with a blank target role. Results explain the role and shared skills. Added skills-only search, role override and restore, and guidance for empty resumes. Resume searches exclude employer-only matches. Matching stays on the device.

- 2026-12-21 13:27:06 IST · JD-02 · Fixed empty results for Data Scientist and longer descriptions. Broadened India remote coverage and added relevance ranking, local job description search, match explanations and a title-only filter. [Search checks](docs/job-discovery/JD02_REVIEW.md).

- 2026-12-21 12:58:59 IST · JD-02 · GitHub Pages Careers now lists India-eligible remote roles from Himalayas with local filtering, target-role suggestions, source links, expiry and freshness checks. Added a daily Pages refresh for the public repo. Expanded the employer banner from 12 to 81 destinations with sector search and a static directory. [Pilot evidence](docs/job-discovery/JD02_REVIEW.md).

- 2026-12-21 07:52:23 IST · RG-07C · Fixed a blank PDF preview on browsers missing ArrayBuffer.transferToFixedLength. Added a check for visible PDF content and waited for the imported preview before closing the test.

- 2026-12-21 07:31:20 IST · RG-07C · Studio avoids redrawing unchanged controls during edits. The first preview starts on open. Subsequent edits retain the 300 ms pause. PDF downloads reuse the matching preview and regenerate when edits are newer. Word export remains independent.

- 2026-12-20 20:31:27 IST · RG-07B · Home and Templates now retain the GitHub Pages trailing slash so they can reload offline after the first successful online visit. Added routing and offline reload regression coverage.

- 2026-12-20 19:52:58 IST · RG-07A · Show Home content and a smaller resume preview sooner, avoid redundant Studio updates, reuse the PDF preview worker and generate direct entry pages for My resumes, My profile, Careers and Privacy on GitHub Pages. Performance acceptance remains open.

- 2026-12-20 15:47:06 IST · Added local job file reading, skill coverage, confirmed skill additions, dismissible writing prompts and independently editable tailored copies in Review → Job match.

- 2026-12-20 15:10:09 IST · Made skill suggestions searchable and reversible. Moved writing examples behind the draft controls and kept section navigation available while scrolling in Studio Content.

- 2026-12-20 10:56:11 IST · Added skill suggestions for 24 role families below Target role, career-stage guidance and optional writing prompts for summaries, experience, projects and achievements. Only confirmed choices enter the resume.

- 2026-12-20 10:09:50 IST · Added local resume completeness indicators to My resumes and a four-part checklist with field navigation to Review. Education, projects and volunteering can substitute for paid experience.

- 2026-12-20 09:38:54 IST · Redesigned My profile with a live contact preview. Added Content, Design and Review tabs, keyboard navigation, section jumps and a Job match shortcut to Resume Studio.

- 2026-12-20 09:22:02 IST · Removed Starting point from Create resume, replaced the layout dropdown with visual previews and moved all four editable examples below Templates.

- 2026-12-20 08:55:48 IST · Enlarged resume links, improved invalid name focus and synchronized the save indicator before paint.

- 2026-12-20 08:40:45 IST · Updated My resumes with search, grid and list layouts, draft outlines, missing details and PDF/Word preview controls. Added template selection and four optional sample resumes to creation.

- 2026-12-19 21:51:45 IST · Added Studio home, six template previews, sample Job Match, Careers and a chaptered 90-second MP4/WebM walkthrough with a simulated application.

### 2026-12-19 20:53:32 IST (UTC+05:30) — ChatGPT — Home navigation

- Removed duplicate resume library and profile links from the Home action area. Both destinations remain in the main navigation. Kept direct creation, import and optional help. The Backup and restore shortcut links directly to the data controls in Privacy.

### 2026-12-19 20:37:22 IST (UTC+05:30) — GitHub Pages only

- Publish main to GitHub Pages after checks. Explicitly grant checkout read access. Remove the Cloudflare job from push and manual runs pending owner approval. Preserve local build validation.

### 2026-12-19 20:31:06 IST (UTC+05:30) — ChatGPT and Codex — Safer updates and direct resume actions

- Let replacement service workers wait for open tabs before retiring older cached files. Resume storage is unchanged.
- Create or import directly from Home through the same controls as My resumes. Opening Home alone does not start IndexedDB.
- Open the intro on request only and stop writing a viewing flag. Keep the written fallback, keyboard controls and reduced-motion behavior.
- Describe reusable contact details and the employer directory accurately. Updated automated tests, privacy guidance and the [M5 handoff](docs/TEAM_STATUS.md).

### 2026-12-17 16:54:04 IST (UTC+05:30) — 🟠 Claude — Firefox intro tests fixed

- Playwright's Firefox crashed when the intro video loaded on GitHub's machines. Its intro tests now block the video and check the written steps instead; real Firefox playback is a manual release check.

### 2026-12-17 15:56:54 IST (UTC+05:30) — 🟠 Claude — Anonymous visit counting on the Cloudflare site

- Owner decision: count visits with Cloudflare Web Analytics (free, no cookies, does not identify visitors) on https://progressmiles.pages.dev/ only. It shows visits, pages, referrers, countries, devices and load times; it never receives resumes or anything typed. Not click-through rates.
- Off until the owner adds the repository variable `CLOUDFLARE_ANALYTICS_TOKEN` (DEPLOYMENT.md). Then the Cloudflare build adds Cloudflare's script, its policy allows exactly Cloudflare's two analytics addresses, and the Privacy page says visits are counted. The GitHub Pages test site and every browser test stay without it; `pnpm check:release` fails if page, headers and setting disagree.
- Checked in Chromium (with Trusted Types) and WebKit against a counting build: no policy errors, page changes inside the app counted, reports answered locally so no test visits reached Cloudflare.

### 2026-12-17 13:57:48 IST (UTC+05:30) — 🟠 Claude — First-visit intro video

- People opening the app for the first time did not know how to use My resumes and Careers. The home page now opens a 28-second intro once per browser: a muted video with large captions, recorded from the real app, and the same four steps in writing. "Skip intro", Escape or a click outside closes it; "Watch the 30-second intro" plays it again. It does not start by itself under reduced motion, and is not opened on other pages.
- The video (2.8 MB) is left out of the offline copy; offline, or where it cannot be played, the written steps show with a note. "Delete everything" also forgets that the intro was seen.
- `pnpm record:intro` records the video again after a UI change (`pnpm build` first).
- Tests: found the cause of the "blocked inline style" message seen in WebKit failures: Playwright's own failure screenshot. Failing tests now report only their real failure.

### 2026-12-16 22:52:18 IST (UTC+05:30) — 🟠 Claude — Live on Cloudflare Pages (test address)

- https://progressmiles.pages.dev/ is published by the workflow after every passing run, with the production security headers; direct addresses and offline use checked on the live site.

### 2026-12-16 21:59:59 IST (UTC+05:30) — 🟠 Claude — Cloudflare Pages: offline fix and deploy job

- Fixed: offline use failed on Cloudflare, which redirects /index.html to /; the app page is now stored under the app address and redirected responses are stored as clean copies. Reproduced and confirmed against a local server that redirects like Cloudflare.
- The owner moved from a Cloudflare Worker to Cloudflare Pages (no account name in the address). The workflow publishes to the Pages project after all tests pass, once two secrets and the project-name variable exist; until then it skips. DEPLOYMENT.md updated.

### 2026-12-16 20:57:03 IST (UTC+05:30) — 🟠 Claude — Phase 9 M5: ready for Cloudflare Pages

- The build now includes Cloudflare's `_headers` file, generated from the same security settings the browser tests use, plus HTTPS-only and caching rules. App addresses such as /resumes open directly.
- New `pnpm check:release` (also in CI) verifies the headers, routing, Cloudflare's file limits and the offline file list.
- New docs/DEPLOYMENT.md: the owner's one-time Cloudflare steps and the checks after each deployment. Nothing is deployed to production until approved.

### 2026-12-15 21:53:21 IST (UTC+05:30) — 🟠 Claude — Phase 9 M5: works offline

- After one visit, the app opens and works with no internet: open any page, create and edit resumes, preview, download PDF and Word. A small service worker of the app's own stores its program files (never your resumes) and picks up new versions automatically on the next visit.
- The Privacy page answers “Does it work without internet?”.
- Tests: e2e/offline.spec.ts on all 7 browser projects; unit tests for the worker's rules; service workers stay off in the other browser tests.

### 2026-12-15 16:41:40 IST (UTC+05:30) — 🟠 Claude — ProgressMiles brand and Careers label

- The app is now called **ProgressMiles** everywhere a person reads it: page titles, header, footer, messages, backup file names (`ProgressMiles-backup-<date>.json`) and PDF/Word file properties. The name and tagline ("Your next milestone starts here", now the home page heading) come from one place, `packages/resume-schema/src/brand.ts`. A test stops the old name from reappearing.
- Internal names keep "applymate" so existing data still opens: the browser database, storage keys, the backup format id (old backups still restore), package names and build variables.
- The Jobs menu item and tab group are now labelled **Careers**. The address (/jobs) and features are unchanged.
- Career links: 12 employers in a scrolling headline strip that can be dragged or swiped (pushed earlier, 183e5a2).

### 2026-12-14 10:54:46 IST (UTC+05:30) — ⚫ Codex — JD-02 GitHub checkpoint

- Recorded the current JD-02 scope and evidence. Three employer links are available. The offline catalog validator is covered by 35 synthetic tests. Live ingestion and scheduling remain blocked by permission and cost checks.

### 2026-12-14 10:38:14 IST (UTC+05:30) — ⚫ Codex — JD-02 career links

- Added a local company filter and fixed links to HP, IBM and Microsoft careers. Outbound links omit referrers and never include search or resume data. No live recruitment feed was enabled.

### 2026-12-14 09:53:39 IST (UTC+05:30) — ⚫ Codex — JD-02 feasibility

- Recorded automated JD-01 acceptance and retained GitHub Pages testing. Screened 28 employer leads and added an offline catalog validator with synthetic tests. No provider, catalog, scheduler or UI change was activated.
- Local regression passed with 1,887 passes and 66 skips. Throttled page load and typing p95 missed stricter performance targets. Source clearance remains open.

### 2026-12-13 22:00:09 IST (UTC+05:30) — ⚫ Codex — JD-01 UAT

- Local regression for JD-UAT-001 passed. The CI-equivalent matrix recorded 1,761 passed, 64 existing skips and zero failures across 1,825 instances. Including Edge and isolated performance tests, 1,852 passed and 66 skipped. Initial JS was 123.7 KB gzip and pnpm audit reported no known vulnerabilities. No remote rerun or deployment. JD-UAT-002 and the UAT review are open.

### 2026-12-13 21:27:47 IST (UTC+05:30) — ⚫ Codex — JD-01 UAT

- JD-UAT-001 · Replaced the two Jobs search text fields with native labelled inputs after reproducing a Firefox axe crash. Added a full focused-state scan and kept the post-search scan. Both Firefox repetitions passed.
- JD-UAT-002 · Documented private checkout permissions and the owner-selected restricted Cloudflare test hosting plan. Setup pending. JD-02 paused.

### Job Discovery & Application Intelligence · JD-02B research

- Added an internal directory of 55 employer career sites with India evidence and permission status. No automated collection.

### Job Discovery & Application Intelligence · JD-02A

- Documented provider terms, India coverage evidence, request costs and pilot approval criteria. No runtime changes.

### Job Discovery & Application Intelligence · JD-01

- Owner approved the initial Jobs workspace. Added a briefcase link to /jobs immediately before Privacy, optional search inputs, local resume selection and reusable result views. Live sourcing, recommendations and tracking await separate review.

### Phase 9, milestone 5 — brand and domain gate (2026-12-13)

- Added owner-approved Brand Identity and Domain Finalization as a mandatory pre-deployment task. Final name and domain remain pending; no rebrand or purchase authorized. Development and test deployments may continue.

### Phase 9, milestone 4 — reliability (2026-12-12)

**Fixed**

- **On iPhones before iOS 17.4 and Chrome before 119, the preview, "Check now" and PDF import failed.** The PDF library calls a built-in those browsers lack (`Promise.withResolvers`). ApplyMate now adds it where it is missing, in the page and in the PDF library's worker. Found by the new oldest-browser test below.
- **One preview that never finished kept every later preview at "Updating…" with no error.** Drawing the pages now stops after 15 seconds and creating a PDF or Word file after 20 seconds, with a plain message that your resume is not affected. A new "Try again" button under the error redraws the preview. Anything waiting behind a stopped file is still created.

**Added**

- **Supported browsers (proposed, for the owner to confirm):** Chrome and Edge 111 or later, Safari and iOS 16.4 or later, Firefox 128 or later. The app is now built for exactly these versions, and a browser test removes every newer built-in from Chrome and runs a whole journey (create, edit, preview, both downloads, ATS check, job match, import).
- Steps in the manual release checklist for checking the oldest supported iPhone and Android phone.

**Changed**

- Tests no longer fail when the computer is busy: speed is checked by processor time in one place, and the other tests allow enough time to catch a hang without measuring speed.

### Phase 9, milestone 3 — job match (2026-12-12)

**Added**

- **Job match now covers many more fields:** healthcare (nursing certificates such as BLS and ACLS, patient care, medication, IV therapy, health records…), sales (field, inside and B2B sales, CRM, targets, prospecting…), finance and accounting (bookkeeping, payables and receivables, reconciliation, GST, TDS, IFRS, CA and ACCA…), education (lesson planning, classroom management, CBSE, B.Ed, CTET, TEFL…), operations and logistics (inventory, warehousing, procurement, Six Sigma, health and safety…), customer service, marketing and HR, and more soft skills. About 290 skills in all, up from about 120.
- **"Check these yourself":** requirements in the ad that name no skill on ApplyMate's list are listed as written, so you can compare them with your resume yourself.
- **A plain warning when most of an ad is outside ApplyMate's list**, so the result is not taken as a measure of fit.
- **An accuracy test on 16 job ads in eight fields**, each with a hand-written answer key. On ads it was not tuned on, Job match now recognises 61 of 77 requirements (79%), up from 19 (25%); a nursing ad went from 0 of 12 to 7 of 12.

**Fixed**

- **"Required: SQL. Preferred: Python" on one line marked everything as preferred.** Each part of a line now gets its own level; so does a bracketed "(Tableau is a plus)" and a trailing ", ideally …".
- "Desired skills" and "…will be an added advantage" are now read as preferred, "Additional requirements" and "Eligibility" as required, and a US ad's "Essential functions" as the duties, not the requirements.
- A short bullet point such as "- CTET qualified preferred" was taken as a heading, turning every line after it into "nice to have".
- "3 years' experience" and "3+ years in procurement" are now found as experience requirements.
- A skill named twice in the same words ("communication skills") was counted as two mentions.
- Ordinary words are not taken for tools: "excel at", "a positive outlook".

**Changed**

- Job match is about three times faster on long ads (57 ms for the longest allowed ad on the development laptop, was 178 ms; about 2 ms for a typical ad).

### ApplyMate Studio look (UI-02, UI-03) and review fixes (2026-12-11)

**Changed**

- **New look (ApplyMate Studio, UI workstream):** plum accent (#9D426B) instead of blue, warmer greys, a separate blue-grey for information notices, a smaller fluid page title, and a new home page that leads to My resumes, My profile and backup. The header and footer widen with the editor. Privacy now says AI assistance is planned, not available. Details: docs/studio-ui/DEVELOPMENT_LOG.md and docs/DESIGN_SYSTEM.md.

**Fixed (review of the new look)**

- **"How your data is handled" and "Download a backup" now land on the backup controls.** They opened Privacy at the top, because every page change scrolled to the top and the controls load a moment later. The page now scrolls to them and moves keyboard focus there, also when the address is opened directly.
- **Navigation on phones 360–479 px wide:** "My resumes" and "My profile" broke onto two lines in four narrow columns. Phones under 480 px now get two columns, and labels are centred.
- **The "Temporary mode" banner** lines up with the header on the editor, which is now wider.
- **Privacy:** the questions and answers lined up 20 px to the right of everything else; the "Your data" heading follows the new heading style.
- **Preview status** ("1 page", "Updating…") was invalid HTML (a block inside a paragraph); browsers and React reported it.
- Test logs and a browser crash log committed at the top of the repository are removed from it and ignored.

### Phase 9, milestone 2 — import accuracy (2026-12-10)

**Added**

- **An accuracy test on resumes from other tools' layouts.** 24 test resumes for invented people are built as real Word and PDF files in layouts typical of Word templates, Google Docs, Canva, LaTeX, Europass, academic and Indian CVs, imported the way an upload is, and scored field by field. Held-out files, which the importer was not tuned on, give the honest figure: before this milestone's fixes, jobs were recognised in 7 of 16 cases; after the first round of fixes, in 10 of 12 on new layouts. The test fails if any measure gets worse.

**Fixed**

- **Text was lost:** a line before the first heading that only partly looked like contact details (a place, a phone number) was dropped. Such lines are now kept for review.
- **Two-column PDFs** written row by row (Canva-style) mixed the sidebar into the jobs; each column is now read on its own, with the sidebar on either side.
- **Word:** the page header and footer are read (name and contact details in templates), text boxes once instead of twice, and a name taken from a job title when the real name was in the header no longer happens.
- **Jobs:** the title and employer are recognised whichever comes first ("Company — Role", LaTeX layouts); the place after an employer goes into the location; descriptions without bullet symbols, wrapped descriptions, labelled fields ("Company:", "Designation:", "Duration:"), dates in brackets and a location cell in a job table are handled.
- **Education:** the school is found anywhere in the line; more degree names (BA, BFA, MA, Laurea, Licence and others); "BSc Accounting and Finance" and "BCom (Accounting)" split into degree and field.
- **Headings and lists:** capitals inside a skills or certificates list are items (IFRS, SQL, ACCA), not headings; a styled sub-heading under Education is an entry; "Career history", "Academic appointments", "Language skills" and common extra sections (Interests, References) are recognised; one skill per line becomes one group; a one-line certificate list is split.
- **Contact details:** labels ("Address", "Phone") are removed; more phone formats; a town on its own beside the email; icon characters as separators; a place under the name is not taken as the headline; a name in capitals or in a "NAME — JOB TITLE" banner is read properly.
- **Languages:** spoken languages listed under Skills move to Languages (programming languages stay), and Europass labels ("Mother tongue") are understood.

### Phase 9, milestone 1 — security policy (2026-12-07)

**Added**

- **A strict security policy (Content-Security-Policy) and security headers** for the production app: only the app's own files may run, nothing can be loaded from or sent to other sites, the app cannot be embedded in other pages, and Trusted Types stops any code from writing raw HTML or starting scripts that are not the app's own worker files. One source (`apps/web/securityHeaders.ts`) feeds the test server, the GitHub Pages test site (inside the page, as Pages cannot send headers) and, later, Cloudflare.
- **Every browser test runs under the policy and fails on any violation**, and a new test checks every header on the page, deep links, scripts and worker files.

**Fixed**

- The data-checking library (Zod) no longer tries to generate code at run time, which the policy forbids and browsers reported.
- A small style React Aria needs for touch scrolling on iPhones was blocked by the policy; it is now allowed by its exact fingerprint.

**Not reproduced**

- The 2026-12-03 trial reported that "Check now" and resume import failed under the policy. They work under it now in Chromium, WebKit and Firefox; the cause of the earlier result was not established (SECURITY.md §3).

### Fix: GitHub test failures (2026-12-04)

**Fixed**

- **Firefox: asked to keep this site's data only once.** The app noted the request only after the browser answered; Firefox asks the user with a prompt, so if they ignored it the app asked again on every new resume (and the Firefox test failed on GitHub). The request is now noted when it is made, and a refusal or browser error is ignored. New unit tests and a browser test that counts the real requests; passes in all 7 browser setups including Firefox.

**Changed**

- **The backup-and-restore test checks the real data at every step:** what the database holds when the screen says "Saved", what the backup file contains, and what the database holds after the restore. It failed once on GitHub (WebKit tablet: the restored resume had no name) and passed on the next run; the cause is not yet found, and if it happens again the failing step will show where the name went missing.
- The release checklist now includes the production security policy (CSP) check on the live site and a phone check of the preview.

### Fix: preview and download on phones (2026-12-04)

**Fixed**

- **The preview works in browsers that are not the very newest.** On an Android phone the preview showed "The preview could not be created. a.toHex is not a function": the PDF viewer library (pdf.js 6) assumed a feature that arrived only in Chrome 140 (September 2025). The app now loads pdf.js's "legacy" build, which supplies such features itself; the ATS read-back and resume import use it too. A new test removes the feature from the browser and checks that the preview still appears; it failed with the reported message before the fix.
- **On phones and tablets, the "Show preview and download" button is always reachable.** It appeared only at the very top of the long editor, so on an Android phone it could not be found after scrolling (reported by the owner). It now floats at the bottom-right of the screen; the editor leaves room for it, and its place in the keyboard order is unchanged. A new test scrolls to the bottom of the editor on phone-sized screens, opens the preview and downloads the PDF and Word files.

### Phase 9 start — test site on GitHub Pages (2026-12-03)

**Added**

- **Automatic checks and a test site on GitHub.** Every push to `main` that changes ApplyMate runs all checks and the Chromium and WebKit browser tests on GitHub, and, only if they pass, publishes the app to https://t95532.github.io/Projects/ for testing. Cloudflare Pages remains the planned production host.
- The app can now be served from a sub-address such as `/Projects/` (links, direct addresses and the header logo follow it).

**Changed**

- The workflow moved to the top of the `t95532/Projects` repository; the old one inside `Resume Maker/.github` never ran (GitHub only reads workflows at the repository root).
### Phase 8, milestone 4 — coverage; Phase 8 complete (2026-12-02)

**Fixed**

- **iPhone and iPad: closing the tab straight after typing no longer loses your last changes.** Mobile Safari could end the page before the save finished, so anything typed in the last second was lost. ApplyMate now keeps an emergency copy at that moment and restores it the next time you open the resume, with a message and the option to undo. The copy is removed once saved, and by "Delete everything".

**Added**

- Checks at 1920 and 2560 pixels wide, closing the tab right after typing, and the request to keep this site's data.
- docs/MANUAL_RELEASE_CHECKLIST.md: the checks only a person can do before release (Word, keyboard, screen reader, real phones and tablets, Firefox, printing), step by step with time estimates.

**Phase 8 (quality hardening) is complete.** Open for the owner: typing speed on slow laptops on battery (an editor restructure), the manual checklist, and the Phase 7 AI decisions.
### Phase 8, milestone 3 — performance (2026-12-02)

**Changed**

- **The live preview updates sooner after you pause typing:** it now waits 0.3 s instead of 0.6 s before redrawing. The target is now "within 1.5 s of pausing on a low-end laptop" (it was 0.5 s, which the real PDF preview cannot meet).
- **Importing a resume no longer runs on the page itself:** reading a Word file and turning text into a resume now happen in a background worker, with a 20-second limit, so a large or damaged file cannot freeze the page.

**Measured** (on the 8 GB development laptop, on battery): making a PDF or Word file and importing are well within their targets; first load and typing speed are at or over their limits on battery. Details: docs/TESTING_STRATEGY.md section 9.

**Fixed (development only)**

- The development server no longer keeps the computer busy after test runs.
### Phase 8, milestone 2 — security review (2026-12-02)

**Security**

- **Proven: nothing leaves your device.** A new browser test runs a full journey (create a resume with personal details, preview, download PDF and Word, ATS check, Job match, import) and fails if any request goes anywhere except ApplyMate itself. It passes in every browser setup, and it was shown to catch a planted leak.
- **Backups: photos must really be photos.** A changed or damaged backup could store any data labelled as a PNG or JPEG photo. Such photos are now skipped, with a message.
- **Importing Word files: protection against "zip bombs".** A small, specially made Word file could expand to gigabytes while being read and freeze the tab. Reading now stops at 20 MB of text.
- No known vulnerabilities in any third-party library; no `eval`, injected HTML or logging of user data in the app. Full findings: docs/SECURITY.md section 5.
### Phase 8, milestone 1 — known defects and housekeeping (2026-12-02)

**Changed**

- **Phase 7 (AI) is on hold** while key decisions on AI integration are taken; Phase 8 comes first. The Phase 7 work so far is kept on a separate branch.

**Fixed**

- **Contact line no longer breaks a web address or email in the middle** (for example "github.com/aarav-" on one line and "example" on the next). Short contact items now stay whole and the line breaks between items instead. This affected 6 templates in PDF: ATS Standard, ATS Classic, Executive, Minimal, Elegant and Corporate. Word files keep the text exactly as written, because Word could only prevent the break by changing characters, which hiring systems may misread.
- **Your saved resumes open after trying the Phase 7 preview.** Running the Phase 7 preview upgraded this browser's ApplyMate storage to version 2 (one new, empty table for AI keys); the app now understands that version, so the resumes stay accessible.
### Phase 6, milestone 4 — import an existing resume (2026-11-26)

**Added**

- **Import a resume…** on My resumes: choose a PDF or Word (.docx) file. It is read on this device; you review what was found (name, email, phone, sections and entries, and a list of things to check) before anything is saved, then edit the new resume.
  - Job titles, employers, dates, bullet points, education, skills and languages are recognised from common layouts, including two-column ones.
  - Text that can't be placed is kept in an "Imported text to review" section, never dropped.
  - Old .doc files, scanned PDFs and files over 10 MB are refused with an explanation.
- docs/PRODUCT_OVERVIEW.md: a shareable overview of the product, its phases, design and change log, updated after every milestone.

**Phase 6 (ATS engine) is complete.**

### Phase 6, milestone 3 — platform notes (2026-11-26)

**Added**

- **Where are you applying?** in the ATS check: pick an application system to see what its vendor documents about resume files, with links to the vendor's pages and the date they were checked.
  - 9 systems have notes (Greenhouse, Lever, Workable, SAP SuccessFactors, Breezy HR, Recruitee, Zoho Recruit, Oracle Taleo, Ashby).
  - 5 are marked "not verified" (iCIMS, Workday, SmartRecruiters, BambooHR, Teamtailor): no vendor documentation was found, so nothing is shown and nothing is guessed.
  - **Check my files** creates your real PDF and DOCX and checks them against the system's documented formats and size limit.
- docs/ATS_PLATFORM_SOURCES.md: the research log behind every note.

### Phase 6, milestone 2 — Job match (2026-11-26)

**Added**

- **Job match** panel in the editor: paste a job ad to see which of its skills your resume shows (and in which sections) and which are missing, whether the ad lists each as required or nice to have, and any years of experience it asks for.
  - The ad stays on this device and is not saved.
  - Missing skills come with honest advice: add one only if you really have it. Nothing is added to your resume for you, and there is no match percentage.
  - Recognises a fixed list of common skills and their alternative names (k8s, Golang, JS…); the panel says so.

**Changed**

- **Template gallery on a new resume:** previews were blank because there was nothing to show yet. When a resume is still empty, the thumbnails now show sample content (an invented person), with a clear note and a "Show previews with sample content" switch. Only the template is applied; the sample text never goes into your resume.
- **ATS check and Job match moved to the bottom of the editor**, after the resume sections: build the resume first, then check it.

### Phase 6, milestone 1 — ATS check (2026-11-26)

**Added**

- **ATS check** panel in the editor:
  - **Formatting checks**, each with why it matters and how to fix it: two-column layouts, missing name, email or phone, missing core sections, unusual section headings, undated jobs or qualifications, and emoji.
  - **Read-back test** ("Check now"): creates your real PDF, reads its text the way an applicant tracking system would, and reports separately whether all text was recovered, whether the order was kept, and whether headings and contact details are readable.
  - **No overall "ATS score"**: systems differ and vendors don't publish their parsers, so a single number would be invented.
- docs/ATS_COMPATIBILITY.md.

### Phase 5 — production document generation (2026-11-25)

**Changed**

- **Phones: the page no longer jumps while autosave runs.** The editor toolbar could change height when the save status switched between "Unsaved changes" and "Saved", moving everything below it by about 28 px, so a tap could miss its target. The status now has its own row on small screens.
- The preview no longer queues up work while you type: documents are created one at a time, and an older preview that has not started yet is dropped when a newer one is requested. Downloads are never dropped.

**Quality**

- Every template is now also tested at the smallest and largest text size, on A4 and US Letter, with narrow and wide margins (112 checks on real PDF and Word files).
- Visual regression: the first page of every template is compared pixel by pixel with an approved reference image, so an unintended change to the look fails the build.
- New: docs/DOCUMENT_GENERATION.md (pipeline, guarantees, measured performance, limitations).

### Phase 4, milestone 2 — 14 templates and the template gallery (2026-11-22)

**Added**

- **12 new templates**, 14 in all:
  - ATS-safe: ATS Standard, **ATS Classic**, **ATS Compact**.
  - Designed: Professional Two-Column, **Modern**, **Executive**, **Minimal**, **Elegant**, **Corporate**, **Academic**, **Right Sidebar**, **Creative**, **Technical**, **Compact Two-Column**.
- **Template gallery** ("Choose a template…" in Design): every template shown as a real preview of *your* resume, grouped into ATS-safe and Designed, with a one-line description of each. Your choice applies straight away and can be undone.

**Fixed (found by the document tests before release)**

- The rupee sign (₹) disappeared from PDFs in serif-body templates, because the serif font has no ₹ character. Body text now always uses the sans font, which has it; serif is used for names and headings.
- **Two tabs: an edit could be silently overwritten.** If another tab saved the same resume in the instant between a keystroke and the editor's next render, or while the editor was loading that tab's version, the editor treated itself as unchanged and loaded the other version over the edit. Edits are now counted as they happen, and the editor re-checks before loading: any unsaved edit leads to the "Keep my version / Load the other version" choice, never a silent overwrite. Found by the browser tests (mobile WebKit); covered by new regression tests that fail on the old code.

**Quality**

- Every template is checked with real PDF and Word files for all test resumes: 715 checks for text completeness, margins, overlap, page breaks, links, fonts and Word structure. Every template's text colours are checked for contrast.

### Phase 4, milestone 1 — live preview and downloads (2026-11-22)

**Added**

- **Live preview of the real PDF** while you edit: beside the editor on wide screens, and in a full-screen dialog ("Show preview and download") on smaller screens. It updates about half a second after you stop typing. Zoom from 75% to 200%.
- **Outline (text)** view of the preview: the same content as headings and lists, readable by screen readers.
- **Download PDF** and **Download Word (.docx)**, named after you ("Asha Rao – Resume.pdf"). Downloads wait until the problems listed under Checks are fixed.
- **Design** panel: choose the template (ATS Standard or Professional Two-Column), page size (A4 or US Letter), margins, text size, accent colour and date format. Changes can be undone.

**Changed**

- Editor panels are named regions, so screen-reader users can jump to "Design", "Personal details" and so on.
- Font licences (SIL OFL) are now served with the app at `/licenses/`.

**Notes**

- PDF and Word files are created on your device in a background worker; nothing is uploaded. The PDF engine, pdf.js and the fonts load only when a preview is first shown.

### Phase 3, milestone 4b — master profile (2026-11-22)

**Added**

- **My profile** (`/profile`, in the main navigation): enter your details, experience, education and skills once. It uses the same editor as resumes (autosave, undo, checks) and is saved on first change.
- **Start a resume from your profile**: when a profile exists, "Copy my details from My profile" is ticked in the Create dialog. The resume gets a copy (TD-014): later profile edits never change existing resumes, and edits to a resume never change the profile.
- Backups include the profile. "Add as copies" keeps an existing profile instead of overwriting it.

### Phase 3, milestone 4a — your data: backup, restore, delete everything, temporary mode (2026-11-22)

**Added** (Privacy page, "Your data")

- **Download a backup**: one JSON file with all resumes, the profile, photos, preferences and any records that can't be opened. It is created on the device and never uploaded.
- **Restore from a backup**: the file is checked first (in a background worker) and a preview shows what it contains and anything that can't be used.
  - **Add as copies** keeps current data. Clashing titles get "(imported)", and identical photos are stored once.
  - **Replace everything** asks for confirmation, offers to back up current data first, and writes in one step that is undone completely if anything fails.
  - Damaged or newer-version records in a backup are kept aside, never dropped.
- **Delete everything**: removes ApplyMate's whole database from this browser after confirmation (with a backup offer). Other open tabs stop and show "All ApplyMate data was deleted".
- **Storage report**: space used, space available, whether the browser protects the data from automatic clean-up, and a warning at 80%.
- **Temporary mode**: if the browser blocks storage, ApplyMate still works in memory, with a warning on every page and backup available.
- **Backup reminder** in My resumes, 30 days after the last backup when there are changes since (never on day one); can be postponed for 30 days.
- Editor: when saving fails, **Download this resume** keeps the unsaved work safe.

**Fixed**

- The bundle-size check counted only the entry script, not preloaded chunks. It under-reported once the bundler split shared code. Initial JS is now measured correctly: 124.0 KB gzip.
- THIRD_PARTY_NOTICES now lists `dexie` and `zod` (shipped since milestone 1) and `fake-indexeddb` (temporary mode).

### Phase 3, milestone 3 — resume editor (2026-11-22)

**Added**

- **Editor** (`/resumes/:id`), opened from the library or straight after creating a resume:
  - personal details, links, and optional regional details (date of birth, nationality, declaration);
  - forms for all 12 section kinds: summary, experience, education, technical and soft skills, projects, certifications, achievements, languages, publications, volunteer, custom;
  - entries and bullet points: add, remove, Move up / Move down; Enter in a bullet starts the next one;
  - sections: show/hide on the resume, rename, add, remove, reorder, collapse.
- **Autosave**: 800 ms after the last change, and immediately when the tab is hidden, closed or left. Status: Saved, Unsaved changes, Saving…, Not saved (with Try again).
- **Two tabs**: a clean tab loads the other tab's changes; a tab with unsaved changes pauses autosave and asks which version to keep; a resume deleted elsewhere can be saved as a new one.
- **Undo and redo**: buttons and Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y; 100 steps; typing in one field within 500 ms is one step.
- **Inline checks**: problems and suggestions appear under the field after you leave it, and in a Checks list with "Go to field".

**Changed**

- Creating a resume opens it in the editor. Resume titles in the library link to the editor; a blank title shows as "Untitled resume".
- `TextField` can show a non-blocking warning linked through `aria-describedby`.

**Fixed (found by tests before release)**

- After navigating to a page that first shows a loading state (the editor), keyboard focus was lost when the loading heading was replaced. The new page heading now takes focus (seen in WebKit).

**Known issues**

- R11 widened: Firefox also crashes while axe-core scans editor pages, which have no Select. Root cause not isolated; affected Firefox axe scans are `fixme`; a manual NVDA + Firefox check is required.

**Decisions (owner approved)**

- Reordering is buttons-only; drag-and-drop is not built (TD-016 amended).
- Editor state uses React `useReducer`, with no new dependency (TD-015 amended).

**Not done in this milestone**

- Photo upload: Phase 4, when a template first renders a photo.

### Phase 3, milestones 1–2 — data layer and resume library (2026-11-22)

**Added**

- Zod schemas as the source of truth for the data model:
  - a migration pipeline;
  - content checks for name, email, phone, unsafe links, date order and long bullets.
- IndexedDB storage (Dexie):
  - resumes, profile, photos, settings, install metadata;
  - quarantine for damaged records;
  - revision-based conflict protection;
  - cross-tab notifications.
- **Resume library** (`/resumes`):
  - create, rename, duplicate, delete with confirmation;
  - sort (remembered);
  - notices for damaged records and for data saved by a newer version.
- The browser is asked to keep ApplyMate's data persistent after the first resume is created.

**Changed**

- PDF and DOCX output only make links clickable for `https:`, `http:` and `mailto:`. Other targets are shown as plain text.
- Storage and library code load on demand. Initial JS is 120.8 KB gzip (budget 200 KB).
- Privacy and landing page text updated to describe what is stored now.

**Fixed (found by tests before release)**

- Dexie 4 silently opens databases created by a newer app version. These are now detected, and the app refuses to write.
- An error-name collision with Dexie (`NotFoundError` → `RecordNotFoundError`).
- Damaged records were not shown on the first load (query order).
- Library cards overflowed at 320 px.
- The name dialog did not focus its field.
- The initial JS budget was exceeded before code-splitting.

### Phase 2, milestone 2 — quality tooling, components, browser tests, CI (2026-11-22)

**Added**

- Linting with oxlint, including type-aware rules via oxlint-tsgolint (TypeScript 7 native), and formatting with Prettier. typescript-eslint was not used because it supports only TypeScript < 6.1 (TD-019).
- Accessible UI components:
  - TextField and TextArea, SelectField, ComboBoxField, Checkbox, Switch;
  - Dialog and ConfirmDialog;
  - MenuButton, Tabs, Tooltip;
  - toast notifications through `notify()`;
  - Spinner and Skeleton, and Button pending and danger variants.
- `/design-system` showcase. It is available in development and test builds only and compiled out of production, which a bundle check verifies.
- Playwright browser tests on Chromium, Firefox and WebKit, across desktop, tablet and mobile profiles plus 320 px reflow, with axe WCAG 2.2 AA checks and keyboard-only journeys.
- GitHub Actions CI:
  - audit, format, lint, types, unit and document tests, build and bundle check;
  - per-engine browser jobs;
  - failure artifacts.
- Docs: SECURITY.md (with the planned production CSP), ACCESSIBILITY_GUIDELINES.md, TESTING_STRATEGY.md, THIRD_PARTY_NOTICES.md and this changelog.

**Fixed**

- The accent colour is now validated with a type guard instead of an unsafe cast.
- The pdfmake module shape is checked at runtime.
- A checkbox validation error no longer stays attached to the checkbox (via `aria-describedby`) after it is fixed.
- Confirmation dialogs focus Cancel first.

**Known issues**

- R10: automated Microsoft Word verification is blocked by a hidden Word dialog on the development machine.
- R11: Firefox crashes when axe-core computes the Select trigger's accessible name. The affected scans are marked `fixme` in Firefox, and a manual screen-reader check is required.

### Phase 2, milestone 1 — application shell (2026-11-21)

- Vite 8, React 19, React Router 8, Tailwind v4, React Aria app at `http://localhost:5173`.
- Landing, My resumes (empty state), Privacy and 404 pages.
- Design tokens with contrast tests.
- Accessible shell: skip link, landmarks, route focus and announcements, reduced motion.

### Phase 1.6 — export feasibility spike (2026-11-21)

- Layout IR, plus two templates (ATS Standard and Professional Two-Column).
- A pdfmake PDF renderer and a `docx` DOCX renderer sharing one IR.
- A 97-check document test matrix on real files.

### Phase 1.5 — environment and documentation (2026-11-21)

- Separate git repository, Node 24 LTS, pnpm.
- Product requirements, architecture, data model, roadmap and technical decisions.

### 2026-12-12 — Owner roadmap approvals

- Recorded M5 conditional approval, Studio resumption, approved browser floor and Cloudflare Pages hosting; AI remains on hold and comprehensive manual UAT is scheduled for release preparation. Documentation only.
