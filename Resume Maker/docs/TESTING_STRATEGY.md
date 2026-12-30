# ProgressMiles — Testing Strategy

| | |
|---|---|
| Last updated | 2026-11-22 (Phase 3, milestone 3) |
| Related | [ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md) · [SECURITY.md](SECURITY.md) · [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) |

## 1. Principles

- **Real artefacts, no mocks for outputs.**
  - Document tests generate real PDF and DOCX files and re-read them.
  - Browser tests run against a production-style build.
- **No silent failures.**
  - Playwright `retries: 0`: flaky tests are fixed, not retried into passing.
  - Every `skip`/`fixme` carries a reason in code and is listed in §5.
- **A feature is not done until its tests have been executed and pass.** Compiling is not enough (Definition of Done, DEVELOPMENT_ROADMAP.md).
- **Emulation is not a device.** Browser-engine and viewport emulation do not replace testing on physical phones and tablets, or with real assistive technology (§4).

## 2. Layers

| Layer | Tool | Location | What it covers | Count (2026-11-22) |
|---|---|---|---|---|
| Document matrix | Vitest (Node) + pdf.js + mammoth + fflate | `tests/documents/` | 2 templates × 3 fixtures × PDF + DOCX: text completeness, page size and count, blank pages, margins/clipping, overlap, split bullets, links, embedded fonts, metadata, DOCX structure (styles, numbering, keep-with-next, hyperlinks, no tables in ATS), hidden and empty sections, reading order; render time is recorded in report.json, not asserted (speed budgets are checked in `performance.test.ts`, Phase 9 M4) | 99 (+4 conditional skips) |
| Document settings matrix | Vitest (Node) + pdf.js + mammoth | `tests/documents/variants.test.ts` | Every template × long fixture × (90% text, A4, narrow) and (110% text, US Letter, wide): page size, content in PDF and DOCX, no clipping, no overlap, DOCX page size and margins | 112 |
| PDF visual regression | Vitest + pdf.js + @napi-rs/canvas | `tests/documents/visual.test.ts`, references in `tests/documents/golden/` | Page 1 of every template vs. its approved reference image (≤ 0.5% pixels changed, channel tolerance 48); diff images on failure; `pnpm test:golden` updates after intended changes | 14 |
| Render queue | Vitest (Node) | `apps/web/src/features/preview/renderProtocol.test.ts` | Newer preview requests cancel older queued ones with the same key only; arrival order; message validation | 3 |
| Design tokens | Vitest | `apps/web/src/styles/tokens.test.ts` | WCAG contrast of 24 colour pairs, read from `tokens.css` | 25 |
| Data model | Vitest | `packages/resume-schema/src/schema.test.ts` | Strict schema acceptance and rejection, migrations and newer-version detection, content checks, `isSafeHref`, privacy (no values in errors) | 57 |
| Renderer link safety | Vitest | `packages/layout-engine/src/partials.test.ts` | Unsafe link targets are never emitted as links in any template | 2 |
| Storage | Vitest + fake-indexeddb | `apps/web/src/repositories/local/store.test.ts` | CRUD, optimistic concurrency and races, quarantine, newer-version DB/records, asset de-dup and GC, cross-tab notifications, settings defaults, quota error mapping | 25 |
| Editor logic | Vitest (Node) | `apps/web/src/features/editor/editorLogic.test.ts` | Undo/redo reducer (order, redo cleared by new change, 500 ms coalescing, 100-step cap, reset); text cleaning (control characters, limits); list and date parsing; immutable move/remove/insert; check index and location labels | 15 |
| App and components | Vitest + Testing Library + axe-core (jsdom) | `apps/web/src/**/*.test.tsx` | Routes, titles, landmarks, focus management (including route-heading focus after a loading state), skip link, forms and validation, pending states, dialogs (focus trap and restore, async errors), notifications; library page (create → editor, title links, rename, duplicate, delete, sort, cross-tab, quarantine, storage states); **editor** (load, not found, autosave delay and save-on-hide, input cleaning, undo/redo by button and shortcut including date and list fields, inline checks and Go to field, entries, bullets with Enter, dates, skills, section move with focus kept, hide/remove/undo/add, cross-tab reload, conflict keep/load, deleted elsewhere); axe in default, error and open-dialog states | 84 (21 app + 2 route focus + 14 component + 17 library + 20 editor + 3 autosave races + 7 profile) |
| Backup, restore, delete everything, temporary mode | Vitest (Node) + fake-indexeddb | `apps/web/src/repositories/local/dataAdmin.test.ts` | Export contents; exact round-trip into an empty browser (resumes, profile, photo bytes, settings, set-aside records); replace with rollback on failure; add as copies (new ids, renamed titles, photo de-duplication, existing profile kept); invalid files rejected with nothing written; damaged/newer records set aside; database deleted and other tabs told; temporary store isolation; backup reminder rule | 21 |
| ATS engine | Vitest (Node) | `packages/ats-engine/src/*.test.ts` | Formatting checks (each risk and its absence, hidden sections ignored); job ad analysis (importance from headings and inline cues, benefits ignored, no matches on ordinary words, symbol-aware terms, where the resume shows each skill, experience phrases, empty ad); platform notes (every source is in the research log, unverified systems carry no facts, file fit by format and size) | 20 (8 rules + 7 job ad + 5 platforms) |
| ATS read-back on real PDFs | Vitest (Node) + pdf.js | `tests/documents/ats-extraction.test.ts` | Every template × fixture: all text recovered, headings and contact readable, order kept in single-column templates; a damaged text proves lost lines, reordering and a lost email are reported | 43 |
| Privacy (N7) | Playwright, all projects | `e2e/privacy-network.spec.ts` | A full journey (create, personal details, preview, PDF and Word downloads, ATS read-back, Job match, import) makes no http(s) or WebSocket request outside the app's origin. Proven to fail on a planted request | 6 (1 per project) |
| Security policy (Phase 9 M1) | Playwright, all projects; Vitest | `e2e/fixtures.ts` (every browser test), `e2e/security-headers.spec.ts`, `apps/web/src/app/trustedTypes.test.ts` | Every browser test runs against the production build served with the production headers (`apps/web/securityHeaders.ts`) and fails if the browser reports any policy violation (proven: removing the React Aria style hash made the tests fail and name the blocked style). The header test checks every header on the page, a deep link, an unknown address, a script and a worker file (desktop Chromium only; skipped in the other 5 projects). The Trusted Types address check approves only the app's own script files | all browser tests + 1 header test + 2 unit |
| Upload hardening | Vitest | `dataAdmin.test.ts`, `importResume.test.ts` | Backup photos must carry a real PNG/JPEG signature (an SVG labelled PNG is skipped); Word decompression stops at the size limit whatever size the file declares (zip bomb) | 3 |
| Wide screens and durability (N10, N6) | Playwright, all projects | `e2e/coverage.spec.ts` | Every page and the editor at 1920 and 2560 px (no horizontal scroll, preview beside the editor, fields not stretched); closing the tab right after typing loses nothing; persistent storage is requested | 3 per desktop project (wide screens skipped on phones and tablets) | Vitest (Node) + pdf.js | `tests/documents/contact-wrap.test.ts` | Every template: no short contact item (email, profile links) is split across two lines. Fails on the old code in 6 templates | 14 |
| Database upgrade | Vitest (Node) + fake-indexeddb | `apps/web/src/repositories/local/dbVersion.test.ts` | A version 1 database opens with its resumes under version 2; the new secrets table never reaches a backup | 1 |
| Import round-trip on real files | Vitest (Node) + pdf.js + DOCX reader | `tests/documents/import-roundtrip.test.ts` | Every template × 2 fixtures × PDF and DOCX imported back: name, email, phone, job titles, employers, dates, bullet counts, education, skills; and for all 3 fixtures every visible text is recovered | 70 |
| Importer | Vitest (Node) | `packages/ats-engine/src/importResume.test.ts`, `apps/web/src/features/import/readResumeFile.test.ts` | Other common layouts (title and employer on one line, "-" bullets, Word heading styles), report wording, nothing dropped, control characters and limits, PDF line rebuilding, DOCX paragraphs and styles; file type from bytes, size limit, .doc and damaged files refused. Phase 9 M2: partly-contact lines kept, capitals as list items, one-line certificate lists, title/employer order and place, labelled fields, spoken vs programming languages | 19 (15 importer + 4 file reading) |
| Import accuracy (Phase 9 M2) | Vitest (Node) + pdf.js + DOCX reader | `tests/documents/import-accuracy.test.ts`, `tests/documents/import-corpus/` | 24 test resumes for invented people, built as real files in other tools' typical layouts, imported through the upload path and scored field by field (18 measures, report in `__output__/import-accuracy.md`). Tuning set: `layouts.ts` and `holdout.ts` (round-1 held-out, used for tuning after its first run). Held-out set: `holdout2.ts`, written before its first run. First runs on record: round 1 jobs 7/16, text kept 105/114; round 2 jobs 10/12, bullets 6/12, name 5/6, city 5/6. Fails if any measure drops below its baseline (now all correct; tuned). New layouts should be added as a fresh held-out set, measured once before any fix | 1 (24 files, 18 measures) |
| Job match accuracy (Phase 9 M3) | Vitest (Node) | `tests/job-match/job-match-accuracy.test.ts`, `tuning.ts`, `holdout.ts` | 16 job ads for invented employers in eight fields (healthcare, sales, finance, education, operations, customer service, marketing, technology), each with a hand-written answer key: skills asked for and their importance, and experience requirements. Measures: requirements recognised, importance right, false finds, experience found (report in `__output__/job-match-accuracy.md`). First runs on record: before M3, tuning 29/86 and held-out 19/77 recognised; after M3, held-out 61/77 recognised, 60/77 importance, 1 false find, 7/7 experience (its misses left unfixed so it stays held out). Fails if any measure gets worse than its baseline. New fields should be added as a fresh held-out set, measured once before any fix | 1 (16 ads, 4 measures) |
| Oldest supported browsers (N9, Phase 9 M4) | Playwright, desktop Chromium | `e2e/oldest-browser.spec.ts` | Removes every JavaScript and DOM built-in newer than Chrome 111, Safari 16.4 and Firefox 128 from the page and from every worker file as it loads, then runs a whole journey: create, edit, job match, preview, PDF and Word download, ATS read-back, import. Fails on any page error, and checks that the render, import and pdf.js workers were all rewritten. First run found a real gap: pdf.js 6 calls `Promise.withResolvers` (Safari 17.4, Chrome 119) even in its legacy build; fixed with `apps/web/src/lib/polyfills.ts` | 1 (skipped in the other projects) |
| Time limits and recovery (Phase 9 M4) | Vitest; Playwright, Chromium projects | `renderClient.test.ts`, `timeLimit.test.ts`, `PreviewPanel.test.tsx`, `polyfills.test.ts`; `e2e/preview.spec.ts` "a draw that never finishes…" | A PDF or Word file that takes over 20 s is stopped with a clear error, its worker replaced, and the requests waiting behind it still answered; a late answer from the stopped worker is ignored. A preview draw over 15 s is stopped with a clear error; "Try again" draws it (proven to fail with the limit raised to 600 s) | 7 unit + 1 per Chromium project |
| ATS panels | Vitest + Testing Library + axe-core (jsdom) | `apps/web/src/features/ats/*.test.tsx`, editor tests | ATS check updates with the resume; Job match found/missing lists, honest advice, empty-result message, "mostly outside the list" warning and lines to check yourself, axe | 10 (2 editor + 4 Job match + 2 platform notes + 2 template gallery sample content) |
| Browser E2E | Playwright + @axe-core/playwright | `e2e/` | §3 | 496 passed / 20 skipped across 6 projects: Chromium, Edge, WebKit desktop, tablet and phone, all under the production security policy (2026-12-07, Phase 9 M1; Firefox run separately: 78 passed / 8 skipped; 6 of the skips are wide-screen tests on phones and tablets, 5 are the header test, which runs only in desktop Chromium) |
| Real Word | PowerShell + Word COM | `scripts/verify-docx-in-word.ps1` | Opens every DOCX in Microsoft Word, compares page counts with the PDF, exports Word's own PDF | **Blocked (R10)** |
| Production bundle | Node script | `scripts/check-prod-bundle.mjs` | No dev-only code; initial JS ≤ 200 KB gzip | 1 check |

