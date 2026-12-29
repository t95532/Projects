# ProgressMiles — System Architecture

| | |
|---|---|
| Status | Approved baseline (Phase 1.5) — implementation not started |
| Last updated | 2026-11-21 |
| Decisions | Each design choice references an entry in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) (TD-xxx) |

## 1. Architectural style

A **local-first single-page application** (TD-002). Everything required for the core product runs in the user's browser:

- data is stored in IndexedDB on the device;
- PDF and DOCX are generated in Web Workers;
- validation, ATS rules and job description analysis are deterministic TypeScript.

There is **no backend in v1**. Two optional external connections exist, both initiated by the user:

1. a **local AI runtime** on the user's own machine (Ollama, LM Studio) — data does not leave the computer;
2. an **external AI provider** configured by the user (BYOK / free tier) — only after explicit consent.

```
┌──────────────────────────────── Browser (static site / PWA) ─────────────────────────────────┐
│                                                                                               │
│  UI layer (React + React Aria + Tailwind)                                                     │
│    routes/  features/{library, editor, templates, ats, jd, ai, export, settings}             │
│        │  reads/writes via hooks                                                              │
│        ▼                                                                                      │
│  Application state (Zustand stores)                                                           │
│    resumeStore (doc + undo/redo history) · uiStore · settingsStore                            │
│        │                                  │                                                   │
│        ▼                                  ▼                                                   │
│  Repositories (interfaces)          Domain core (pure TypeScript, no React, no DOM)           │
│    ResumeRepository                   resume-schema   — Zod schemas, types, migrations        │
│    ProfileRepository                  layout-engine   — templates → Layout IR                 │
│    SettingsRepository                 ats-engine      — rules, profiles, extraction check     │
│    SecretStore                        jd-analyzer     — JD parsing, taxonomy, matching        │
│        │                              importers       — PDF/DOCX → ResumeDraft                │
│        ▼                              ai              — provider abstraction + guardrails     │
│  Local adapters (v1)                                                                          │
│    Dexie / IndexedDB                Workers (off main thread)                                 │
│    navigator.storage.persist()        render.worker  — Layout IR → PDF bytes / DOCX bytes     │
│                                       import.worker  — pdf.js / mammoth parsing               │
│                                                                                               │
└───────────────┬────────────────────────────────────────────────┬──────────────────────────────┘
                │ optional, user-configured                      │ optional, after consent
                ▼                                                ▼
     Local AI runtime (same computer)                 External AI provider (BYOK / free tier)
     Ollama :11434 · LM Studio :1234                  OpenAI-compatible endpoints
```

Future (not v1): `SyncRepository` + auth + a thin serverless API (TD-008). The repository interfaces above are the seam where that plugs in.

## 2. Module responsibilities and boundaries

| Package | Responsibility | May depend on | Must NOT depend on |
|---|---|---|---|
| `resume-schema` | Data model (Zod), types, schema migrations, backup format, synthetic fixtures | zod | anything else |
| `layout-engine` | Template definitions, themes, section partials; `build(resume, settings) → LayoutDocument` | resume-schema | React, DOM, render libs |
| `render-pdf` | `LayoutDocument → PDF bytes` (pdfmake); font registry | layout-engine | React, DOM |
| `render-docx` | `LayoutDocument → DOCX bytes` (docx) | layout-engine | React, DOM |
| `ats-engine` | Rules, platform profiles, extraction round-trip | resume-schema, layout-engine, importers | React, render libs (receives bytes) |
| `jd-analyzer` | JD section detection, skill extraction, normalization, matching | resume-schema | React, ai (AI enrichment is layered on top, not inside) |
| `importers` | PDF/DOCX text extraction and heuristic mapping to `ResumeDraft` | resume-schema, pdfjs-dist, mammoth | React |
| `ai` | Provider interface, provider adapters, task definitions, prompt templates, output schemas, fabrication guardrails | resume-schema | React, DOM storage |
| `apps/web` | UI, state, repositories, workers wiring, consent flows | all packages | — |

Boundaries are enforced with ESLint import rules (`no-restricted-imports`) and package `exports` maps. All domain packages run unchanged in browser main thread, Web Workers, Node (tests) and — later — Cloudflare Workers.

## 3. Core data flow

