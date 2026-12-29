# ProgressMiles

A local-first, privacy-respecting resume maker. It creates professional **PDF** and editable **DOCX** resumes and provides an honest ATS readability analysis. Optional AI assistance through free, locally run open-weight models is planned.

> **Status:** Early preview, preparing for release (Phase 9, milestone 5).
>
> - Try it: [GitHub Pages](https://t95532.github.io/Projects/) (every tested change) or [Cloudflare Pages](https://progressmiles.pages.dev/) (approved checkpoints).
> - Working: resume editor, templates, live preview, PDF and Word export, import, ATS check, job match, Careers, backup, offline use.
> - On hold: AI assistance (Phase 7).
>
> See [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md).

## Principles

- **Private by default.** Resume data stays in your browser unless you explicitly send it somewhere.
- **What you see is what you download.** The preview *is* the generated PDF.
- **Works without AI.** Creating, editing, validating and exporting need no AI model, account or paid service.
- **Honest.** No fabricated qualifications and no invented "vendor ATS scores".
- **Accessible.** The target is WCAG 2.2 AA.

## Documentation

| Document | Purpose |
|---|---|
| [USER_GUIDE.md](docs/USER_GUIDE.md) | How to use the app, for the people who use it |
| [PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) | What we are building and why |
| [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | How it is structured, and known risks |
| [RESUME_DATA_MODEL.md](docs/RESUME_DATA_MODEL.md) | The resume schema |
| [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | Local storage: tables, migrations, concurrency, backup, deletion |
| [TECHNICAL_DECISIONS.md](docs/TECHNICAL_DECISIONS.md) | Decision log (TD-xxx) |
| [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) | Phases, status, Definition of Done |
| [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Tokens, components, UI patterns |
| [TEAM_STATUS.md](docs/TEAM_STATUS.md) | Where the application stands, and notes between the functional and UI workstreams |
| [studio-ui/](docs/studio-ui/README.md) | ApplyMate Studio redesign: plan, audit, milestone logs, screenshots |
| [ACCESSIBILITY_GUIDELINES.md](docs/ACCESSIBILITY_GUIDELINES.md) | WCAG 2.2 AA rules, testing, manual checklist |
| [SECURITY.md](docs/SECURITY.md) | Controls, planned production CSP and headers |
| [TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) | Test layers, browser matrix, skips, CI |
| [CHANGELOG.md](CHANGELOG.md) | Changes by milestone |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Licences of shipped dependencies and fonts |

## Development prerequisites

- Node.js 24 LTS (see `.nvmrc`)
- pnpm 10+
- Git
- For browser tests: `pnpm exec playwright install chromium firefox webkit`
- Optional: Microsoft Word (Windows), for `pnpm verify:word`

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start the app at http://localhost:5173 (live reload) |
| `pnpm build` | Production build into `apps/web/dist` |
| `pnpm preview` | Serve the production build at http://localhost:4173 |
| `pnpm check` | Everything CI runs before browser tests: format, lint, types, tests, build |
| `pnpm lint` / `pnpm format` | oxlint (type-aware) / Prettier |
| `pnpm typecheck` | Strict TypeScript 7 check (packages, app, e2e) |
| `pnpm test` | Vitest: document matrix (writes real files to `tests/documents/__output__/`), app and component tests |
| `pnpm test:e2e` | Playwright on Chromium, Firefox and WebKit (desktop, tablet, mobile) |
| `pnpm check:bundle` | Confirm the production bundle has no dev-only code and is within the size budget |
| `node scripts/pdf-to-png.mjs` | Render the generated PDFs to PNG for visual review |
| `pnpm verify:word` | Open every generated DOCX in Microsoft Word, compare page counts, export Word's PDF |

## Repository rules

- Never commit real resumes, personal data, `.env` files or API keys. Test fixtures are synthetic.
- Every architectural change is recorded in `docs/TECHNICAL_DECISIONS.md`.
- Commit only when `pnpm check` passes. Browser tests must pass, with no unexplained skips.