## 3. Browser matrix (Playwright)

| Project | Engine | Device profile |
|---|---|---|
| desktop-chromium | Chromium | Desktop Chrome 1280×720 |
| desktop-edge | Chromium (installed Microsoft Edge) | Desktop Edge 1280×720; Windows dev machines only, not CI |
| desktop-webkit | WebKit (Safari engine) | Desktop Safari 1280×720 |
| tablet-webkit | WebKit | iPad (gen 7) |
| mobile-chromium | Chromium | Pixel 7 |
| mobile-webkit | WebKit | iPhone 14 |

Plus an explicit **320 CSS px** reflow test on every engine.

Tests run against `vite build --mode e2e`, served by `vite preview`. This is the production build plus the `/design-system` showcase.

**Coverage:**

- Every page: title, single h1, WCAG 2.0/2.1/2.2 A and AA axe **including colour contrast**, and no horizontal scroll.
- Keyboard-only journeys:
  - skip link;
  - navigation focus to h1;
  - form validation with focus on the first invalid field;
  - select, combobox, checkbox and switch;
  - pending state, then success and error notifications (errors persist beyond the 8 s auto-dismiss);
  - dialog focus trap and restore;
  - menu → alert dialog with Cancel focused first;
  - tabs with arrow keys;
  - tooltip shown on focus and dismissed with Escape.
