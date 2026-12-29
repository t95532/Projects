# ProgressMiles — Product Requirements

| | |
|---|---|
| Status | Approved baseline (Phase 1.5) |
| Last updated | 2026-12-12 |
| Related | [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) · [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) · [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) |

## 1. Product summary

ProgressMiles is a **local-first, privacy-respecting resume platform**. Users build structured resumes, preview them as real PDF pages, export professional **PDF and editable DOCX** files, check ATS readability honestly, and optionally use AI that runs on their own computer.

Three capabilities form the core and must work **with no account, no network service and no AI model configured**:

1. Structured resume creation and editing.
2. Professional PDF and editable DOCX export.
3. Rule-based validation, completeness and ATS formatting analysis.

AI is an optional enhancement layer. Free, open-weight models running locally are the preferred AI path; paid APIs are never required.

## 2. Target users

| Segment | Primary needs |
|---|---|
| Students and fresh graduates | Guidance on what to include; one-page templates; projects and education emphasis |
| Experienced professionals | Multiple tailored resumes; job-description matching; concise achievement bullets |
| Software developers and data analysts | Technical skills grouping; project and tech-stack presentation; ATS-safe layouts |
| Managers and senior executives | Executive templates; multi-page support; leadership-focused summaries |
| Indian job seekers | Indian standard format (optional DOB, photo, declaration) with clear ATS trade-off warnings; Naukri, Darwinbox, Keka, Zoho profiles |
| International job seekers | A4 / Letter; region-neutral defaults; no photo / DOB by default |

## 3. Product principles

1. **Private by default.** Resume data stays on the user's device unless the user explicitly sends it somewhere.
2. **Honest.** No fabricated qualifications, no invented ATS vendor scores, no claims of vendor certification.
3. **What you see is what you download.** The preview *is* the generated PDF.
4. **Works without AI.** Deterministic logic first; AI only where it adds real value.
5. **Accessible.** WCAG 2.2 AA is a release requirement, not a later improvement.
6. **Free core.** No paid service is required for core functionality.

## 4. Functional requirements

Priority: **P0** = required for v1 launch · **P1** = v1 if time allows, otherwise v1.x · **P2** = later.

### FR-A Resume management

| ID | Requirement | Priority |
|---|---|---|
| A1 | Create a new resume from scratch, from the master profile, or by duplicating an existing resume | P0 |
| A2 | Store multiple resumes; list, rename, duplicate and delete them (delete asks for confirmation) | P0 |
| A3 | Maintain a reusable master profile; resumes copy entries from it and can pull updates on request | P1 |
| A4 | Import an existing PDF or DOCX resume; extracted data lands in a **review screen** before saving | P1 |
| A5 | Supported sections: Personal Information, Professional Summary, Work Experience, Education, Technical Skills, Soft Skills, Projects, Certifications, Achievements, Languages, Publications, Volunteer Experience, Custom Sections | P0 |
| A6 | Multiple entries per applicable section | P0 |
| A7 | Autosave every change to local storage; a visible save status | P0 |
| A8 | **Full backup:** export all resumes, profile and settings to one JSON file | P0 |
| A9 | **Restore:** import a backup JSON on any browser or computer, with schema validation, migration and a choice of *add as copies* or *replace* | P0 |
| A10 | Delete all local data in one action | P0 |

### FR-B Template library

| ID | Requirement | Priority |
|---|---|---|
| B1 | Ten professional templates: Classic Professional, Modern Professional, Technical, Executive, Fresher, Professional Two-Column, Elegant, Creative, Indian Standard, Compact One-Page | P0 (first 4 at alpha) |
| B2 | ATS-safe single-column layouts (2–3) combined with **20 ATS platform profiles**: Workday Recruiting, Greenhouse, SAP SuccessFactors, iCIMS, Oracle Recruiting Cloud, Oracle Taleo, Lever, Ashby, SmartRecruiters, UKG Pro Recruiting, Jobvite, Workable, BambooHR, Personio, Darwinbox, Zoho Recruit, Naukri RMS, Keka Hire, CEIPAL ATS, Bullhorn | P0 |
| B3 | Every template supports all sections, optional and hidden sections, varied content length and multiple pages | P0 |
| B4 | Preview any template with the user's own data before selecting it | P0 |
| B5 | Switch templates without data loss | P0 |
| B6 | Supported customization per template: font family (from a curated list), font scale, accent color, margins preset, page size (A4 default, Letter) | P1 |

