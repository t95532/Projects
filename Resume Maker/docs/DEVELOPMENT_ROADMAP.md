# ProgressMiles — Development Roadmap

| | |
|---|---|
| Last updated | 2026-12-29 |
| Current phase | **9 — Production readiness**: milestones 0 (test site), 1 (security policy), 2 (import accuracy) and 3 (job match) done; M4 done; automated UAT passed 2026-12-14 (TEAM_STATUS.md); **M5 started 2026-12-15** with offline use and Cloudflare Pages preparation (done, see progress below); release preparation next. Phase 7 (AI) is **on hold** |
| Next | Phase 9, milestone 5: owner's manual checks, domain, privacy policy and terms (MANUAL_RELEASE_CHECKLIST.md). Done 2026-12-29: user guide and Help page, Word check (R10), automated Firefox tests, live security check |

**Working rules for every phase:**

- Before a phase starts, state its objective, the affected files and the approach.
- Implement in small increments, and test each one.
- Inspect real outputs.
- Update the docs.
- Report what was completed, what is outstanding and what is blocked.
- A phase is not *done* until it meets the Definition of Done below.

## Definition of Done (per feature)

- [ ] Implementation complete, with no placeholder behaviour
- [ ] `tsc --noEmit` passes in strict mode
- [ ] Relevant unit, integration and E2E tests written and **executed**, and they pass
- [ ] No serious or critical axe violations; keyboard path checked manually
- [ ] No known critical security issues
- [ ] Error, empty and loading states handled
- [ ] Responsive behaviour verified at 360, 768 and 1280 px
- [ ] Documentation updated
- [ ] For exports: the real PDF and DOCX files pass content, structure and visual checks, and DOCX opens in Microsoft Word without repair prompts

## Phases

| Phase | Name | Size | Status |
|---|---|---|---|
| 1 | Discovery and architecture | — | ✅ Approved |
| 1.5 | Environment, repository, documentation | S | ✅ Done |
| 1.6 | Export feasibility spike | M | ✅ Done |
| 2 | Project foundation | M | ✅ Done. Open items: R10 Word check, R11 Firefox/axe, R14 CI has not run (no remote) |
| 3 | Resume engine | L | ✅ Done |
| 4 | Template engine | L | ✅ Done |
| 5 | Document generation (production) | XL | ✅ Done |
| 6 | ATS engine | L | ✅ Done |
| 7 | AI integration (local-first) | L | ⏸ On hold (owner, 2026-12-02): key AI decisions pending. Milestone 1 work parked on branch `phase-7-ai-on-hold` (not fully checked) |
| 8 | Quality assurance hardening | M | ✅ Done (open for the owner: typing speed on slow machines, manual release checklist) |
| 9 | Production readiness | M–L | 🔄 Milestones 1–4 done; milestone 5 in progress: offline use and Cloudflare Pages preparation done, release preparation next. Order revised 2026-12-07 |

Sizes are relative effort: S < M < L < XL.

### Phase 1.5 — Environment, repository, documentation

- [x] Inspect the project folder (empty) and parent repository
- [x] Install Node.js 22 LTS — v22.23.5 (winget, `C:\Program Files\nodejs`), npm 10.9.9
- [x] Install pnpm — v10.34.9 (global npm install, user scope)
- [ ] Application build and test run — not applicable until Phase 1.6 creates the first package
- [x] Initialize a separate git repository with `.gitignore`, `.gitattributes`, `.editorconfig` and `.nvmrc`
- [x] Write PRODUCT_REQUIREMENTS, SYSTEM_ARCHITECTURE, RESUME_DATA_MODEL, DEVELOPMENT_ROADMAP and TECHNICAL_DECISIONS
- [x] Baseline commit
- [x] Owner decisions on TD-011 (browser embeddings) and TD-013 (Node 24): both approved 2026-11-21

### Phase 1.6 — Export feasibility spike (de-risk before building the editor)

Goal: prove that the TD-004/005/006/007 pipeline produces professional PDF **and** DOCX from one IR.

- Minimal workspace containing `resume-schema` (fixture types only), `layout-engine`, `render-pdf` and `render-docx`
- Two templates: one single-column (ATS-style), one two-column
- Three fixtures: short (1 page), long (3 pages), edge cases (long URLs, Unicode and Indian names, very long bullets)
- Automated checks:
  - text extraction from both formats;
  - section presence and order;
  - page counts;
  - no content outside the margins;
  - no blank trailing pages.
- Real-viewer verification:
  - DOCX opened in Microsoft Word (COM automation), saved as PDF, page count compared;
  - visual inspection of rendered pages.