- Reduced motion, and a visible focus indicator of at least 2 px.
- Resume library:
  - keyboard-only create;
  - data survives a page reload;
  - rename, duplicate and delete with confirmation;
  - remembered sort order;
  - **two tabs stay in sync**;
  - a record corrupted directly in IndexedDB is set aside and can be removed;
  - landing and privacy pages create no database;
  - 320 px reflow.
- Resume editor:
  - fill in personal details, a position with dates and bullets (Enter starts the next bullet); everything is still there after a reload;
  - leaving right after typing still saves;
  - undo/redo with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z;
  - keyboard section reordering, with focus kept on the control and the order saved;
  - hide, remove and add sections;
  - inline errors linked to the field, and Go to field from the Checks list;
  - **two tabs**: a clean tab loads changes; with edits in both, exactly one tab asks which version to keep, and both tabs end up with that version;
  - unknown resume; axe with an entry open and with errors shown; 320 px reflow with an entry open.
- Your data (Privacy page):
  - download a backup and restore it as copies in a fresh browser profile;
  - replace everything: Cancel focused first, backup offered first, axe with the dialog open;
  - a non-backup file is rejected and nothing changes;
  - delete everything: the IndexedDB database is gone (`indexedDB.databases()`) and another open tab stops and can start again;
  - temporary mode with IndexedDB blocked: works in memory, warning on every page, backup still downloads, data gone after reload.
