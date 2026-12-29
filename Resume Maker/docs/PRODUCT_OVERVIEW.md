# ProgressMiles — Product Overview and Progress Log

Last updated: 2026-11-26. This file is updated after every milestone and every change the owner asks for. Newest changes are at the top of the [change log](#change-log).

## What ProgressMiles is

ProgressMiles is a resume maker that runs in the browser and keeps your data on your own device. It helps you write a resume, choose a template, check how hiring systems are likely to read it, and download real PDF and Word files.

It is for job seekers, from freshers to senior professionals, who want a resume that both people and applicant tracking systems (ATS) can read.

Four principles guide every decision:

- **Private by default:** resumes are stored in the browser on this device. Nothing is uploaded, and there is no account.
- **Honest:** no invented ATS score, no invented skills or experience, and no advice that encourages exaggeration.
- **Accessible:** usable by keyboard and screen reader, readable at 320 px wide, and meeting WCAG 2.2 AA.
- **Proven on real files:** every claim about the PDF and Word output is tested on the files the app actually produces.

## How ProgressMiles is different

ProgressMiles's difference is honesty you can check: every claim it makes about your resume is tested on the real file or cited from a vendor's own page. The table sets out its choices against approaches that are common in the market; it does not name or measure any specific competitor.

| Area | Common approach | ProgressMiles |
| --- | --- | --- |
| ATS feedback | One "ATS score" out of 100 | No score. Specific checks, each with why it matters and how to fix it, plus a read-back of the real PDF |
| Job ad matching | A match percentage, sometimes with suggested keywords to add | Found and missing skills, where the resume shows each one, and advice to add a skill only if you have it |
| ATS platform advice | General tips, often from blogs | Notes for 9 systems taken only from the vendor's own documentation, with links and dates; 5 others marked not verified |
| Where data lives | Cloud account, resume stored on a server | On your device, in the browser; no account, no upload. A browser test proves a full journey sends nothing off the device |
| AI writing (planned) | Cloud AI that may invent achievements | Local AI on your own computer (Ollama, LM Studio); suggestions only, nothing invented |
| Export quality | Checked by eye | Every template tested on real PDF and Word files: text, page size, margins, fonts, reading order, visual regression |
| Accessibility | Often not tested | WCAG 2.2 AA; keyboard, screen reader and 320 px reflow tested in Chromium, Edge and WebKit browser setups (Firefox before release) |
| Templates | Visual first | 3 ATS-safe and 11 designed templates; two-column layouts are flagged as an ATS risk |

## Capabilities today

The app covers the whole path from an empty page to a checked, downloadable resume. Everything below runs in the browser on this device.

| Area | What you can do |
| --- | --- |
| Resume library | Create, rename, duplicate, delete and sort resumes; damaged records are set aside, never lost silently |
| My profile | Keep a master profile once and start new resumes from it (copied, so each resume can differ) |
| Editor | Personal details and sections: experience, education, projects, skills, certifications, achievements, publications, volunteering, languages and custom sections; add, hide, remove and reorder sections by button |
| Editing help | Undo and redo, autosave, inline checks that link to the field, and protection when the same resume is open in two tabs |
| Templates | 14 templates (3 ATS-safe, 11 designed), previewed with real thumbnails; sample content when the resume is still empty |
| Design | Page size (A4 or US Letter), text size, margins |
| Live preview | The real PDF, updated as you type, plus a text outline view |
| Downloads | PDF and Word (DOCX), blocked while checks report errors |
| ATS check | Formatting checks with why and how to fix, and a read-back test of the real PDF; no overall score |
| Job match | Paste a job ad to see which skills your resume shows and which are missing, in tech and other fields (healthcare, sales, finance, teaching, operations, customer service, marketing, HR); requirements it cannot check are listed for you to compare yourself; the ad is not saved |
| Platform notes | Pick an application system to see its vendor-documented formats and size limits, and check your files against them |
| Import | Bring in an existing PDF or Word resume: review what was found, then edit it; nothing is dropped |, restore (add as copies or replace all), delete everything; a temporary mode when the browser cannot store data |

## Phases

Phases 1 to 6 and 8 are done. Phase 7 (local AI writing help) is on hold while key decisions on AI integration are taken; its first part is kept on a separate branch.

| Phase | Name | What it delivers | Status |
| --- | --- | --- | --- |
| 1 | Discovery | Requirements, architecture, approved decisions | Done |
| 1.5 | Environment | Toolchain, repository, project documents | Done |
| 1.6 | Export spike | Proved one layout can make both PDF and Word | Done |
| 2 | Foundation | App shell, UI components, browser tests | Done |
| 3 | Resume engine | Data model, storage, library, editor, profile | Done |
| 4 | Templates | Live preview, 14 templates, gallery | Done |
| 5 | Documents | Background rendering, settings matrix, visual tests | Done (Word check R10 open) |
| 6 | ATS engine | Checks, Job match, platform notes, import | Done |
| 7 | Local AI | Writing help on your own computer, nothing invented | On hold (AI decisions pending) |
| 8 | QA hardening | Known defects, security review, performance, coverage | Done |
| **9** | **Release** | **Test site on GitHub Pages, security policy, offline, deployment, release checks** | **In progress** |

Phase 6 milestones: 1 ATS check, 2 Job match, 3 platform notes, 4 import of an existing resume (all done). Details per phase: [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).

## Structure

ProgressMiles is one web app and five packages in a single repository (a pnpm monorepo), written in TypeScript. One resume model feeds the PDF, the Word file and the ATS checks.

```mermaid
flowchart LR
  web["apps/web<br/>React 19 + React Aria<br/>library, editor, preview, ATS check, Job match"]
  schema["resume-schema<br/>data model, validation, migrations"]
  db[("IndexedDB<br/>on this device")]
  layout["layout-engine<br/>page description, 14 templates"]
  pdf["render-pdf<br/>PDF in a worker"]
  docx["render-docx<br/>Word file"]
  ats["ats-engine<br/>checks, job match, platform notes"]
  web -- your edits --> schema
  schema -- saved --> db
  schema --> layout
  layout --> pdf
  layout --> docx
  layout -- checked --> ats
  pdf -- PDF text read back --> ats
```

(The diagram renders on GitHub and in VS Code with a Mermaid preview extension.) In words: the editor changes the resume model; the layout engine turns it into one page description that both renderers draw; the ATS engine checks the model, the layout and the text read back from the real PDF.

| Folder | What it holds |
| --- | --- |
| `apps/web` | The web app: pages, editor, preview, ATS panels, local storage |
| `packages/resume-schema` | Resume data model, validation, migrations, invented test resumes |
| `packages/layout-engine` | Page description and the 14 template themes |
| `packages/render-pdf` | PDF output (pdfmake) |
| `packages/render-docx` | Word output (docx) |
| `packages/ats-engine` | Formatting checks, PDF read-back analysis, job ad analysis, platform notes, resume import |
| `e2e` | Browser tests (Playwright) |
| `tests/documents` | Tests on real PDF and Word files, including visual regression |
| `docs` | Product, architecture, design, security, accessibility and testing documents |

| Part | Technology |
| --- | --- |
| Language and runtime | TypeScript 7, Node 24, pnpm |
| App | React 19, React Aria, Tailwind CSS, Vite 8 |
| Documents | pdfmake (PDF), docx (Word), pdf.js (preview and read-back) |
| Storage | IndexedDB through Dexie |
| Tests | Vitest, Testing Library, axe-core, Playwright |
| Code quality | oxlint, Prettier |

## Design plan

One resume model feeds every output: the PDF, the Word file, the preview and the ATS checks all read the same document, so they cannot disagree. Full reasoning: [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) and [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md).

| Area | Decision |
| --- | --- |
| Data model | A strict, versioned resume schema (Zod) with migrations; ids on every item; text cleaned of control characters |
| Storage | IndexedDB in the browser (Dexie), with a revision number on every save so two tabs never overwrite each other silently |
| Cross-tab sync | Tabs tell each other about saves and deletions; unsaved work is never replaced, a conflict is shown instead |
| No storage available | A temporary in-memory mode, clearly labelled, so the app still works |
| Layout | One layout engine turns the resume into a page description; each template is a theme of a one-column or two-column builder |
| PDF | pdfmake, run in a background worker so typing stays smooth; fonts embedded, loaded from the app itself |
| Word | A separate DOCX renderer using real Word headings, numbered bullets and no layout tables in ATS-safe templates |
| Preview | pdf.js draws the real PDF; newer preview requests cancel older ones |
| Fonts | Carlito for body text in every template (it has the ₹ sign); Caladea and others for headings |
| Interface | React 19 with React Aria components; app state in useReducer, no extra state library |
| Accessibility | WCAG 2.2 AA; keyboard-only flows, focus management, 2 px focus ring, 320 px reflow, tested contrast |
| Security | No data leaves the device; unsafe links are never written into files; a strict Content Security Policy is mandatory before release |
| AI (Phase 7) | Local-first through Ollama or LM Studio; cloud providers optional; every suggestion reviewed by the user |

## Quality

Nothing is saved to the project history until every check passes. At the last commit (Phase 9 M2, 10 December 2026), 1,311 unit and document tests and 496 browser tests passed, with none failing, all under the production security policy; the separate Firefox run passed 78 (8 skipped).

Gates before every commit:

1. Formatting, lint and type checks.
2. All unit, component and document tests (Vitest).
3. A production build, and a bundle check: no development code, initial JavaScript under 200 KB compressed (currently 124.5 KB).
4. The full browser test suite (Playwright) with zero failures: desktop Chromium, Edge and WebKit, tablet WebKit, and phone Chromium and WebKit. Firefox is deferred to before release (see Open items).

| Test layer | What it proves | Count |
| --- | --- | --- |
| Document matrix | Real PDF and Word files: text, page size, margins, clipping, overlap, fonts, links, structure | 99 |
| Settings matrix | Every template at 90% and 110% text, A4 and Letter, narrow and wide margins | 112 |
| Visual regression | Page 1 of every template matches its approved image | 14 |
| ATS read-back | Every template × test resume read back from the real PDF | 43 |
| ATS engine | Formatting checks, job ad analysis, platform notes | 20 |
| Browser tests | Whole flows, accessibility scans, keyboard use, reflow, in every browser setup | 496 passed, 20 skipped |

The 20 skipped browser tests are known and recorded in [TESTING_STRATEGY.md](TESTING_STRATEGY.md): WebKit skips links on Tab by default (covered by manual Safari testing), and tooltips are not tested on touch screens by design. Firefox runs separately before release (R16). Test resumes are invented people; no real personal data is used.

## Open items before release

These checks need the owner, because they need real software or devices that automated tests cannot stand in for. Step-by-step guide: [MANUAL_RELEASE_CHECKLIST.md](MANUAL_RELEASE_CHECKLIST.md).

- [ ] **Microsoft Word (R10):** open the downloaded Word files in real Word and compare them with the PDF. The automated check was blocked by a hidden Word dialog.
- [ ] **Screen reader (R11):** a manual pass with NVDA in Firefox, because the automated accessibility scan crashes Firefox on the editor.
- [ ] **GitHub (R14):** decided 2026-11-26: after all phases are complete, ApplyMate goes into the owner's existing repository `t95532/Projects` as a `Resume Maker` folder, keeping its history. Before uploading: confirm the repository's public visibility is intended, and move the automatic test workflow to that repository's root. Nothing is uploaded without the owner's go-ahead.
- [ ] **Firefox (R16):** Firefox testing is deferred until the product is complete, so its browser freezes during accessibility scans don't block development. Before release: run all Firefox tests (`pnpm test:e2e:firefox`), fix the freezes, and do the manual screen-reader check in Firefox. a quick test on a physical phone and tablet; the browser tests only simulate them.

Known work already planned:

- **Phase 9:** a strict Content Security Policy and a review of all security headers, including checking that the PDF preview still works under it.
- **Typing speed on slow laptops:** on battery, the dev laptop takes about 0.1 s per keystroke (target 0.05 s). A fix means restructuring the editor; owner decision pending.
- **AI decisions (Phase 7 on hold):** which AI services to allow, how consent and keys work, and how to test with a real model, before Phase 7 resumes.
- **Platform notes:** vendor pages change, so the notes are re-checked before each release.

## Change log

Each iteration that passed every gate, newest first, including changes the owner asked for along the way. The detailed list is in [CHANGELOG.md](../CHANGELOG.md).

| Date | Iteration | What changed |
| --- | --- | --- |
| 2026-12-12 | Phase 9 M3: job match | Accuracy test on 16 job ads in eight fields (held-out first run: requirements recognised 61/77, up from 19/77; importance right 60/77); "Required:" and "Preferred:" on one line and five other misreadings fixed; skills list extended beyond technology; the panel lists requirements it could not check and warns when most of an ad is outside its list |
| 2026-12-10 | Phase 9 M2: import accuracy | Accuracy test on 24 resumes in other tools' layouts (honest held-out first runs: jobs 7/16 before the fixes, 10/12 on new layouts after the first round); text loss fixed; two-column PDFs, Word headers, footers and text boxes, title/employer order, education, headings, contact details and languages improved |
| 2026-12-07 | Phase 9 M1: security policy | Strict Content-Security-Policy, Trusted Types and security headers; every browser test runs under them and fails on a violation; header test; policy inside the page on the GitHub Pages test site |
| 2026-12-04 | GitHub test failures | Firefox: the request to keep site data is recorded when made (it was asked again on every new resume); the backup/restore test checks the real stored data and backup contents at each step (one unexplained WebKit tablet failure on GitHub, under watch); CSP check added to the release checklist |
| 2026-12-04 | Older-browser fix | The preview failed on an Android phone with "a.toHex is not a function" (a feature only in Chrome 140 and later); the app now uses pdf.js's legacy build, with a test that removes the feature |
| 2026-12-04 | Phone fix | The preview and download button floats on phones and tablets, so it can be reached from anywhere in the editor (reported on Android) |
| 2026-12-03 | Phase 9 start | Project moved into the `t95532/Projects` GitHub repository (folder `Resume Maker`); automatic checks and a GitHub Pages test site at https://t95532.github.io/Projects/ |
| 2026-12-02 | Phase 8 M4 | Phase 8 complete. Fixed: typing lost when an iPhone/iPad tab was closed right after typing. Added wide-screen and durability tests and the manual release checklist |
| 2026-12-02 | Phase 8 M3 | Performance measured on battery: exports and import well within targets; preview waits 0.3 s instead of 0.6 s (target revised to 1.5 s); import moved to a background worker. Typing speed and first load at or over their limits on a slow laptop on battery (decision pending) |
| 2026-12-02 | Phase 8 M2 | Security review: proven that a full journey sends nothing off the device; backup photos must be real images; Word import protected against zip bombs; no vulnerable libraries |
| 2026-12-02 | Phase 8 M1 | Phase 7 put on hold, Phase 8 first. Fixed: contact items split across lines in 6 PDF templates; resumes stay accessible after the Phase 7 preview upgraded browser storage |
| 2026-11-26 | Phase 6 M4 | Import an existing PDF or Word resume, with a review step before saving; Phase 6 complete. This overview added to the repository |
| 2026-11-26 | Phase 6 M3 | "Where are you applying?": notes for 9 systems from vendor docs, 5 marked not verified, and a check of the real PDF and Word files against each system's limits |
| 2026-11-26 | Phase 6 M2 | Job match panel. Owner requests: template previews show sample content on a new resume; ATS check and Job match moved below the resume sections |
| 2026-11-26 | Phase 6 M1 | ATS check: formatting checks with why and how to fix, and a read-back of the real PDF; no overall score |
| 2026-11-26 | Phase 5 | Cancellable rendering, settings matrix and PDF visual regression; fixed a 28 px layout jump on phones during autosave |
| 2026-11-25 | Phase 4 M2 | 14 templates and the template gallery; fixed a race that could lose edits between two tabs |
| 2026-11-22 | Phase 4 M1 | Live PDF preview, PDF and Word downloads, Design panel |
| 2026-11-22 | Phase 3 | Data model, local storage, resume library, editor (autosave, undo and redo, reordering, inline checks), backup and restore, master profile |
| 2026-11-21 to 22 | Phase 2 | Accessible app shell, UI components, lint and format tooling, browser tests in 6 setups, CI workflow and docs |
| 2026-11-21 | Phases 1 to 1.6 | Architecture approved, environment and docs, and an export spike proving one layout can produce both PDF and Word |
