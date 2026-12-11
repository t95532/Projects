# ApplyMate AI · UI-01 audit

11 December 2026 · Audit and design proposal · Implementation awaiting owner approval

## Objective and evidence

Assess how a job seeker creates, tailors, checks, exports and protects a resume. The source and CI baseline is [ApplyMate commit 8ebf6d3](https://github.com/t95532/Projects/commit/8ebf6d3f053bb5eb5a5c409441b99126f9d2b555). The local workspace had a clean `main` at `74b2bd0`, with no tracked ApplyMate files. The audit used the GitHub file tree, source and run logs. The [GitHub Pages test site](https://t95532.github.io/Projects/) returned HTTP 200. The matching [CI run](https://github.com/t95532/Projects/actions/runs/47878193942) published successfully. The screen assessments below are primarily source-based. Perceived layout, device behavior and assistive technology behavior need runtime verification.

In this report, source observations describe existing implementation, friction describes an expert assessment or a hypothesis, and proposed changes await approval. Source paths are relative to [the pinned project root](https://github.com/t95532/Projects/tree/8ebf6d3f053bb5eb5a5c409441b99126f9d2b555/Resume%20Maker).

The current desktop entry was captured at 1440 × 1000 in headless Chrome. The screenshot confirms a visible copy conflict. The headline describes PDF and Word output while the early-preview notice says the editor and downloads are still being built. CI exercises both flows. [Current desktop entry](screenshots/UI01-entry.png)

## Current product and architecture

- **Navigation and UI.** React, Vite, TypeScript, React Router, Tailwind v4 and React Aria. `main.tsx` installs the Trusted Types policy and creates a basename-aware router. `app/routes.tsx` defines entry, library, editor, profile, privacy and fallback. The component showcase is limited to development and E2E builds. Library, editor and profile are lazy routes.
- **State and storage.** `app/StoreProvider.tsx`, `repositories/local`, and `features/editor/useResumeEditor.ts` provide the browser store and editor state. IndexedDB via Dexie holds local records. The editor maintains in-memory undo and redo, saves with revision checks, and handles concurrent edits and emergency drafts. Privacy and library expose recovery controls. The master profile supplies content for new copies and uses a variant of the editor.
- **Documents and analysis.** A shared layout representation feeds the PDF and editable DOCX renderers. The worker generates the actual PDF used in the canvas preview. DOCX is generated independently from the shared layout. The layout registry contains 14 document templates with document golden images. ATS rules and PDF extraction checks report readability evidence. Job matching is a local fixed-vocabulary comparison. AI is on hold in the latest roadmap.
- **Project coordination.** The README still describes Phase 2. The 7 December roadmap and changelog put the product in Phase 9 production readiness, with security policy shipped and import accuracy next. Recent changes fixed older Chrome PDF compatibility, made mobile preview reachable from long forms, and corrected Firefox storage prompts. The changelog records one intermittent WebKit tablet restore failure followed by a pass and an unresolved earlier report about import and ATS checks. Current work on import accuracy overlaps UI-06. The decision log, roadmap and CI are stronger guides to current status than the README banner.

## Screen inventory and evaluation

| Screen or state | Verified source evidence | UX evaluation and proposed direction |
|---|---|---|
| Entry `/` | `routes/LandingPage.tsx:24–55` offers My resumes, privacy, an early-preview notice and product principles. | Privacy is visible on arrival. A first-time user must enter the library before selecting blank, profile or file. Give the entry CTA a clear next step for new and returning users. |
| Library `/resumes` | `features/library/LibraryPage.tsx:129–198, 260–305` has create/import, sort, cards, rename, duplicate, delete and quarantine recovery. Cards become two columns at `sm`. | Sort serves a small library. Similar tailored versions are harder to identify in a larger collection. Add title/role search and clarify the open action and supporting metadata. Confirm truncated names remain distinguishable. |
| Creation dialog | `features/library/LibraryPage.tsx:189–198` and `ResumeTitleDialog.tsx` configure title, target role and conditional profile reuse. | Blank and profile routes are available through a small dialog. Explain when a profile copy becomes independent. Keep template choice easy to reach after creation. |
| Editor `/resumes/:id` | `features/editor/EditorPage.tsx:133–161, 360–473, 516–579` has validation, content panels, design, review, undo/redo and save status. `SectionPanel.tsx` has collapse and ordering commands. | A long scroll mixes content, appearance and final checks. Add section navigation and a clear Content, Design, Review structure with stable save and export actions. Keep existing collapse, move and issue-jump behavior. |
| Preview | `features/preview/PreviewPanel.tsx:26–31, 103–216`, `PdfPages.tsx`, `PreviewDialog.tsx:12–29` provide actual PDF, page count, zoom including Fit width, text outline and a full-screen small-screen dialog. | Real-document fidelity and an alternative outline are strengths. Preserve Fit width and the editing position on return. Page jump is an optional later enhancement. |
| Templates | `features/preview/TemplateGallery.tsx:107–205` has grouped thumbnails and selection; `features/editor/DesignPanel.tsx` exposes style and page settings. | Make selected template, recommended use and sample-versus-current-content state easy to scan. Keep the existing renderer, template IDs and document designs. |
| Master profile `/profile` | `features/profile/ProfilePage.tsx:12–56` reuses the editor and handles loading/error. | Reuse promotes consistency. Explicitly explain how changes affect future and existing resumes. Offer a visible path into profile-based creation. |
| Resume import | `features/import/ImportResume.tsx:48–75` has file picker, pending state and error. `readResumeFile.ts:15–28, 53–85` limits files to 10 MB and PDF extraction to ten pages. | Surface supported formats, relevant limits and local processing before opening the picker. Show processing and recovery for unsupported, scanned or incomplete input using parser-supported states. |
| Import review | `ImportResume.tsx:77–145` shows contact presence, section counts and review notes before saving. | Counts cannot expose a plausible but wrong employer, title or date. Show extracted values for verification where the current result supplies them. Defer confidence claims and parser changes to the import workstream. |
| ATS formatting/read-back | `features/ats/AtsPanel.tsx:31–151` groups rule results and offers a separate document read-back. It sits after the content forms. | Evidence is more useful than a composite score. Make the result, severity and next action easier to scan. Link to a specific editor field when the rule can identify it. |
| Job match | `features/ats/JobMatchPanel.tsx:39–96` defers analysis of a session-only job ad and shows recognised skills, evidence and gaps. | The recognised-skills count can be read as overall fit. Put the vocabulary limitation near the result and make evidence easier to find. Preserve the unsaved paste across editor-mode switches within the current session. |
| PDF and Word download | `PreviewPanel.tsx:125–146` offers two download buttons. Validation blocks export and directs users to Checks in text. | On a phone, recovering from a block requires returning to the editor and finding the issue. Surface an actionable route to the first blocking field and return to the intended export context. |
| Backup and restore | `features/data/DataControls.tsx:140–320` covers backup, file errors, restore as copies or replacement and backup before replacement. | Data protections are in place. Improve task hierarchy, show the restore impact before committing, and make a successful restore easy to verify in the library. |
| Privacy and storage | `routes/PrivacyPage.tsx:34–55`, `DataControls.tsx:81–120, 361–395` explain device storage and expose status and deletion. | Local storage is a product strength and a recovery constraint. Explain device/browser scope at the point of need and separate routine backup from destructive actions visually. |
| Loading, empty, error and recovery | `app/StorageNotice.tsx:6–66`, library empty state, editor missing record and save conflict states, and fallback route. | Keep existing explanations and safe actions. Standardize recovery hierarchy, focus and announcements. Exercise temporary mode and concurrent editing in every affected surface. |
| Development component showcase | `app/routes.tsx:6–23`, `routes/DesignSystemPage.tsx`. | Use the existing showcase for state review and visual baselines. CI already checks its exclusion from the production bundle. |

### Journeys with the highest friction

1. **Create and export a first resume.** Entry → library → create → long editor → preview → export. Put the next action and export readiness in view. Move blocking validation into a direct, tested recovery loop.
2. **Reuse experience for a new role.** Profile or duplicate → rename and set role → edit → find Job match below content → inspect results → return to content. Make role context visible and keep the analysis available through editing without storing the ad.
3. **Import an existing resume.** Library → picker → counts and warnings → save → verify fields. Give users meaningful extracted values before commit and guide them to likely corrections afterward. Import accuracy itself depends on the functional workstream.
4. **Recover or move data.** Library → privacy → backup → restore mode → confirmation → library. Make origin/device scope, copies versus replacement, and restore success clear in context.

## Responsive, accessibility and performance assessment

**Responsive.** `EditorPage.tsx:141, 360–467` switches at 1024 px from a floating preview trigger to a sticky split pane. The wide grid gives the preview 26 rem and then 32 rem at `xl`. The mobile form reserves bottom space for the floating trigger. CI has small-screen preview tests and 1920/2560 px checks. CSS and emulation leave questions about landscape, dynamic keyboard height, zoom, safe areas, focus behind sticky UI and scroll restoration at 320, 360, 390, 768, 1024, 1280 and 1920+ CSS px. Add explicit automated viewport and focus tests at the breakpoint and both sides of it. Physical-device checks remain deferred under current UAT policy.

**Accessibility.** `app/AppShell.tsx`, `components/Page.tsx`, `components/ui` and `styles/index.css` provide landmarks, a skip link, route focus and announcements, labelled controls, React Aria dialogs, focus styling and reduced motion. `PreviewPanel.tsx:115–123` displays preview updates without an explicit live region on the status text. `JobMatchPanel.tsx:59–67` updates results without a dedicated status announcement. Verify these with assistive technology before assigning conformance failures. Under Studio, test keyboard-only create, reorder, preview, error recovery and export. Test modal entry/return, nested dialogs, 400% reflow, focus visibility and occlusion, high contrast and error association. Use axe and token checks alongside behavioral assertions. Real screen-reader announcements, zoom and device keyboard behavior need manual verification when the owner resumes it. WCAG 2.2 AA includes minimum target size, minimum focus visibility under sticky content, and alternatives to dragging. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

**Performance.** CI measured **124.8 KB gzip initial JS** against a **200 KB** gate. Build output shows a **500.17 kB PDF.js chunk (152.72 kB gzip)** and a **1,188.32 kB render-worker asset** as printed by Vite. These are separate from initial JS. Lazy routes, deferred match input, system fonts and workers help isolate cost. `docs/TESTING_STRATEGY.md` §9 reports historical throttled LCP of 2.51 s on battery versus a 2 s target and median 112 ms typing latency versus 50 ms. The mains typing sample used a different metric. The pinned CI run does not provide a fresh throttled timing baseline. Before and after editor changes, run the existing single-worker `pnpm test:perf` with the same machine, browser, power setting, sample resumes and throttling. Record cold LCP, median/p95 interaction latency, preview refresh, import/export and first editor/preview transfer. Profile the long form before proposing changes to update mechanics or autosave.

## Baseline and coverage

| Check | Pinned GitHub run |
|---|---|
| Install and dependency audit, formatting, lint, TypeScript, Vitest, production build, bundle | Passed. 34 Vitest files, 1,304 passed and 28 skipped. Bundle passed at 124.8 KB gzip. |
| Chromium desktop + mobile | 168 passed, 4 skipped |
| WebKit desktop | 83 passed, 3 skipped |
| WebKit tablet | 80 passed, 6 skipped |
| WebKit mobile | 80 passed, 6 skipped |
| Firefox desktop | 78 passed, 8 skipped. The job is non-blocking by owner decision. |
| Deployment | GitHub Pages publish job passed. |

Browser total is 489 passed and 27 skipped. No failures were reported in the pinned run. The local commit message reports a different browser matrix including Edge. CI omits Edge and keeps Firefox separate. The suite includes axe checks, visual goldens for rendered documents, real exports, import/restore, older Chrome compatibility simulation, phone preview, privacy/network and policy checks. Select Firefox axe scans are skipped because of crashes/freezes (R11/R16). Other documented exclusions include viewport-specific scenarios and a desktop-Chromium-only header assertion. Performance runs separately. Word application parity, physical-device checks, assistive technology and application-shell visual baselines are open verification. No local suite was run from the older checkout, which lacks source and the Node/pnpm commands. [GitHub Actions run and logs](https://github.com/t95532/Projects/actions/runs/47878193942)

## UX score

This is an expert heuristic score based on pinned source, existing tests and historical measurements. Each dimension uses a 0–5 scale. 0 means no usable path, 1 means severe barriers, 2 means a working path with repeated substantial friction, 3 means dependable core flow with clear gaps, 4 means strong flow with bounded gaps, and 5 requires broad validation and no material issue found in the reviewed scope. Weighted score is the sum of each rating divided by five times its weight. No task-completion, preference or commercial ranking claims follow from these ratings.

| Dimension | Weight | Rating | Basis |
|---|---:|---:|---|
| Entry, library and navigation | 15 | 3 | Clear primary routes and sort, limited resume discovery and no editor section index. |
| Editing, preview and export | 25 | 4 | Actual PDF, outline, undo/redo and save feedback. Long editor and recovery from blocked mobile export add friction. |
| Import and review usefulness | 15 | 3 | Confirmation and explanatory checks, limited value-level import review and navigation. |
| Responsive behavior | 10 | 3 | Existing split/dialog behavior and test coverage. Device keyboard, orientation and breakpoint transitions need verification. |
| Accessibility | 15 | 3 | Strong primitives and test foundation. Firefox scan gaps and manual verification remain. |
| Performance | 10 | 3 | Bundle headroom and lazy loading. Historical LCP and typing missed product targets in some conditions. |
| Privacy and recovery | 10 | 4 | Local-first, explicit recovery and safe restore options. Discovery and browser-scope messaging can improve. |
| **Weighted total** | **100** | **67/100** | Provisional. Re-score after browser task walkthroughs and comparable measurements. |

## Commercial usability references

- **Canva** shows the value of easy template browsing and visible continuity while editing. For ApplyMate, make template choice reversible and keep saving feedback close to the resume name. [Canva Resume Builder](https://www.canva.com/create/resumes/)
- **Teal** connects an imported or existing resume to a targeted job workflow and gives layout settings a dedicated place. ApplyMate can put the role, evidence and design settings within easy reach of the same editor. [Teal Resume Builder](https://www.tealhq.com/tools/resume-builder)
- **Rezi** foregrounds section-by-section building and ATS-oriented templates. ApplyMate can provide guided next actions and keep its own evidence-based read-back explanations. [Rezi template guide](https://www.rezi.ai/rezi-docs/templates)

These observations come from published product pages. No comparative hands-on test or revenue analysis was conducted.

## Top 20 priorities

P0 means a confirmed release-blocking loss of data or core access. P1 means a material obstacle on a primary journey or established release risk. P2 means meaningful friction or coverage improvement. P3 means lower-impact polish. No P0 was confirmed in the evidence reviewed.

| Rank | Severity | Improvement | Milestone |
|---:|:---:|---|---|
| 1 | P1 | Add a section index and Content, Design and Review navigation to reduce long-form traversal. | UI-05 |
| 2 | P1 | Make downloading reachable and link export blocks directly to the first actionable issue. | UI-05 |
| 3 | P1 | Keep mobile preview reachable at the form bottom and preserve focus and scroll on return. | UI-05, UI-07 |
| 4 | P1 | Show extracted import values and high-impact review items before saving. | UI-06 |
| 5 | P1 | Profile historical typing latency on long resumes before changing editor render boundaries. | UI-05, UI-08 |
| 6 | P1 | Cover focus occlusion, dialog return and near-breakpoint behavior with regression tests. | UI-07 |
| 7 | P1 | Preserve and extend recovery checks for saves, concurrent edits and WebKit restore. | UI-07, UI-09 |
| 8 | P2 | Surface save state with a stable layout and meaningful announcements during recovery. | UI-05 |
| 9 | P2 | Improve ATS severity hierarchy and link findings to relevant content. | UI-06 |
| 10 | P2 | Put job-match evidence and its limitations together. Keep the paste through mode changes. | UI-06 |
| 11 | P2 | Clarify blank, profile and import starting paths. | UI-04 |
| 12 | P2 | Add accessible title/role search and no-results recovery in the library. | UI-04 |
| 13 | P2 | Keep Fit width discoverable. Evaluate page-jump navigation for long documents as a later enhancement. | UI-05 |
| 14 | P2 | Explain master profile reuse and provide a route into creation. | UI-04 |
| 15 | P2 | Show import requirements and advertise recoverable parser-supported outcomes before file selection. | UI-06 |
| 16 | P2 | Clarify backup scope, restore counts and the default copies path. | UI-06 |
| 17 | P2 | Standardize focus and semantic tokens and capture shared states in the component showcase. | UI-02 |
| 18 | P2 | Make active template and intended use clear in the gallery. | UI-04 |
| 19 | P2 | Add UI screenshot baselines alongside existing document goldens. | UI-09 |
| 20 | P3 | Align entry and privacy copy with actual test-site status and production roadmap. | UI-03 |

## Proposed Studio design system

Retain Tailwind `@theme`, system fonts, React Aria and the existing showcase. Current primitives include buttons, icon buttons, fields, checkbox, select, dialog, toast, notices, empty state, spinner, menu, tabs and tooltip. The working gaps are shared radio treatment, standard pending/error/empty/loading states, shared toolbar/status patterns and consistent gallery/search composition. Build these only where the milestones exercise them.

| Foundation | Proposal |
|---|---|
| Brand and neutrals | Accent `#9D426B`, hover `#813455`, selected background `#FAEFF4`, white canvas, `#F8F6F8` workspace, `#211A22` text, `#564C57` muted text. Use the accent for primary actions, focus and selection. Preserve a separate decorative versus control border. |
| Semantic colors | Start with existing success `#15803D`, warning `#A16207` and danger `#B91C1C`. Validate every semantic foreground/background pair and use a label plus icon. |
| Type and spacing | System sans. 12/14/16/20/24/32 px scale, weights 400/500/600/700, 4/8/12/16/24/32/48 px spacing. Use 16 px inputs on phones and 16 px body copy. |
| Shape and elevation | 8 px controls, 12 px surfaces. Flat panels and borders, with subtle elevation for floating controls and dialogs. |
| Grid | 4 phone, 8 tablet, 12 desktop columns as shell guides. Begin with existing breakpoint behavior and validate a usable split around 1024 px. Constrain form measure as screens widen. |
| Interaction | 3 px focus ring with offset. Aim for 44 px touch controls. Test WCAG text and non-text contrast, reflow, reduced motion and focus visibility. Use short opacity transitions only when needed. |
| Components | Promote shared field/error, confirmation, menu, radio, status and tabs patterns. Search combines labelled input, clear action and result status. Gallery cards pair thumbnails with names and selection. Use loading or skeleton states for meaningful waits, reserve their space and preserve accessible status. |

White on the proposed accent is about 6.13:1. Validate all pairings, including focus against its adjacent surfaces, in token tests before rollout. The UI accent and resume document accent stay independent.

## Responsive wireframes

Low-fidelity proposals for the same resume. Content, Design and Review use the same editor session and history. Download opens the PDF/Word options using the existing export state.

```text
DESKTOP  ≥ 1024 px
┌──────────────────────────────────────────────────────────────────────────┐
│ My resumes  /  Data Analyst CV          Saved    Undo  Redo   Download   │
├─────────────────┬────────────────────────────────────────────────────────┤
│ Content         │ Editing fields             Preview                    │
│   Personal info │ Work experience            Fit width   Page 1 of 2    │
│   Experience    │ [Employer              ]   ┌──────────────────────┐  │
│   Education     │ [Role                  ]   │ Generated PDF        │  │
│   Skills        │ [Achievements          ]   │                      │  │
│ Design          │ [Add experience        ]   └──────────────────────┘  │
│ Review          │                            Pages   Text outline       │
└─────────────────┴────────────────────────────────────────────────────────┘

TABLET  768–1023 px
┌───────────────────────────────────────────────────────┐
│ My resumes / Data Analyst CV    Saved     Download    │
│ Content       Design       Review      Open preview   │
├───────────────────────────────────────────────────────┤
│ Section [Work experience    ▾]                        │
│ [Employer                 ] [Role                 ]  │
│ [Achievements                                      ] │
└───────────────────────────────────────────────────────┘
  Preview opens in a full-height view with page controls and Close.

PHONE  320–767 px
┌──────────────────────┐   ┌──────────────────────┐
│ My resumes           │   │ Back to editing      │
│ Data Analyst CV      │   │ Preview   Page 1 / 2 │
│ Saved    Undo  Redo  │   │ Fit width   Outline  │
│ Content Design Review│   │ ┌──────────────────┐ │
│ Jump to section   ▾  │   │ │ Generated PDF    │ │
│ Work experience      │   │ └──────────────────┘ │
│ [Employer          ] │   │                      │
│ [Role              ] │   │ [Download         ]  │
│ [Open preview      ] │   └──────────────────────┘
└──────────────────────┘
```

On phones, use safe-area spacing and make fixed actions yield when the keyboard obstructs a field. Preserve the existing bottom-of-form path to preview. At wide sizes, keep PDF and form independently useful without adding a second scrolling region inside the preview toolbar. Zoom and page jump extend existing rendered-PDF controls. Consider lazy drawing for distant pages only if traces show a benefit. Distraction-free editing can follow from collapsing preview or using the editor-only mode. Persistent undo across reload is outside this proposal.

## Implementation sequence and effort

All estimates are engineering person-days, including design, implementation and affected automated tests. UI-02 through UI-09 are proposals. Review prerequisites, baseline and affected source with the owner before any implementation. The total excludes parser development, manual UAT and release operations.

| Milestone | Objective, approach and affected areas | Acceptance and dependencies | Effort |
|---|---|---|---:|
| UI-01 | Audit source, decisions, browser baseline and core journeys. Deliver this report and low-fidelity layouts. | Source and CI reviewed. Device and AT verification remain open. | 1–2 |
| UI-02 | Establish Studio tokens and exercise shared controls in `styles`, `components/ui`, showcase and design docs. | Contrast, focus, component states, motion and production bundle tests. Owner approves foundations. | 2–3 |
| UI-03 | Improve route hierarchy and navigation in `AppShell`, `Page`, landing and privacy. | Keyboard routes, active state, announcement, baseline at narrow and wide sizes. Depends on UI-02. | 2–3 |
| UI-04 | Clarify creation paths and resume discovery in library, profile and gallery. | Empty, populated, filtered and copied states. Confirm profile/template behavior with functional owner. | 3–5 |
| UI-05 | Reorganize editor and preview into Studio using existing state, renderer and controls. | Save, reopen, undo, reorder, validation, actual export and breakpoint/mode regressions. Owner approves layout. | 6–9 |
| UI-06 | Improve import review, analysis, backup and recovery hierarchy. | Run synthetic PDF/DOCX import, ATS read-back, local job matching, restore as copy and replace tests. Align with Phase 9 import accuracy before changing the import contract. | 4–7 |
| UI-07 | Refine responsive focus, dialogs, touch and route behavior across affected screens. | Axe plus behavioral checks in Chromium, WebKit and separate Firefox. Record manual checks for release. | 3–5 |
| UI-08 | Polish component states and address measured hotspots. | Use paired performance runs and preserve budgets. Changes to field updates or persistence need owner and functional review. | 2–4 |
| UI-09 | Execute full automated UAT and document outcomes. | Run existing gates, document and app snapshots, browser suites and bundle/CSP checks. Report skips and manual gaps. | 3–4 |

**Estimated implementation effort for UI-02 through UI-09 is 25–40 person-days.** Pull automated accessibility and viewport checks into each milestone. UI-07 covers remaining cross-screen issues. Run a performance baseline before UI-05 so UI-08 has comparable data. Keep import UI aligned with parser milestones. Revisit estimates after the editor and import scopes are approved.

## Risks, approvals and development log

- **Editor state continuity.** Keep the editor session mounted across modes. Test autosave, document validation, focus return, conflict handling, and switching between phone and desktop preview. Preserve the pdf.js legacy build and mobile preview regression tests.
- **Local data and exports.** Share changes around storage, parsing and worker interfaces with the functional owner. Validate real files, reading order, pagination and editable DOCX through the existing checks.
- **Production policy.** Keep assets local and exercise the build under current CSP and Trusted Types tests. GitHub Pages uses a meta policy and the forthcoming host has different header capabilities.
- **Validation gaps.** Firefox axe exclusions, intermittent tablet restore history, real Word parity, physical keyboards, screen-reader output and first-load performance on representative hardware remain relevant. Preserve the owner decision to defer manual UAT. Raise release-blocking gaps with their evidence.
- **Owner approvals.** Approve the Studio foundation, editor layout, and any major workflow or architectural decision before implementation. Branch, commit, push, merge, and deploy each require explicit owner authorization under the brief.
- **UI-01 log.** Added this standalone audit, proposed wireframes and a desktop entry screenshot (now in `screenshots/`). GitHub Actions supplied the test baseline. Application source and deployment configuration were untouched. The design is represented by wireframes, with after screenshots deferred until implementation.