```
user input ─► resumeStore.apply(patch) ─► history push ─► debounced autosave ─► ResumeRepository (IndexedDB)
                     │
                     └─► debounced (≈300 ms) ─► render.worker:
                                                   layout-engine.build(resume, settings) → LayoutDocument
                                                   render-pdf(LayoutDocument)            → PDF bytes
                                                ◄─ PDF bytes
                         PdfPreview (pdf.js canvas + text layer, page nav, zoom)
Download PDF  → the same bytes the preview shows (or a fresh render of identical input)
Download DOCX → render.worker: render-docx(same LayoutDocument) → DOCX bytes
```

### 3.1 Layout IR — the shared contract (TD-004)

Each template is written **once** as a pure function producing a renderer-independent tree. Both renderers and the ATS formatting rules consume it; neither renderer contains template logic.

```ts
type LayoutDocument = {
  page: { size: 'A4' | 'Letter'; margins: Box /* pt */ };
  fonts: FontAssignment;                  // logical families → PDF font + DOCX font
  styles: Record<StyleId, TextStyle>;     // named styles map to DOCX paragraph styles
  body: Block[];                          // single flow
  sidebar?: { side: 'left' | 'right'; widthPt: number; blocks: Block[] }; // two-column templates
  meta: { title: string; author: string; language: string };
};

type Block =
  | { type: 'heading'; level: 1 | 2 | 3; style: StyleId; runs: Run[]; sectionRef?: SectionRef }
  | { type: 'paragraph'; style: StyleId; runs: Run[] }
  | { type: 'bulletList'; style: StyleId; items: Run[][] }
  | { type: 'row'; columns: { widthPct: number; align: Align; blocks: Block[] }[] }  // e.g. "Role ...... Dates"
  | { type: 'divider'; thicknessPt: number; color: Color }
  | { type: 'spacer'; heightPt: number }
  | { type: 'group'; keepTogether: boolean; blocks: Block[] };   // entry header + first bullet stay together

type Run = { text: string; bold?: boolean; italic?: boolean; color?: Color; link?: string };
```

Rules: units are points; no renderer-specific escape hatches; every visual feature a template needs must be expressible in the IR and implemented in **both** renderers, otherwise the template may not use it.

### 3.2 PDF rendering and preview (TD-003, TD-005)

- **pdfmake** generates vector PDFs in a Web Worker: selectable/searchable text, embedded subsetted fonts, clickable links, document metadata, A4 default.
- Page-break control: `keepTogether` groups map to pdfmake `unbreakable`; headings use a `pageBreakBefore` callback to avoid ending a page; long bullet lists may split between bullets, never mid-line.
- **The preview displays the generated PDF** through pdf.js with its text layer (selectable, searchable), page navigation, zoom (fit-width, fit-page, 50–200 %), and keyboard support. What users see is what they download.
- An accessible **Outline view** beside the preview exposes the resume structure as semantic HTML for screen-reader users (canvas pages are not screen-reader friendly).
- The render worker is cancellable: a newer edit aborts an in-flight render (latest-wins).

### 3.3 DOCX rendering (TD-006)

- **docx** library generates genuine OOXML from the same `LayoutDocument` — never from the PDF.
- Named paragraph styles (Heading 1/2, Normal, List Bullet, plus template styles) so documents edit naturally in Word.
- Real numbering definitions for bullets; hyperlink runs; section page size and margins; `keepNext`/`keepLines` mirror PDF keep-together rules.
- Two-column templates: borderless table in DOCX (Word has no flowing sidebar). ATS templates are always single-column with no tables.
- Fonts: PDF embeds open-licensed fonts that are **metric-compatible** with the font named in the DOCX (TD-007), so line breaks match closely. Word computes its own pagination, so DOCX page breaks are *very close to* but not guaranteed identical to the PDF — documented to users.

### 3.4 Fonts (TD-007)

| PDF (embedded, open licence) | DOCX (referenced, preinstalled in Office) |
|---|---|
| Carlito (OFL) | Calibri |
| Liberation Sans (OFL) | Arial |
| Liberation Serif (OFL) | Times New Roman |
| Caladea (Apache 2.0) | Cambria |
| Gelasio (OFL) | Georgia |
| Noto Sans Devanagari (OFL) — optional, for Indic scripts | Nirmala UI / Mangal fallback |

Fonts load lazily in the render worker only.

## 4. Persistence (TD-002, TD-008)

### 4.1 Local storage