- Measurements: render time and bundle size.
- **Exit decision**:
  - confirm pdfmake, or switch to @react-pdf/renderer;
  - decide the two-column strategy (risk R2).

**Results (2026-11-21):**

- [x] Workspace with `resume-schema` (types and synthetic fixtures), `layout-engine` (IR, partials, 2 templates), `render-pdf` and `render-docx`
- [x] 97 automated checks on real files (2 templates × 3 fixtures × PDF and DOCX), all passing:
  - A4 size;
  - page counts, with no blank pages;
  - all text present and selectable;
  - nothing outside the margins;
  - no overlapping text;
  - no bullet split across pages;
  - link annotations;
  - embedded fonts and metadata;
  - DOCX package parts, page size and margins, real numbered bullets, keep-with-next, hyperlinks, heading styles based on Word headings, and no tables in the ATS layout;
  - hidden and empty sections absent;
  - reading order.
- [x] Visual inspection of rendered pages (`scripts/pdf-to-png.mjs`). Two defects found and fixed, with regression tests added: a long unbroken token overflowed the margin, and a bullet split across pages.
- [x] Performance: PDF 53–125 ms, DOCX 9–35 ms (targets: 2 s and 1 s).
- [x] Exit decision: **pdfmake confirmed**. Two-column flows correctly; the minor sidebar-shading difference in DOCX is accepted (R2).
- [x] Open in real Microsoft Word: done 2026-12-29 (R10), 42 of 42 files.

### Phase 2 — Foundation

**Milestone 1 (done, 2026-11-21): a working app at `http://localhost:5173`**

- [x] `apps/web`: Vite 8, React 19, React Router 8, Tailwind v4, React Aria Components, strict TypeScript
- [x] Design tokens (`tokens.css`) with WCAG contrast tests (20 pairs), plus DESIGN_SYSTEM.md
- [x] Accessible shell:
  - skip link and landmarks;
  - `aria-current` on the active nav link;
  - one h1 per route and per-route document titles;
  - focus moves to the h1 after navigation, with a live-region announcement;
  - reduced motion.
- [x] Screens: landing, My resumes (honest empty state), privacy, 404
- [x] Primitives: Button, ButtonLink, Notice, EmptyState, Page
- [x] 21 app tests (jsdom + axe-core): zero axe violations on every route
- [x] Production build: 113 KB gzipped JS (budget 200 KB)
- [x] Verified in real Edge (headless screenshots) at 1280 px and 500 px. One focus bug found and fixed, with a regression test.

**Milestone 2 (done, 2026-11-22):**

- [x] Lint and format: oxlint + type-aware oxlint-tsgolint (TS 7 compatible; typescript-eslint is not, see TD-019) + Prettier. 21 initial findings fixed.
- [x] Components: TextField/TextArea, SelectField, ComboBoxField, Checkbox, Switch, Dialog, ConfirmDialog, MenuButton, Tabs, Tooltip, Toast (`notify`), Spinner, Skeleton; Button pending and danger variants
- [x] `/design-system` showcase, compiled out of production (bundle check)
- [x] 14 component tests: validation, focus, dialogs, pending and error states, notifications, axe
- [x] Playwright: 6 projects (Chromium, Firefox and WebKit; desktop, tablet and mobile) plus 320 px reflow. **175 passed, 0 failed, 11 skipped (each with a reason)**, stable across repeated runs.
- [x] GitHub Actions workflow: audit, format, lint, types, Vitest, build and bundle check; per-engine E2E jobs; failure artifacts
- [x] Docs: SECURITY (with planned production CSP), ACCESSIBILITY_GUIDELINES, TESTING_STRATEGY, CHANGELOG, THIRD_PARTY_NOTICES
- [ ] CI first run: blocked, because there is no GitHub remote (R14)
- [x] IconButton: built when the editor needed icon-only actions (Phase 3)

**Documentation timing for later documents:**

| Document | Written in |
|---|---|
| DATABASE_SCHEMA.md | Phase 3: **approved 2026-11-22** |
| DOCUMENT_GENERATION.md | Phase 5 |
| ATS_COMPATIBILITY.md | Phase 6 |
| API_DOCUMENTATION.md | Phase 7, AI provider and task interfaces |

Each is written alongside the code it documents.

**Phase 2 scope overall:**

- Final workspace layout, and strict `tsconfig` presets
- ESLint (with import-boundary rules) and Prettier
- Vitest, React Testing Library and Playwright with axe
- GitHub Actions CI
- Design tokens covering colour, type scale, spacing, radius, shadow and motion, with contrast tests
- About 15 accessible UI primitives on React Aria:
  - Button, IconButton, TextField, TextArea, Select, Combobox, Checkbox, Switch, Dialog, ConfirmDialog, Toast, Tooltip, Tabs, Menu, EmptyState and Skeleton