### FR-C Resume editor

| ID | Requirement | Priority |
|---|---|---|
| C1 | Section-based structured forms with inline validation | P0 |
| C2 | Live preview rendering the **actual PDF**, with page navigation and zoom | P0 |
| C3 | Add, delete, show/hide and reorder sections; reorder entries within sections — mouse **and** keyboard | P0 |
| C4 | Undo / redo | P0 |
| C5 | Save status: *Unsaved changes · Saving… · Saved · Save failed (retry)* | P0 |
| C6 | First-time guidance: empty states that explain each section with examples | P1 |
| C7 | Named version snapshots ("Before tailoring for Google") | P2 |

### FR-D AI resume assistant (optional layer)

| ID | Requirement | Priority |
|---|---|---|
| D1 | Professional summary generation from the user's own data | P1 |
| D2 | Bullet-point improvement and rewriting | P1 |
| D3 | Grammar and clarity improvement | P1 |
| D4 | Skills extraction from user-provided text | P1 |
| D5 | Suggest measurable achievements **as fill-in placeholders**, never invented figures | P1 |
| D6 | Adapt tone to experience level | P1 |
| D7 | Project description generation from user-provided facts | P1 |
| D8 | Cover letter generation from resume + job description | P2 |
| D9 | Every AI output is a **suggestion** shown as a diff; nothing changes until the user accepts | P0 (for any AI feature) |
| D10 | New facts in AI output (numbers, employers, skills, certifications, dates) not present in the source are highlighted for confirmation or removal | P0 (for any AI feature) |
| D11 | AI settings: provider, model, connection test, model availability, generation parameters, local/external indicator | P1 |

### FR-E Job description analyzer

| ID | Requirement | Priority |
|---|---|---|
| E1 | Paste or upload a job description (TXT, PDF, DOCX) | P0 |
| E2 | Deterministically extract: job title, required skills, preferred skills, qualifications, experience requirements, keywords | P0 |
| E3 | Compare against the resume: matched, missing and weakly represented skills (with synonym normalization) | P0 |
| E4 | Improvement suggestions that reference *where* in the resume an existing skill could be made visible | P1 |
| E5 | Optional AI enrichment of the analysis and match explanation | P1 |
| E6 | Generate a tailored resume **copy** that reorders and emphasizes existing content; never adds unpossessed skills or experience | P1 |

### FR-F ATS compatibility engine

| ID | Requirement | Priority |
|---|---|---|
| F1 | Four separately reported dimensions: **formatting compatibility**, **extraction quality** (measured on the real exported file), **keyword relevance**, **platform-specific guidance** | P0 |
| F2 | Checks: structure, section headings, contact extraction, employment and education extraction, skills extraction, reading order, columns, tables and text boxes, header/footer content, font readability, unusual symbols, keyword relevance, file format | P0 |
| F3 | Each finding explains *what*, *why* and *how to fix*, and links to the affected section | P0 |
| F4 | Platform profiles cite public sources with a "last verified" date; unsourced guidance is labelled "general best practice" | P0 |
| F5 | All results labelled as ProgressMiles estimates, never as vendor scores. Vendor names used only descriptively, with a non-affiliation disclaimer | P0 |

### FR-G Export

| ID | Requirement | Priority |
|---|---|---|
| G1 | PDF export for every template: A4 default, correct margins, embedded fonts, selectable and searchable text, working hyperlinks, accurate multi-page breaks, no clipping, overlap or blank pages, print-ready | P0 |
| G2 | DOCX export for every template: genuine editable Word document generated directly from resume data (never converted from PDF), with real headings, styles, bullets, hyperlinks, margins, spacing and fonts | P0 |
| G3 | Preview and PDF download are byte-identical in content and layout | P0 |
| G4 | File names derived from the resume, e.g. `Priya_Sharma_Resume.pdf` | P0 |

### FR-H Settings and privacy