- **Dexie (IndexedDB)** database `applymate`, versioned with migrations. Tables: `resumes`, `profiles`, `settings`, `assets` (photos), `meta`, `quarantine` (records that fail validation are kept, not deleted). **Full specification: [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).**
- `navigator.storage.persist()` requested on first save, to reduce browser eviction risk; the UI explains the remaining risk and encourages backups.
- **Autosave**: debounced (~800 ms after the last change) + flush on `visibilitychange`/`pagehide`. Writes are per-resume and atomic.
- Multi-tab safety: a `BroadcastChannel` notifies other tabs of changes; the editor detects a newer revision and offers to reload instead of overwriting.

### 4.2 Repository interfaces (the cloud seam)

```ts
// Abridged — full interfaces in DATABASE_SCHEMA.md §8
interface ResumeRepository {
  list(): Promise<{ items: ResumeSummary[]; quarantined: number; newerVersion: number }>;
  get(id: ResumeId): Promise<ResumeDocument | undefined>;
  save(doc: ResumeDocument, expectedRevision?: number): Promise<SaveResult>; // optimistic concurrency
  delete(id: ResumeId): Promise<void>;
  subscribe(listener: (e: ChangeEvent) => void): Unsubscribe;
}
```

v1 ships `LocalResumeRepository` (Dexie). Future cloud support adds a `SyncedResumeRepository` that wraps the local one (local remains the source of truth for offline use) and pushes/pulls through an API — the UI and stores do not change.

Sync-readiness built into the v1 data model: UUID identifiers, `revision` counter, `createdAt`/`updatedAt` timestamps, schema version on every document. Tombstones (`deletedAt`) are added by migration when sync arrives.

### 4.3 Backup and restore

- **Export**: one JSON file (`applymate-backup`, `formatVersion`) containing all resumes, profile, assets (base64), and non-secret settings. **API keys are never included.**
- **Import**: size limit, JSON parse in a worker, Zod validation, schema migration, then a preview ("3 resumes, 1 profile") and a choice of *add as copies* or *replace all*. Invalid files are rejected with a specific explanation; nothing is written until the user confirms.

## 5. AI architecture (TD-009, TD-010, TD-011)

### 5.1 Priority order

1. **Rule-based** — completeness checks, missing information, section validation, keyword comparison, ATS formatting, transparent scoring. Always available.
2. **Local open-weight LLMs** — Ollama (primary), LM Studio (alternative), via their HTTP APIs on `localhost`.
3. **Open-source AI tooling** — only where it adds genuine value (e.g. semantic skill matching). Browser-side equivalents are used because there is no Python backend (TD-011).
4. **External providers** — optional, BYOK or free tier, OpenAI-compatible API, consent required.

### 5.2 Provider abstraction

```ts
interface AIProvider {
  readonly id: string;                         // 'ollama' | 'lmstudio' | 'openai-compatible' | ...
  readonly locality: 'local' | 'external';     // drives the UI badge and the consent requirement
  testConnection(signal?: AbortSignal): Promise<ConnectionStatus>;
  listModels(signal?: AbortSignal): Promise<ModelInfo[]>;
  generate<T>(req: GenerateRequest<T>): Promise<GenerateResult<T>>;
}

type GenerateRequest<T> = {
  task: AITaskId;                // 'summary' | 'improveBullet' | 'grammar' | 'extractSkills' | 'jdAnalyze' | 'coverLetter' | ...
  model: string;
  messages: ChatMessage[];
  outputSchema: z.ZodType<T>;    // structured output, validated
  params: { temperature: number; maxTokens: number; topP?: number; seed?: number };
  signal?: AbortSignal;
};
```

Adapters:

| Adapter | Covers | Notes |
|---|---|---|
| `OllamaProvider` | Ollama native API | Uses JSON-schema structured outputs (`format`), `/api/tags` for model list, `/api/version` for connection test |
| `OpenAICompatibleProvider` | LM Studio, llama.cpp server, other local servers, external BYOK/free-tier providers | Configurable base URL; `locality` derived from the host (localhost → local) |

Adding a provider = implementing `AIProvider` and registering it; tasks and UI do not change.

### 5.3 Task pipeline

```
AITask (input selection) → consent gate (external only) → optional redaction → prompt template
 → provider.generate (timeout, abort) → JSON parse → Zod validation
 → one repair retry on invalid output → fabrication guardrail → suggestion diff UI → user accepts/edits/rejects
```