- My profile: fill in once, persists after reload, a new resume copies it (option on by default); axe; 320 px reflow.
- Live preview: the real PDF drawn by pdf.js (canvas count, page label, zoom), Outline (text) headings, real PDF (`%PDF-`) and DOCX (`PK`) downloads with the expected file names, downloads blocked by problems, template and page-size changes saved, full-screen preview dialog on a 390 px screen with focus returned. Preview tests have a 90 s budget: the first preview loads several MB.
- axe scans exclude React Aria's internal live announcer (`[data-live-announcer]`, known issue R15).

## 4. Manual testing (required before each release)

Automated checks cannot establish these:

- [ ] **Physical devices:** at least one iPhone (Safari), one Android phone (Chrome) and one tablet. Touch, on-screen keyboard and orientation changes.
- [ ] **Screen readers:**
  - NVDA + Firefox, NVDA + Chrome;
  - VoiceOver + Safari (macOS and iOS);
  - TalkBack + Chrome.
  - Full checklist in ACCESSIBILITY_GUIDELINES.md §2.
- [ ] **Real Safari on macOS:** keyboard paths through links with Option+Tab, and with "Press Tab to highlight each item" on.
- [ ] **Microsoft Word:** open every generated DOCX, with no repair prompt. Check headings, bullets, hyperlinks, margins and page breaks. LibreOffice as a secondary check. **This is a release requirement; DOCX is not "fully verified" until it is done (R10).**
- [ ] Print the PDFs, and view them in Adobe Acrobat Reader and a browser viewer.

## 5. Current skips and known issues