- App shell: routing, layout, skip link and focus management
- New docs: README, DESIGN_SYSTEM, ACCESSIBILITY_GUIDELINES, SECURITY, TESTING_STRATEGY, CHANGELOG and THIRD_PARTY_NOTICES

### Phase 3 — Resume engine

**Milestone 1, data layer (done 2026-11-22):**

- [x] Zod schemas as the single source of truth
- [x] Migration pipeline, with newer-version detection
- [x] Content checks
- [x] `isSafeHref`, enforced in the renderers
- [x] Dexie database and repositories: resumes, profile, assets, settings, meta, quarantine
- [x] Optimistic concurrency
- [x] Cross-tab change bus

**Milestone 2, resume library (done 2026-11-22):**

- [x] Storage opened on demand: the landing and privacy pages never load it (verified)
- [x] Library page:
  - [x] list and sort (remembered);
  - [x] create, with a name and an optional target role;
  - [x] rename, duplicate, and delete with confirmation;
  - [x] empty, loading, error, unavailable and newer-version states;
  - [x] damaged-record notice with download and delete.
- [x] Persistent-storage request after the first create
- [x] 12 component tests and 10 browser tests (× 6 projects). Real-browser runs found and fixed:
  - [x] a 320 px overflow;
  - [x] missing initial focus in the name dialog;
  - [x] a load-order bug that hid damaged records.
- [x] Bundle budget: storage and library code-split. Initial JS 120.8 KB gzip.

**Milestone 3, the editor (done 2026-11-22):**

- [x] Editor route `/resumes/:id` (lazy-loaded); Create in the library opens the editor; titles link to it
- [x] Forms for all 13 types: personal details (with links and optional regional fields) plus the 12 section kinds; every input enforces the schema limits and strips control characters
- [x] Autosave 800 ms after the last change, and immediately when the page is hidden, closed or left; status Saved / Unsaved changes / Saving… / Not saved with Try again
- [x] Conflict handling: autosave pauses when another tab saved first; Keep my version / Load the other version. Deleted in another tab: Save as a new resume. Clean tabs load other tabs' changes automatically
- [x] Undo and redo (buttons, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y), 100 steps, typing coalesced within 500 ms (TD-015)
- [x] Reordering of sections, entries and bullet points with Move up / Move down buttons (mouse, touch and keyboard); focus stays on the control and the new position is announced
- [x] Reordering is buttons-only (owner approved 2026-11-22, TD-016 amended); drag-and-drop is not built
- [x] Show/hide, add, remove (undoable) and rename sections; collapse panels
- [x] Content checks inline (after a field is left) and in a Checks list with "Go to field"
- [x] Editor state in React `useReducer`, no Zustand (owner approved 2026-11-22, TD-015 amended)
- [ ] Photo upload: deferred to Phase 4, when a template first renders a photo
- [x] 15 unit tests, 18 component tests and 12 browser tests (× 6 projects). Real-browser runs found and fixed:
  - [x] focus lost after navigating to the editor (the loading heading was replaced; seen in WebKit);
  - [x] Firefox axe crash on editor pages: not fixed, root cause not isolated; tracked as R11, manual NVDA + Firefox check required

**Milestone 4 (done 2026-11-22):**

- [x] Backup download: everything, including photos and records that can't be opened (part 4a)
- [x] Restore from a backup: validated in a Web Worker first (nothing written until you confirm); **Add as copies** (new ids, "(imported)" titles, photos de-duplicated) or **Replace everything** (confirmation, offer to back up first, one transaction that rolls back on failure)
- [x] Delete everything: confirmation with a backup offer; the database is removed (verified in real browsers); other tabs stop using storage
- [x] Temporary mode when IndexedDB is blocked: same storage code in memory (TD-021); a warning on every page; backup still works
- [x] Backup reminder on the library (rule in DATABASE_SCHEMA.md §15)
- [x] Storage report on the Privacy page (usage, quota, protection from clean-up, warning at 80%)
- [x] Editor: "Download this resume" when a save fails (e.g. storage full)
- [x] Master profile (part 4b): **My profile** page, edited with the resume editor; created on first save. New resumes can copy it ("Copy my details from My profile", on by default when a profile exists). It is a copy with fresh ids (TD-014): editing the profile never changes existing resumes.

**Phase 3 scope overall:**

- Zod schemas, migrations and fixtures (RESUME_DATA_MODEL.md)
- Dexie database, repositories, autosave, multi-tab detection and persistent storage request
- Resume library: create, duplicate, rename and delete
- Editor forms for all 13 section types, with validation messages
- Section and entry reordering by mouse and keyboard
- Undo and redo
- Backup export and import (add as copies, or replace)
- Delete all data
- Master profile (P1)