- **Fabrication guardrail**: entities in the output (numbers, percentages, organizations, dates, certifications, skills) are compared with the user's source data and job description; anything new is flagged "Not found in your resume — confirm or remove". Metric suggestions are rendered as placeholders like `[X]%`.
- **Fallbacks**: if no provider is configured or it fails, AI actions show a clear status and the deterministic equivalent (e.g. keyword gap list) remains available.
- **Hardware-aware recommendations**: settings show recommended models by RAM tier (≤8 GB CPU-only → 1–4 B parameter quantized models; 16 GB → up to ~8 B; GPU → larger) with installation instructions. Model choices are subject to licence review (TD-010).
- **Local runtime connectivity**: browsers calling `http://localhost` from the hosted site require the runtime to allow the site's origin (Ollama `OLLAMA_ORIGINS`, LM Studio CORS toggle) and, in Chromium, the user's *local network access* permission. The settings screen detects and explains each failure mode (see risk R6).

### 5.4 Secrets

- External API keys are entered by the user at runtime and stored only locally (`SecretStore`), never in source, backups, logs or error reports. The UI warns that a key stored in a browser is accessible to that browser profile.
- The application ships **no** API keys.

## 6. ATS engine (TD-012)

Four dimensions, never collapsed into one vendor-like score:

| Dimension | Input | Method |
|---|---|---|
| Formatting compatibility | LayoutDocument + settings | Deterministic rules (columns, tables, header/footer content, symbols, heading names, font size, contact placement) |
| Extraction quality | **Exported PDF/DOCX bytes** | Extract text with pdf.js / mammoth → run the importer → compare recovered fields with source data |
| Keyword relevance | Resume + JD analysis | Normalized skill/keyword matching with synonyms |
| Platform guidance | AtsPlatformProfile | Config: accepted/preferred formats, size limits, cited notes, rule severity overrides |

Rules and profiles are data + pure functions, unit-testable in isolation. Every finding carries `why` and `howToFix`. All output is labelled "Estimated by ProgressMiles — not a score from any ATS vendor".

## 7. Import pipeline

`File` → validation (size ≤ 10 MB, extension, MIME, magic bytes; DOCX zip entry count and uncompressed size caps) → `import.worker` with timeout → pdf.js (positional text, `enableXfa: false`; pdf.js 6 removed the `eval` font path behind CVE-2024-4367, so the old `isEvalSupported` flag no longer exists) or mammoth (HTML → DOMPurify → parsed, never injected) → heuristic section mapper → `ResumeDraft` with per-field confidence → **review screen** → user saves.

## 8. Security architecture

- **CSP**:
  - `default-src 'self'`, no `unsafe-eval`, no inline scripts.
  - `connect-src` lists `self`, plus localhost AI ports, plus any external AI endpoints the user configures. Configured endpoints are added via a documented, narrow mechanism.
- **Links in resume data** are restricted to `http:`, `https:` and `mailto:`.
- **Uploaded content**:
  - Never executed and never rendered as raw HTML.
  - Parsed only in workers.
- **No telemetry containing resume content**:
  - Error reporting (Phase 9) scrubs all user values.
  - Error reporting is opt-in.
- Details: SECURITY.md (Phase 2).

## 9. Accessibility architecture

- React Aria Components for interactive primitives (dialogs, menus, listboxes, drag-and-drop with keyboard alternatives).
- Route-change focus management and announcements; polite live region for autosave and AI status.
- Design tokens validated for contrast in unit tests; WCAG 2.2 focus appearance and target size rules.
- PDF preview paired with the semantic Outline view.
- axe in every component and E2E test; manual NVDA and VoiceOver checklists per phase.

## 10. Performance architecture

- Route-level code splitting. pdfmake, fonts, pdf.js, docx and mammoth load lazily inside workers. The app shell stays under 200 KB gzip.
- Zustand selectors keep re-renders local to the edited field.
- Rendering is debounced and cancellable: latest-wins.
- PWA service worker precaches the shell and lazily caches worker bundles and fonts for offline use.

## 11. Repository layout

```
resume-maker/
├─ apps/web/                 React application (Vite)
│  └─ src/{app,routes,features,components/ui,stores,repositories,workers,styles}
├─ packages/
│  ├─ resume-schema/
│  ├─ layout-engine/
│  ├─ render-pdf/
│  ├─ render-docx/
│  ├─ ats-engine/
│  ├─ jd-analyzer/
│  ├─ importers/
│  └─ ai/
├─ tests/{e2e,documents,fixtures,golden}
├─ scripts/                  dev tooling (e.g. Word/LibreOffice verification)
└─ docs/
```