| Test(s) | Projects | Reason | Tracking |
|---|---|---|---|
| Skip link; keyboard nav to links | All WebKit (3) | WebKit skips links on Tab by default (Safari setting); Playwright's WebKit on Windows/Linux has no Option+Tab | Covered in Chromium/Firefox + manual Safari |
| Tooltip on focus | Mobile and tablet (3) | Tooltips are hover/focus affordances; touch relies on visible labels | By design |
| axe scan of `/design-system`; axe scan of form error state; axe scan of populated library (Sort control); axe scans of the editor (entry open; errors shown) and of My profile | Firefox (6) | **R11**: Firefox content process crashes while axe-core runs on these pages. Root cause not isolated (investigation in ACCESSIBILITY_GUIDELINES.md §3); not specific to the Select | Manual NVDA + Firefox check of library, showcase and editor required; re-test on axe-core, Firefox or React Aria updates |
| — (misleading second failure, **cause found and fixed**) | All WebKit | "CSP violation: style-src-elem blocked inline at :5" appeared in WebKit alongside unrelated failures (data restore, mouse drag, 2026-12-15/16). Cause, reproduced 2026-12-17: Playwright's failure screenshot adds a `<style>` that hides the text cursor, and the production policy blocks it in WebKit (Chromium is not affected). The app itself was not breaking the policy. `e2e/fixtures.ts` now reports policy messages of an already-failed test as an annotation instead of a second failure; passing tests are still checked strictly. | Fixed 2026-12-17 |
| Optional intro: video playback; "cannot be loaded" note | All WebKit (3) | Playwright's WebKit on Windows reports WebM as playable but never loads it (2026-12-17). Playback and the note are checked in Chromium; Safari on real devices in MANUAL_RELEASE_CHECKLIST.md §4 | Manual Safari check |
| Optional intro: video, reduced motion, accessibility scan | Firefox | Playwright's Firefox on GitHub's Linux runners crashed the page once the video loaded (run 50018102791, 2026-12-17). In Firefox the intro tests block the video and check the written-steps fallback; the reduced-motion test is skipped; the axe scan (about 20 s there, R11) runs in Chromium and WebKit. `test.slow()` for Firefox: starting it took over 45 s of the 60 s budget on the loaded machine. | Manual Firefox check, MANUAL_RELEASE_CHECKLIST.md §5 |
| — (intermittent failure: **root cause found and fixed**) | mobile-webkit, desktop-firefox | Tapping "Show preview and download" at 390 px sometimes did nothing (3 times in full runs). Cause: the editor toolbar wrapped differently depending on the save-status text ("Unsaved changes" vs "Saved"), so content below it moved by 28 px when autosave finished, between aiming and tapping. A real layout-shift defect on phones. Fixed: the status has its own row on small screens. Regression test "content does not jump while autosave runs" fails on the old layout (402 → 374 px) and passes on the new one. The earlier "Go to field" failure (also a tap shortly after editing) is likely the same cause. | Fixed 2026-11-25 |
| — (intermittent failure: **root cause found and fixed 2026-12-29**) | All WebKit | "Entry actions reach the library, profile and data controls" clicked "Backup and restore" and stayed on Home (20, 21, 25 and 29 Dec on GitHub). A real layout shift: the lazy "Resume examples" block moved the link while it was being clicked. Reproduced locally by varying when the block arrives: 9 of 36 desktop clicks lost before the fix, 0 of 45 after. Regression test "home content does not move when its later parts load" fails on the old build (388 to 770 px) | Fixed 2026-12-29 |
| — (intermittent failure, **likely cause: WebKit bug, not proven**) | desktop-webkit, mobile-webkit | "Fill in My profile once…": the first `page.goto('/profile')` never finished loading within 90 s, once, on GitHub (run 51760356146, 2026-12-25). 16 of 16 repeats passed locally on 2026-12-29 (desktop and phone WebKit). Second time 2026-12-29: "a brand-new resume shows sample content…", `page.goto('/resumes')`, phone WebKit, run 52575080625; 82 of 82 fresh visits loaded locally on Windows (longest 3.3 s). Matches [WebKit bug 327297](https://bugs.webkit.org/show_bug.cgi?id=327297) (open, seen on Linux, worse on a busy machine): a visit that changes Cross-Origin-Opener-Policy sometimes never completes. Our pages send that header, and each test starts from a blank page without it. Possibly related, 2026-12-30: one WebKit visit on Windows to the live site stalled the same way just after a publish (DEPLOYMENT.md). Not known whether Safari on Apple devices is affected | Keep the header (security) and no automatic retries. If it recurs, read the trace, and compare runs with and without the header on Linux |
| — (intermittent failure, not a skip) | mobile-webkit | Once in about 38 runs of "inline checks … Go to field", focus did not reach the field. Not reproduced in 35 targeted repeats (20 probing where focus lands; 15 of the real test). React Aria's toast focus restore was ruled out (it only acts when focus is inside the toast region). Suspected: on phone widths the 8-second "Created" toast covers the bottom of the page and took the tap. The editor tests now dismiss that toast first. | Watch future runs; reopen if it recurs |
| Time budget per test: 60 s default, 90 s WebKit (config `timeout`) | All projects | Playwright's desktop WebKit on Windows took up to 33 s for an editor journey that takes 4.6 s in Chromium and 8.9 s in mobile WebKit (same engine): CPU contention on the 8 GB machine, not app slowness. On a heavily loaded run, journeys hit the 30 s default. A file-level conditional `test.slow()` did not raise the budget in practice, so the WebKit projects set `timeout: 90_000`. Since Phase 4, every editor visit at desktop width also renders the live preview (pdfmake + pdf.js), and on a loaded run Firefox journeys exceeded 30 s too; the default is now 60 s. Not a skip and not a retry; every assertion still runs. | Review on faster CI runners |
| — (one hung run, not a skip) | WebKit | One full run (2026-11-22) stopped making progress for 30+ minutes, after the temporary-mode test had failed in all WebKit projects (the test's way of blocking IndexedDB did not work in WebKit; fixed). The next full run passed in 10.6 min. Cause of the hang not established. A 45-minute `globalTimeout` now makes any hang fail the run visibly. | Watch future runs |
| — (two hung runs, not skips) | desktop-firefox | **Recurred** on 2026-11-26 (Phase 6 M4 run): Firefox froze again at the same place (`shell.spec.ts`, `/no-such-page` axe scan); the 45-minute `globalTimeout` stopped the run (139 passed, 0 failed, 316 not run). Not investigated further by owner decision: Firefox is deferred (R16). First occurrence: one full run (2026-11-26, Phase 6 M2) stalled for about 36 minutes in two `shell.spec.ts` tests, both stuck while Playwright was creating the page, and ended with a Firefox protocol error (`Browser.removeBrowserContext`: `_maybeDontRestoreTabs` … undefined). The `globalTimeout` stopped the run, so it does not count as a pass. The same file then passed 3 times in a row in Firefox (54/54), and the full matrix was rerun. The error comes from inside the browser, not from app code. | R16: investigate before release (isolate, then report upstream to Playwright if it is a browser bug) |
| — (test design, fixed; not a skip) | mobile-webkit, then desktop/tablet WebKit | The import browser test timed out (90 s) although every step succeeded. Causes, measured: (1) it forced a 1366 px desktop window on the phone profiles, so the live preview drew 3x-density canvases at desktop width (mobile WebKit 1.3 min per test; 24 s at the phone's own size); (2) after splitting it per format, two import tests ran side by side and two WebKit browsers drawing previews overloaded the 8 GB machine (over 90 s each; about 15 s each alone). Fixed: each device uses its own screen size (phones download from the preview dialog, as users do), and the tests in `import.spec.ts` run one after another. No assertion removed, no time limit raised. | Fixed 2026-11-26 |
| — (intermittent, not a skip) | mobile-webkit | "My profile has no axe violations" once waited just over 10 s for the profile form in a full run (2026-12-02); the snapshot taken at failure shows the form fully loaded. 5 targeted repeats passed in 3–6 s. Load on the 8 GB machine during the 462-test run, as seen before with WebKit. | Watch future runs |
| — (real defect, fixed; not a skip) | tablet-webkit, mobile-webkit | **Data loss on close (Phase 8 M4):** closing the tab within about a second of typing lost the text in iPhone/iPad WebKit (3 of 4 runs with no wait, 1 of 4 after 0.3 s, none after 1.5 s): the save started on close is asynchronous and the page ended first. Fixed with a synchronous emergency copy (`draftStore.ts`) restored on the next open. The test passes 10 of 10 after the fix | Fixed 2026-12-02 | Non-edge fixtures (4, Vitest) | Applies only to the edge-case fixture | By design (`it.runIf`) |
| — (intermittent; **resolved 2026-12-12, Phase 9 M4**) | Vitest: `export.test.ts` "PDF: renders in under 2 s" (ats-classic × shortFresher); `EditorPage.test.tsx` two undo/redo tests | On 2026-12-03 one `pnpm check` run on battery (43%, processor at 1.2 GHz) failed these three time-limited tests; rerun at once on the same code, all 740 tests in those files passed, and a second full `pnpm check` passed (1,298). Timing limits under heavy load on a low-power laptop, not a defect. | Resolved (Phase 9 M4): the two per-file timing checks were removed from `export.test.ts` (times still go to report.json); speed is checked in `performance.test.ts`, which now measures processor time, not wall-clock time, so a busy machine does not fail it (PDF median 249 ms processor time). Save waits in the editor and profile tests allow 15 s and each web test 60 s: budgets that catch a hang, not speed checks. With 8 busy processes on 8 cores one editor journey took over 20 s; on this 8 GB laptop, parallel jsdom workers also run short of memory and pause for minutes (2026-12-12) |
| — (intermittent under local load, not a skip) | tablet-webkit | M4 automated UAT, 2026-12-14 (full 7-project run, 2 workers, 8 GB laptop): in "import a PDF file", saving did not finish after "Create resume from import", and "found and missing skills…" timed out. Both happened in the same minute, in parallel workers. Both also logged one blocked inline stylesheet with no source file ("style-src-elem blocked inline at :5"), in none of the other 597 tests. These are not the app's own styles, which would fail every WebKit test. Rerun 3 times each, alone and in parallel: 12 of 12 passed; both passed on GitHub on the same commit. | Watch; investigate (trace, and which page the stylesheet belongs to) if it occurs on GitHub or alone |
| — (intermittent on GitHub, **root cause found and fixed 2026-12-23**: a late focus move took focus out of the field while typing; see `lib/focusGuard.ts` and the slow-device test in `editor.spec.ts`) | tablet-webkit (GitHub, Linux) | "Download a backup, then restore it as copies in a fresh browser": on GitHub run 47341718133 (2026-12-04) the restored resume opened with an empty name; the next run passed. Locally: 15 of 15 repeats in tablet-webkit, then 30 of 30 across all 6 projects. Ruled out: the save status running ahead of the stored data (a throttled probe at 20x CPU slowdown never saw it), the editor's reload from storage (it re-checks for unsaved edits after reading). The test now checks the real data at each step (IndexedDB when the screen says Saved, checked once without retrying; the backup file's contents; IndexedDB in the fresh browser after restore), so a recurrence shows where the name was lost. Linux WebKit cannot be run on the dev machine (no WSL or Docker). | Investigate on the next recurrence with the step it fails at and GitHub's report |
| — (real defect, fixed; was failing in Firefox) | desktop-firefox | "Persistent storage is requested once": the app recorded the request only after the browser answered. Firefox asks the user with a prompt and its `navigator.storage.persist()` stays pending until they answer (probe 2026-12-04: still pending after 5 s; Chromium, Edge and WebKit answer `false` at once), so nothing was recorded and a Firefox user who ignored the prompt was asked again on every new resume. Fixed: recorded when asked; a refusal or error is ignored. The test now also counts the real `persist()` calls (exactly 1, and 0 on a later visit). New unit tests (pending, refused, missing API) failed on the old code. Passes in all 7 projects including Firefox | Fixed 2026-12-04 |
| — (intermittent, not a skip) | desktop-edge | Both wide-screen tests (1920 and 2560 px) failed in one full run on battery (2026-12-04): the preview stayed at "Updating…" for 30 s. Alone they passed 10 of 10, and the next full run on mains power passed (495, 0 failed). pdf.js legacy and modern builds measured the same (about 6 s per test), so the legacy switch is not the cause. Weakness found while investigating: previews are drawn one at a time in a shared queue with no time limit, so one stalled draw would leave every later preview at "Updating…" with no error. | Phase 9 reliability: add a time limit and a clear error to preview drawing |
| — (intermittent, not a skip) | desktop-webkit | "a save that meets a newer stored version pauses autosave…" waited only 5 s for the conflict warning (stricter than the 10 s suite default) and missed it once in a full run on 2026-12-03; repeated 10 of 10 passes. Now uses the suite default. | Watch future runs |
| "Empty sections produce no heading" | Non-edge fixtures (4, Vitest) | Applies only to the edge-case fixture | By design (`it.runIf`) |

## 6. Commands

| Command | Runs |
|---|---|
| `pnpm check` | Format check → lint → type check → all Vitest suites → production build |
| `pnpm test` | Vitest: `documents` (Node) and `web` (jsdom) projects |
| `pnpm test:docs` | Document matrix only |
| `pnpm test:e2e` | Playwright, the regular run and commit gate: Chromium, Edge (where installed), WebKit (needs `pnpm exec playwright install chromium webkit`) |
| `pnpm test:e2e:firefox` | Playwright, Firefox only (deferred, R16; needs `pnpm exec playwright install firefox`); required before release |
| `pnpm test:perf` | Performance measurements (N1–N4) in desktop Chromium, one at a time; prints the numbers (section 9). Not part of the regular run: measured alongside other tests they are distorted by CPU contention |
| `pnpm check:bundle` | Production bundle check (after `pnpm build`) |
| `pnpm verify:word` | Real Microsoft Word verification (Windows + Word) |
| `node scripts/pdf-to-png.mjs` | Render generated PDFs to PNG for visual review |
| `node scripts/e2e-summary.mjs <report.json>` | Summarise a Playwright JSON report |

Windows note: running Playwright through `cmd /c` with a quoted, space-containing `-g "…"` filter hung once locally (root cause not established). Use a filter without spaces, or a file path.

## 7. Continuous integration and the GitHub Pages test site

The workflow lives at the top of the owner's repository, `t95532/Projects`: `.github/workflows/applymate.yml` (GitHub only runs workflows from the repository root, so the old `Resume Maker/.github/workflows/ci.yml` never ran and was removed on 2026-12-03). It runs on every push to `main` that changes `Resume Maker/` (or the workflow), and on demand.

1. **Job `checks`:** install with `--frozen-lockfile`; `pnpm audit --audit-level high`; `pnpm check` (format, lint, types, Vitest, build); `pnpm check:bundle`. The generated PDF and DOCX files (and any visual-regression diffs) are uploaded as an artifact.
2. **Job `e2e`** (needs `checks`): Chromium and WebKit projects must pass; Firefox runs and reports but cannot fail the workflow (deferred, R16). On failure the HTML report and traces are uploaded. Edge is not available on the Linux runners and runs only locally.
3. **Job `deploy`** (needs both): builds the app for `https://t95532.github.io/Projects/` (`APPLYMATE_BASE`), copies `index.html` to `404.html` so direct links open the app, and publishes it with GitHub Pages.

**GitHub Pages is the test host, not the production host:** it cannot send the mandatory security headers (Phase 9), and every GitHub Pages site of the same account shares one browser origin (`t95532.github.io`), so their storage is not isolated from each other. Production is planned on Cloudflare Pages once the test site passes (owner decision, 2026-12-03).

**Expected first-run risk (R14):** the PDF reference images were made on Windows; the Linux runner may draw text slightly differently and fail the visual tests. If so, the diffs are in the uploaded artifact and the references are regenerated for Linux deliberately, not loosened.
## 8. Next additions

| Phase | Addition |
|---|---|
| 3 | Zod schema and migration tests; IndexedDB repository tests (fake-indexeddb); autosave, undo/redo and backup round-trip E2E |
| 4–5 | Golden-image visual regression for PDF pages, and DOCX via LibreOffice in CI; full template × fixture × font-scale matrix |
| 6 | ATS rule unit tests; extraction round-trip on real exported files |
| 7 | AI provider contract tests (Ollama / OpenAI-compatible) with a local stub server; guardrail tests |
| 9 | Security-header and CSP verification on the deployed preview; Lighthouse CI performance budgets |

## 9. Performance (PRODUCT_REQUIREMENTS.md §5, N1–N4)

Measured 2026-12-02 on the development laptop: Intel i3-1215U, 8 GB RAM, integrated graphics, Windows 11, **on battery** (Balanced power plan, processor held at 1.2 GHz). The owner chose battery as the recorded worst case; earlier measurements the same day, apparently on mains power, were about twice as fast. Numbers vary by ±20% between runs on this machine, and are distorted when other tests run at the same time, so the official numbers come from `pnpm test:perf`, which runs the measurements alone.

| Target | Measured (on battery) | Earlier, likely on mains | Status | Test |
|---|---|---|---|---|
| N3: PDF < 2 s, DOCX < 1 s (3-page resume) | Node: 116 ms / 17 ms. In the app: 423–478 ms / 283–352 ms | In the app: 154–243 ms / 103–204 ms | **Met** | `tests/documents/performance.test.ts`, `e2e/performance.spec.ts` (asserted) |
| N4: 5-page PDF imported < 3 s, off the main thread | Node: 63 ms for 5 pages. In the app (3 pages): 1.06 s | 0.31–0.93 s | **Met.** The import now runs in a Web Worker (Phase 8 M3) | as above (asserted) |
| N1: first load LCP < 2 s (throttled: 4× CPU, 150 ms latency, 1.6 Mbps) | 2.51 s measured alone; 2.22–3.11 s with other tests running | 1.95–2.11 s | **At the edge on mains, missed on battery.** Initial JS is 124.6 KB gzip (budget 200 KB) | `e2e/performance.spec.ts` (regression guard: < 4 s) |
| N2: input latency < 50 ms (per keystroke, as INP) | median 112 ms, worst 160 ms measured alone; median 96–136 ms with other tests running | worst single event 40–64 ms (different metric) | **Missed on battery.** About a third of the time is the browser laying out the 127-field form; the rest is React re-rendering. Two tried fixes (deferring the review panels; `content-visibility`) gave no measurable gain and were reverted | as above (regression guard: median < 250 ms) |
| N2: preview refresh < 1.5 s after typing stops (revised from 0.5 s) | **1.44 s** measured alone (`pnpm test:perf`); 1.5–2.4 s when other tests ran at the same time | 1.4 s with the old 0.6 s wait | **Met, at the edge on battery.** The wait before redrawing was cut from 0.6 s to 0.3 s | as above (regression guard: < 4 s) |

**Found and fixed while measuring:** the development server watched build and test output (`dist-e2e`, rewritten by every test run), which kept it and the open app tab busy indefinitely (one instance used about 12 hours of processor time). Build and test output is now excluded from watching (`apps/web/vite.config.ts`); during a full test run it now uses 0.05 s.

**Open (owner decision needed):** typing latency on slow machines. A real fix means restructuring the editor so each field keeps its own text while typing and the resume updates after a short pause, instead of on every key.