### Phase 4 — Template engine

**Milestone 1, live preview and downloads (done 2026-11-22):**

- [x] Live preview of the actual PDF beside the editor (wide screens) or in a full-screen dialog; regenerated 600 ms after changes in a Web Worker; pages drawn with pdf.js; zoom; page count (TD-022)
- [x] Outline (text) view: the same content as headings, paragraphs and lists, for screen readers
- [x] Download PDF and Download Word from the preview; blocked while the checks report problems
- [x] Design panel: template, page size, margins, text size, accent colour, date format (undoable, autosaved)
- [x] 2 editor component tests and 5 browser tests (× 6 projects)

**Milestone 2, templates and gallery (done 2026-11-22):**

- [x] 14 templates as themes of two builders (TD-023): 3 ATS-safe (ATS Standard, ATS Classic, ATS Compact) and 11 designed (Professional Two-Column, Modern, Executive, Minimal, Elegant, Corporate, Academic, Right Sidebar, Creative, Technical, Compact Two-Column)
- [x] Every template passes the document matrix: 14 × 3 fixtures × real PDF and DOCX (715 checks)
- [x] Template gallery with real thumbnails of the user's own resume, grouped ATS-safe / Designed; choosing applies immediately and can be undone
- [x] Text-colour contrast and body-font (₹ coverage) guards for every template
- [x] Per-template settings (Design panel, milestone 1)

**Phase 4 status:** complete. Golden-image visual regression moves to Phase 5 as planned.

**Phase 4 scope overall:**

- Full Layout IR, themes and section partials
- Ten professional templates
- Two or three ATS-safe layouts
- Live PDF preview: page navigation, zoom and Outline view
- Template gallery that previews with the user's own data
- Template switching
- Per-template settings: font, scale, accent and margins

### Phase 5 — Document generation (production)

**Done 2026-11-25:**

- [x] Renderers in a Web Worker (Phase 4) and now **cancellable**: one request at a time; newer preview requests cancel older queued ones
- [x] Matrix extended with the settings dimension: every template × smallest/largest text × A4/US Letter × narrow/wide margins (112 checks)
- [x] Golden-image visual regression for the PDF (page 1 of every template; `pnpm test:golden` to update)
- [x] Export (Phase 4: Download PDF/Word in the preview), file naming, measured performance
- [x] DOCUMENT_GENERATION.md
- [ ] DOCX visual regression via LibreOffice: CI only, not set up (needs a CI runner, R14)
- [x] Word verification: 42 of 42 files on 2026-12-29 (R10); run again before release

**Planned scope:**

- Both renderers made production-ready, in workers, cancellable
- Full document test matrix: every template × every fixture × every font scale × both formats
- Golden-image visual regression for the PDF, and for the DOCX through LibreOffice in CI
- Microsoft Word verification script for local release checks
- Export screen, file naming and performance benchmarks
- DOCUMENT_GENERATION.md

### Phase 6 — ATS engine

**Milestone 1, ATS check (done 2026-11-26):**

- [x] `packages/ats-engine`: formatting checks with why and how to fix (layout, contact details, core sections, headings, dates, emoji); no overall score
- [x] Read-back test on the real PDF in the browser: text recovered, reading order, headings, contact details
- [x] Verified on real files for every template × fixture (42), plus a damaged-text test that proves problems are reported
- [x] "ATS check" panel in the editor; ATS_COMPATIBILITY.md

**Milestone 2, Job match (done 2026-11-26):**

- [x] Deterministic job description analyzer: curated skills list with alternative names, symbol-aware whole-term matching, importance from headings and inline cues, benefits sections ignored, experience requirements quoted as written
- [x] "Job match" panel in the editor: found and missing skills with where the resume shows them, and "only if you have it" advice; the ad is never stored; no match percentage

**Milestone 3, platform notes (done 2026-11-26):**

- [x] Notes for 9 application systems, only from the vendors' own documentation, with links and the date checked; 5 systems marked not verified with no facts
- [x] File check: the real PDF and DOCX compared with each system's documented formats and size limit
- [x] Tests tie every source to the research log (docs/ATS_PLATFORM_SOURCES.md)

**Milestone 4, import an existing resume (done 2026-11-26):**

- [x] Read PDF (pdf.js) and DOCX (browser decompression, styles resolved) on the device; format detected from the file's bytes; size and page limits; clear refusals for .doc, scanned and damaged files
- [x] Deterministic importer: name, contact details, sections, entries, dates, bullets, skills, languages; text that cannot be placed is kept for review, never dropped
- [x] Review dialog before anything is saved; imported text marked `imported`
- [x] Round-trip on real files for every template (PDF and DOCX), plus unit tests for other common layouts

