# ApplyMate AI — Testing Strategy

| | |
|---|---|
| Last updated | 2026-11-22 (Phase 2, milestone 2) |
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
| Document matrix | Vitest (Node) + pdf.js + mammoth + fflate | `tests/documents/` | 2 templates × 3 fixtures × PDF + DOCX: text completeness, page size and count, blank pages, margins/clipping, overlap, split bullets, links, embedded fonts, metadata, DOCX structure (styles, numbering, keep-with-next, hyperlinks, no tables in ATS), hidden and empty sections, reading order, render time | 99 (+4 conditional skips) |
| Design tokens | Vitest | `apps/web/src/styles/tokens.test.ts` | WCAG contrast of 22 colour pairs, read from `tokens.css` | 23 |
| Data model | Vitest | `packages/resume-schema/src/schema.test.ts` | Strict schema acceptance and rejection, migrations and newer-version detection, content checks, `isSafeHref`, privacy (no values in errors) | 57 |
| Renderer link safety | Vitest | `packages/layout-engine/src/partials.test.ts` | Unsafe link targets are never emitted as links in any template | 2 |
| Storage | Vitest + fake-indexeddb | `apps/web/src/repositories/local/store.test.ts` | CRUD, optimistic concurrency and races, quarantine, newer-version DB/records, asset de-dup and GC, cross-tab notifications, settings defaults, quota error mapping | 25 |
| App and components | Vitest + Testing Library + axe-core (jsdom) | `apps/web/src/**/*.test.tsx` | Routes, titles, landmarks, focus management, skip link, forms and validation, pending states, dialogs (focus trap and restore, async errors), notifications; library page (create, rename, duplicate, delete, sort, cross-tab, quarantine, storage states); axe in default, error and open-dialog states | 47 (21 app + 14 component + 12 library) |
| Browser E2E | Playwright + @axe-core/playwright | `e2e/` | §3 | 234 passed / 12 skipped across 6 projects |
| Real Word | PowerShell + Word COM | `scripts/verify-docx-in-word.ps1` | Opens every DOCX in Microsoft Word, compares page counts with the PDF, exports Word's own PDF | **Blocked (R10)** |
| Production bundle | Node script | `scripts/check-prod-bundle.mjs` | No dev-only code; initial JS ≤ 200 KB gzip | 1 check |

## 3. Browser matrix (Playwright)

| Project | Engine | Device profile |
|---|---|---|
| desktop-chromium | Chromium | Desktop Chrome 1280×720 |
| desktop-firefox | Firefox | Desktop Firefox 1280×720 |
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
| axe scan of `/design-system`; axe scan of form error state; axe scan of populated library (Sort control) | Firefox (3) | **R11**: Firefox content process crashes in axe-core's accessible-name computation on the React Aria Select trigger | Manual NVDA + Firefox check required; re-test on axe-core, Firefox or React Aria updates |
| "Empty sections produce no heading" | Non-edge fixtures (4, Vitest) | Applies only to the edge-case fixture | By design (`it.runIf`) |

## 6. Commands

| Command | Runs |
|---|---|
| `pnpm check` | Format check → lint → type check → all Vitest suites → production build |
| `pnpm test` | Vitest: `documents` (Node) and `web` (jsdom) projects |
| `pnpm test:docs` | Document matrix only |
| `pnpm test:e2e` | Playwright, all 6 projects (needs `pnpm exec playwright install chromium firefox webkit`) |
| `pnpm check:bundle` | Production bundle check (after `pnpm build`) |
| `pnpm verify:word` | Real Microsoft Word verification (Windows + Word) |
| `node scripts/pdf-to-png.mjs` | Render generated PDFs to PNG for visual review |
| `node scripts/e2e-summary.mjs <report.json>` | Summarise a Playwright JSON report |

Windows note: running Playwright through `cmd /c` with a quoted, space-containing `-g "…"` filter hung once locally (root cause not established). Use a filter without spaces, or a file path.

## 7. Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request.

**Job `checks`:**

1. Install with `--frozen-lockfile`.
2. `pnpm audit --audit-level high`.
3. Format → lint → type check → Vitest → build → bundle check.
4. Upload the generated PDF and DOCX files as an artifact.

**Job `e2e`** (needs `checks`): three parallel jobs, one per engine (Chromium, Firefox, WebKit), each installing its browser with system dependencies. On failure, the HTML report and traces are uploaded. Playwright annotates failures inline on the PR.

Any failing step fails the workflow, and the failure is shown on the commit or PR. **The workflow has not run yet: the repository has no GitHub remote.**

## 8. Next additions

| Phase | Addition |
|---|---|
| 3 | Zod schema and migration tests; IndexedDB repository tests (fake-indexeddb); autosave, undo/redo and backup round-trip E2E |
| 4–5 | Golden-image visual regression for PDF pages, and DOCX via LibreOffice in CI; full template × fixture × font-scale matrix |
| 6 | ATS rule unit tests; extraction round-trip on real exported files |
| 7 | AI provider contract tests (Ollama / OpenAI-compatible) with a local stub server; guardrail tests |
| 9 | Security-header and CSP verification on the deployed preview; Lighthouse CI performance budgets |