## 12. Deployment

- Static build on Cloudflare Pages (free tier), with security headers (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) set in `_headers`.
- No server, database or secrets in v1.
- CI on GitHub Actions: typecheck, lint, unit, document matrix, E2E, axe, Lighthouse.

## 13. Known risks

| ID | Risk | Mitigation | Status |
|---|---|---|---|
| R1 | Preview/PDF/DOCX drift | Preview *is* the PDF; shared IR; metric-compatible fonts; golden tests; Word-based verification | Open — validated in export spike |
| R2 | Two-column flow across pages in pdfmake | Spike: both columns flow across pages correctly. The sidebar band is drawn on every PDF page; in DOCX the shading ends with the content (a borderless table) | Resolved — minor PDF/DOCX visual difference accepted |
| R3 | ATS platform profiles thin on public evidence | Cite sources, date-stamp, label general guidance honestly | Accepted |
| R4 | Local data loss (cleared browser, eviction) | persist() request, backup reminders, JSON export | Mitigated by design |
| R5 | Bundle weight of render/import libraries | Lazy workers, size budgets in CI | Mitigated by design |
| R6 | Browser → localhost AI connectivity (CORS, Chromium local network access prompt, Safari restrictions) | Connection diagnostics with step-by-step fixes; documented runtime config; optional local dev server mode | Open — Phase 7 investigation |
| R7 | Local LLM quality on CPU-only, 8 GB machines (small models, slow generation) | Keep AI tasks small and structured; deterministic features first; streaming; clear speed expectations | Open — Phase 7 benchmarking |
| R8 | pdfmake cannot produce tagged PDF (PDF/UA) | Text remains fully extractable; Outline view; revisit if a library gains support | Accepted |
| R9 | Node 22 reaches end-of-life April 2027 | Moved to Node 24 LTS (TD-013) | Resolved |
| R10 | Automated Word verification stalled on the dev machine | Cause of the stall seen on 2026-12-29: `verify-docx-in-word.ps1` passed `Join-Path` output straight to Word's PDF export, and Word hung; a plain string works. All 42 DOCX files then opened in Word 16 with page counts equal to the PDFs. Whether a first-run dialog also played a part earlier is not known | Resolved 2026-12-29. A person opens three files before release (MANUAL_RELEASE_CHECKLIST.md §1) |
| R11 | Firefox content process crashes while axe-core scans pages with the React Aria Select, and (since Phase 3 M3) every editor page, which has no Select. Root cause not isolated; investigation in ACCESSIBILITY_GUIDELINES.md §3 | Affected axe scans marked `fixme` in Firefox only; they pass in Chromium and WebKit; Firefox functional tests pass. Manual NVDA + Firefox check of the library, showcase and editor is required before release | Open — user impact unknown |
| R12 | React Aria toast API is `UNSTABLE_` in v1.22 | Wrapped behind `notify()`/`ToastRegion` in one file; covered by unit and E2E tests | Accepted |
| R13 | Production CSP `connect-src` cannot list user-entered external AI endpoints (CSP is static) | Decide in Phase 7: fixed allowlist of supported providers (recommended) vs `https:` (SECURITY.md §3) | Open — Phase 7 decision |
| R15 | React Aria's live announcer keeps transient `role="img"` nodes (aria-labelledby → already-announced toast) for ~7 s; axe reports `role-img-alt` | Nodes are visually hidden, already read and self-removing. Axe scans exclude `[data-live-announcer]` (e2e/helpers.ts); component tests remove leftover nodes between tests. Re-check on React Aria updates | Accepted — upstream behaviour |
| R16 | Firefox browser testing deferred by owner decision (2026-11-26): Firefox crashed (R11) or froze during axe scans in several phases, blocking full runs without any app defect found | Firefox removed from the regular run and commit gate; its tests are kept and run with `pnpm test:e2e:firefox`; CI Firefox job cannot fail the workflow. **Before release:** full Firefox run passes, R11 resolved or verified manually (NVDA + Firefox), deferral removed | Open, deferred to before release |, so the CI workflow has never executed | Push to GitHub (owner decision: account, visibility); first run must be green before relying on CI | Open — needs owner action |