**Phase 6 is complete. Next:** Phase 7, AI integration (local-first).

**Planned scope:**

- Formatting rules on the IR, each with why and how-to-fix
- Extraction round-trip on real exported files, measuring extraction quality
- 20 platform profiles with cited sources and "last verified" dates
- ATS platform selection and analysis screens, with disclaimers
- PDF/DOCX import pipeline and review screen (it shares the extraction code)
- Job description analyzer, deterministic: section detection, skill taxonomy, synonyms and gap report
- ATS_COMPATIBILITY.md

### Phase 7 — AI integration (local-first)

- `AIProvider` abstraction, plus the Ollama and OpenAI-compatible adapters
- AI settings:
  - provider and model selection;
  - connection test;
  - model availability;
  - generation parameters;
  - hardware-based model recommendations;
  - install guides.
- Diagnostics for localhost connectivity: CORS, the browser's local network access permission, and Safari (risk R6)
- Model evaluation on CPU-only 8 GB hardware, covering quality, speed and **licence review** → AI_MODELS.md
- Tasks: summary, bullet improvement, grammar, skills extraction, JD analysis enrichment, match explanation, keyword recommendations, cover letter
- Guardrails: structured outputs, repair retry, fabrication detection, the suggestion diff UI and the consent gate for external providers
- TD-011 embeddings evaluation, only if approved and only if it measurably helps
- API_DOCUMENTATION.md, covering the internal provider and task interfaces

### Phase 8 — QA hardening

**Order changed (owner, 2026-12-02):** Phase 7 is on hold while the owner takes key decisions on AI integration; Phase 8 goes first. The review of AI data flows moves to when Phase 7 resumes.

**Milestones:**

1. **Known defects and housekeeping:** database version 2 compatibility (the browser data touched by the parked Phase 7 preview must open on the main line), the ATS Classic contact-line wrap, stale roadmap notes.
2. **Security review (N7, N8):** uploads (resume import, backup restore, photos), link safety, stored secrets, dependency audit, no `eval`; a browser test proving that a full journey sends no resume data off the device.
3. **Performance (N1–N4):** measure first load, typing latency, preview refresh, export and import times against the targets on this 8 GB laptop; fix what misses.
4. **Coverage (N5, N6, N10):** journeys at 360 px to 2560 px, durability on close and reload, and the manual accessibility checklist prepared for the owner.

**Progress:** done 2026-12-02: milestone 1 (database version 2 compatibility, contact-line fix in 6 templates); milestone 2 (security review, docs/SECURITY.md section 5: backup photo signatures, zip-bomb limit, privacy test). Carried to milestone 3: run the Word reader and importer off the main thread. Milestone 3 (2026-12-02): import moved to a Web Worker; preview wait 0.3 s; dev-server watch fix; performance measured (TESTING_STRATEGY.md section 9). Open: typing latency and first load on slow machines on battery (owner decision on an editor restructure). Milestone 4 (2026-12-02): wide screens (1920, 2560 px), close-tab durability, persistent storage tested; **data loss on close in iPhone/iPad WebKit found and fixed** (emergency copy); manual checklist in MANUAL_RELEASE_CHECKLIST.md. **Phase 8 complete.**

**Original scope:**
- Complete the E2E journeys on desktop, tablet and mobile
- Manual accessibility audit: keyboard, NVDA with Chrome, VoiceOver with Safari
- Security review: uploads, CSP, secrets and the AI data flows
- Performance verification against the NFR targets
- Fix everything found, and add regression tests

### Phase 9 — Production readiness

**Milestones (order revised and approved by the owner, 2026-12-07, after an external audit):** reliability, accurate import, meaningful ATS analysis and the user experience come before new features. Each milestone is measured on real files and reported with numbers.