| ID | Requirement | Priority |
|---|---|---|
| H1 | Privacy screen: what is stored, where, and how to export or delete it | P0 |
| H2 | Explicit consent dialog before any data is sent to an **external** AI provider, showing exactly what will be sent; consent can be per-request or remembered per provider and revoked | P0 (for external AI) |
| H3 | Optional redaction of contact details before AI processing | P1 |
| H4 | Clear "Local" / "External" badge wherever AI is used | P0 (for any AI feature) |

### Screens

| # | Screen | v1 |
|---|---|---|
| 1 | Landing page | ✓ |
| 2 | Authentication | **Deferred** (no accounts in v1 — see TD-002) |
| 3 | Dashboard (combined with resume library in v1 to avoid an empty card dashboard) | ✓ |
| 4 | Resume library | ✓ |
| 5 | Resume creation | ✓ |
| 6 | Resume editor | ✓ |
| 7 | Template gallery | ✓ |
| 8 | ATS platform selection | ✓ |
| 9 | ATS analysis | ✓ |
| 10 | Job description analyzer | ✓ |
| 11 | AI assistant (panel within editor + settings) | ✓ |
| 12 | Export and download | ✓ |
| 13 | User settings (incl. AI configuration) | ✓ |
| 14 | Privacy settings | ✓ |

## 5. Non-functional requirements

| ID | Category | Target | Verification |
|---|---|---|---|
| N1 | Initial load | LCP < 2.0 s (mid-range mobile, 4G); app-shell JS < 200 KB gzip | Lighthouse CI |
| N2 | Editor responsiveness | Input latency < 50 ms; preview refresh < 1.5 s after typing stops (2-page resume, low-end laptop). Revised 2026-12-02 from 500 ms (owner decision): the preview is the real PDF, which takes about 0.8 s to build and draw on the dev laptop | Playwright timing |
| N3 | Export | PDF < 2 s, DOCX < 1 s (3-page resume, mid-range laptop) | Benchmarks |
| N4 | Import | 5-page PDF parsed < 3 s off the main thread | Benchmark |
| N5 | Accessibility | WCAG 2.2 AA; zero serious/critical axe violations; manual keyboard + screen reader passes | axe, manual checklists |
| N6 | Durability | No data loss on tab close or reload; persistent storage requested | E2E |
| N7 | Privacy | No network requests containing resume data without consent; no resume data in logs or error reports | Network-assertion tests, code review |
| N8 | Security | Strict CSP; safe upload handling; no `eval` | Security review, tests |
| N9 | Browser support | **Approved by owner (Phase 9 M4, 2026-12-12):** Chrome and Edge 111 or later, Safari and iOS Safari 16.4 or later, Firefox 128 or later, Android Chrome 111 or later (released between March 2023 and July 2024). The CSS framework (Tailwind v4) already needs these versions, and the JavaScript is built for the same floor. Replaces "last 2 versions", which real phones often lag behind. | Playwright projects; `e2e/oldest-browser.spec.ts` (a full journey with every newer built-in removed); a real old phone (MANUAL_RELEASE_CHECKLIST.md §4) |
| N10 | Responsive | 360 px – 2560 px widths | Playwright viewports |
| N11 | Offline | Core features work offline after first load (PWA) | E2E offline mode: e2e/offline.spec.ts (met 2026-12-15, all 7 browser projects) |
| N12 | Cost | $0 mandatory running cost for core features | Architecture review |

## 6. Out of scope for v1

- User accounts, cloud storage, sync (architecture prepared — see TD-002).
- OCR of scanned/image-only PDFs.
- Real-time collaboration.
- Payments and subscriptions (monetization model to be designed before public launch).
- Tagged PDF / PDF/UA (see risk R8 in SYSTEM_ARCHITECTURE.md).
- Mandatory hosted AI.

## 7. Success criteria for v1

- A first-time user creates and downloads a complete PDF and DOCX resume in under 15 minutes without AI.
- Every template × fixture combination passes the automated document test matrix.
- Generated DOCX files open without errors or repair prompts in Microsoft Word and LibreOffice.
- Zero serious/critical accessibility violations; manual screen reader journey passes.
- No resume data leaves the device without an explicit consent action (verified by tests).