0. **Test site on GitHub Pages (done 2026-12-03):** a workflow at the root of `t95532/Projects` runs every check and the browser tests on GitHub, then publishes the app to https://t95532.github.io/Projects/ for testing. Production moves to Cloudflare Pages once the test site passes.
1. **Security policy and headers (mandatory):** fix the three findings of the 2026-12-03 probe (ATS read-back and import fail under the policy; an `eval` in the errors chunk; an inline style in the Notice chunk), then serve the Content-Security-Policy and other headers from SECURITY.md §3 with the production build, checked by a test that fails on any policy violation during the browser run. While Phase 7 is on hold the app makes no outside requests, so `connect-src` is just `'self'`. GitHub Pages cannot send headers: the test site can only carry the policy in the page itself; the full set of headers needs Cloudflare (milestone 5).
2. **Import accuracy:** a test set of resumes made in other tools (Word, Google Docs, two-column PDFs such as Canva, LaTeX; invented people only), accuracy measured per field (name, contact details, jobs, dates, education, skills) and recorded; then fix two-column PDFs, institution names in education, and certificate lists. Probe 2026-12-04: Word and Google Docs layouts good except the institution; a two-column PDF placed both jobs as unstructured text.
3. **Job match:** fix the importance bug (inline "Required:" read as preferred); extend the skills list beyond technology (healthcare, sales, finance, education, operations); measure recognition on sample ads per field; tell the user plainly when an ad is mostly outside what the list covers. Probe 2026-12-04: nurse ad 2 of about 14 requirements recognised, sales ad 3 of about 12.
4. **Reliability:** a time limit and a clear error for preview drawing (one stalled draw blocks every later preview); timing tests that fail under load; the Word check (R10, needs the owner to open Word once); a real-phone check; the browser support range (N9 approved minimum versions, see PRODUCT_REQUIREMENTS.md).
5. **Offline, deployment and release:** works offline after the first visit (N11, service worker caching the app's own files only); Cloudflare Pages setup (headers file, single-page routing, caching, release build check); user guide, release checklist and the owner's manual checks (MANUAL_RELEASE_CHECKLIST.md), including the Word check (R10), the security policy check on the live site and the Firefox pass (R16).

**Brand Identity and Domain Finalization (mandatory M5 pre-deployment gate; owner approved 2026-12-13; PENDING):** shortlist distinctive names; check existing products, search results, domain registration and renewal costs, Indian and relevant international trademark registers, social handles and extension stores; document conflicts and obtain owner approval of the final brand and production domain. Preliminary searches are not legal clearance. If a rename is approved, update branding, metadata, documentation and tests consistently, preserve existing resume data and backup compatibility, and verify migration between website origins. No domain purchase or public production deployment until separately approved by the owner. Offline development, Studio work and test deployments may continue.

**Progress:** milestone 1 done 2026-12-07: the policy and headers are served with the production build and every browser test fails on a violation; Zod runs without generated code; React Aria's one style allowed by hash; Trusted Types on, with a policy that approves only the app's own worker files; header test; the policy inside the page on the GitHub Pages test site. The 2026-12-03 "Check now"/import failure was not reproduced and its cause is not established (SECURITY.md §3). Milestone 2 done 2026-12-10: import accuracy test (24 resumes in other tools' layouts, real files, 18 measures, held-out sets measured once before tuning: jobs 7/16, then 10/12 on new layouts); text loss and the listed weaknesses fixed (ATS_COMPATIBILITY.md §6). Files exported from the tools themselves are still the next honest check. Milestone 3 done 2026-12-12: job match accuracy test (16 ads in eight fields, hand-written answer keys; held-out first run after the changes: requirements recognised 61/77, up from 19/77, importance right 60/77, 1 false find, experience 7/7); "Required:" and "Preferred:" on one line fixed, with five other importance and experience misreadings; skills list extended beyond technology (about 290 skills); the panel lists requirement lines it could not check and says plainly when most of an ad is outside the list (ATS_COMPATIBILITY.md §4). Milestone 4 done 2026-12-12, except the Word check: time limits with a plain error and "Try again" for drawing the preview (15 s) and for creating a PDF or Word file (20 s, the stuck worker is replaced and the requests behind it still answered); timing tests no longer fail on a busy machine (speed measured by processor time in one place); browser floor approved as Chrome/Edge 111, Android Chrome 111, Safari/iOS Safari 16.4, Firefox 128 (N9), the build set to it, and a browser test that removes every newer built-in found that pdf.js 6 needs `Promise.withResolvers` (missing before iOS 17.4), now added by the app; steps for checking the oldest phones in MANUAL_RELEASE_CHECKLIST.md §4 (owner). The Word check (R10) is still blocked: on 2026-12-12 `pnpm verify:word` started Word but opened no file in 6 minutes (a hidden first-run dialog); the owner opens Word once by hand, closes any dialog, then the check is rerun.

Milestone 5, offline use done 2026-12-15 (N11): a service worker of the app's own (no library) stores the built files of each version (about 7 MB, source maps excluded) and answers only the app's own GET requests, with the app page for app addresses; nothing a person types is stored. Built by apps/web/offlinePlugin.ts into sw.js with a content-derived version; a new deployment is installed on the next visit and used on the one after, and older stores are deleted (checked by building two versions and switching the server). e2e/offline.spec.ts: after one visit, with the network off, an app address opens, a resume is created, previewed, downloaded as PDF and Word, reloaded, and Careers opens; passes on all 7 projects. Service workers are blocked in every other browser test (they bypass Playwright's network interception). Cloudflare Pages preparation done 2026-12-16 (DEPLOYMENT.md): the build writes `_headers` from securityHeaders.ts (plus HSTS and caching rules), keeps single-page routing (no 404.html), and `pnpm check:release` (in CI) verifies headers, routing, Cloudflare file limits and the offline list. The owner created the Cloudflare account (2026-12-16). A first upload as a Worker showed the headers arriving and exposed one bug, now fixed: offline use broken by Cloudflare's /index.html redirect. The owner then chose Cloudflare Pages (no account name in the address); the workflow publishes there once two secrets and the project-name variable exist. Production launch still waits for owner approval. Next: release preparation (user guide, release checklist, owner's manual checks).

**ApplyMate Studio, 2026-12-11:** the first Studio steps (UI-02 palette and tokens, UI-03 shell and home page) were committed to `main` by the UI workstream (`9a6f5b9`), ahead of the hold below; review fixes followed the same day (studio-ui/DEVELOPMENT_LOG.md). Owner approved resuming Studio on 2026-12-12 (UI-04 onward); coordinate shared files with functional development.

**Not in Phase 9 (owner, 2026-12-07; extended 2026-12-10):** AI features (Phase 7, on hold); job application tracking (not in the v1 requirements); ApplyMate Smart Tailor (job-description-based tailoring), which comes after 1.0; the multi-agent workflow (Claude, Codex, Copilot), on hold to avoid extra cost and complexity.

**Owner decisions needed before publishing:**

- Brand Identity and Domain Finalization (mandatory M5 pre-deployment gate; final name and domain pending; Cloudflare Pages hosting remains approved).
- Error reporting: none (recommended for v1, nothing leaves the device) or optional, consent-based reporting.
- Privacy policy and terms of service: drafts can be prepared, but they need the owner's review (and ideally legal advice) before publishing.
- Monetization model, if any.
- GitHub: the push into `t95532/Projects` after all phases (agreed 2026-11-26), and whether that repository stays public.

**Original scope:**
- Cloudflare Pages deployment, security headers, PWA and offline support
- Optional, consent-based error reporting with user values scrubbed
- Release documentation, a backup and recovery guide for users, and the CHANGELOG
- Pre-launch items for the owner: domain, privacy policy, terms of service, monetization model
- **Firefox pass (R16):** Firefox testing was deferred during development; before release the full Firefox run (`pnpm test:e2e:firefox`) must pass, the freezes and R11 must be resolved or verified manually, and the deferral removed

## Backlog

| Added | Item | Blocks | Who |
|---|---|---|---|
| 2026-12-29 | Site owner's details for the [privacy policy](legal/PRIVACY_POLICY.md) and [terms](legal/TERMS_OF_USE.md): name, public contact email and its provider, country and city for law and courts, minimum age, how long emails are kept; legal basis, authority and postal address with a lawyer. Then a legal review, both pages in the app and footer links | Public launch | Owner, then Claude |
| 2026-12-29 | Hindi and other Indian scripts in the PDF (fonts such as Noto Sans Devanagari). Bigger download; needs layout and text-reading tests. Today the app only warns | Nothing | Owner decides |

## Owner approvals — 2026-12-12

**APPROVED (owner):** Start M5 only after M4 automated UAT passes; resume ApplyMate Studio UI/UX development (UI-04 onward); keep Phase 7 AI integration on hold; adopt N9 minimum browser versions Chrome/Edge 111, Android Chrome 111, Safari/iOS Safari 16.4, Firefox 128; use Cloudflare Pages for production; defer comprehensive manual UAT to release preparation, without waiving Word, physical-device, accessibility, security or Firefox release gates.

Studio is a parallel workstream; coordinate changes to shared files and run integrated regression tests. M5 approval is conditional, not evidence of M4 acceptance. Public launch remains subject to release gates and owner approval.

## Job Discovery & Application Intelligence

**JD-01 automated development UAT accepted. JD-02 authorized under the ₹0 gates.** The [career directory](job-discovery/CAREER_LINKS.md) is link-only. See [review and remaining blockers](job-discovery/JD02_REVIEW.md). Preserve GitHub Pages testing. Cloudflare migration is on hold until further approval. Manual UAT and public release remain pending.

**Objective:** Enable users to discover active job opportunities directly within ProgressMiles, extending the resume maker toward a career and job application platform, with potential retention and monetization benefits.

**Proposed functionality:**
- Simple search with three optional fields: Role, Location and Experience. When fields are empty, use remaining inputs and relevance to the user's existing resume profile; explain availability when no permitted data exists.
- Comprehensive discovery across multiple recruitment platforms and official company career websites, with direct links to individual job postings.
- Dynamic filters derived from retrieved results.
- Resume-to-job compatibility scoring and personalized job recommendations.
- Duplicate and expired posting filtering.
- Saved jobs and application tracking.

**Initial approach:** Prioritize free APIs, permitted public data sources and rule-based matching; minimize infrastructure costs without requiring paid AI integration. Coverage, freshness and matching quality are goals, not guarantees.

**Feasibility review:** See [source assessment](job-discovery/DATA_SOURCE_FEASIBILITY.md). Provider access, network permissions, backend, persistence and costs require separate approval.

**Scope protection:** JD-01 and JD-02A do not alter Phase 9 M5, Studio UI/UX, the v1 release gates, Phase 7's hold, or the existing post-v1 Smart Tailor plan. Job tracking remains outside v1. Existing approved development continues unchanged.

## Decision log for scope changes

| Date | Change | Approved |
|---|---|---|
| 2026-12-14 | Accept automated JD-01 UAT and authorize gated JD-02 feasibility and implementation. Keep GitHub Pages testing, hold Cloudflare migration and stop before JD-03. | Yes (owner) |
| 2026-12-13 | Authorize JD-01 discovery and UI work only. Review before any integration. | Yes (owner) |
| 2026-12-13 | Record Job Discovery & Application Intelligence in future backlog, on hold; no implementation approved | Yes (owner, backlog only) |
| 2026-12-13 | Add Brand Identity and Domain Finalization as a mandatory M5 pre-deployment gate | Yes (owner) |
| 2026-12-12 | M5 conditional on M4 automated UAT; Studio resumed; AI on hold; N9 browser floor and Cloudflare Pages approved; comprehensive manual UAT at release preparation | Yes (owner) |
| 2026-12-10 | Multi-agent workflow (Claude, Codex, Copilot through GitHub) assessed and put on hold: too complex for now and extra billing; the present way of working continues (Claude commits after all checks pass, pushes on the owner's "push") | Yes (owner) |
| 2026-12-10 | UI/UX direction "ApplyMate Studio" (accent #9D426B) approved but on hold until functional UAT and stabilisation are done; "ApplyMate Smart Tailor" (tailoring a resume to a job description) is a post-1.0 release | Yes (owner) |
| 2026-12-07 | Phase 9 order revised after an external audit: security policy, import accuracy, job match, reliability, then offline, deployment and release. AI and job tracking stay out of Phase 9 | Yes (owner) |
| 2026-12-03 | Test hosting on GitHub Pages first (from `main`, after checks and browser tests pass on GitHub); Cloudflare Pages for production once the test site passes | Yes (owner) |
| 2026-12-02 | N2 preview refresh target revised from 0.5 s to 1.5 s after typing stops (low-end laptop); preview wait cut from 0.6 s to 0.3 s; performance recorded on battery as the worst case | Yes (owner) |
| 2026-12-02 | Phase 7 (AI) put on hold pending key AI decisions; Phase 8 brought forward; Phase 7 milestone 1 work parked on branch `phase-7-ai-on-hold` | Yes (owner request) |
| 2026-11-26 | Firefox testing deferred until the product is complete (R16): removed from the regular run and commit gate, tests kept, required before release; Microsoft Edge added to the regular run | Yes (owner request) |
| 2026-11-21 | Authentication screen deferred, because v1 is local-first | Yes |
| 2026-11-21 | AI strategy changed to local and open-weight first; paid APIs optional | Yes |
| 2026-11-21 | Phase 1.5 redefined as environment and docs; export spike moved to 1.6 | Yes ("spike, then app") |
| 2026-11-21 | Node 24 LTS instead of 22 | Yes |
| 2026-11-21 | Word check (R10) does not block Phase 2; DOCX must be fully tested in real Word before release | Yes |
| 2026-11-21 | Embeddings: keyword-first; Transformers.js evaluated only if needed (TD-011) | Yes |
| 2026-11-22 | Production CSP is mandatory in Phase 9; real-Word DOCX verification is a mandatory release requirement | Yes |
| 2026-11-22 | oxlint instead of ESLint/typescript-eslint, which is incompatible with TypeScript 7 (TD-019) | Yes (confirmed) |
| 2026-11-22 | Phase 3 approved; DATABASE_SCHEMA.md is the first deliverable | Yes |
| 2026-11-22 | DATABASE_SCHEMA.md approved: hard delete with confirmation, temporary mode when storage is unavailable, 30-day backup reminder, no app-level encryption in v1 | Yes |
