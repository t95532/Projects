# ApplyMate AI

A local-first, privacy-respecting resume maker. It creates professional **PDF** and editable **DOCX** resumes, provides an honest ATS readability analysis, and offers optional AI assistance through free, locally run open-weight models.

> **Status:** Early preview.
>
> - The export engine is proven: PDF and DOCX come from one data model and pass 97 checks on real files.
> - The web app shell runs at `http://localhost:5173`.
> - Resume editing comes next (Phase 3).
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
| [PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) | What we are building and why |
| [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | How it is structured |
| [RESUME_DATA_MODEL.md](docs/RESUME_DATA_MODEL.md) | The resume schema |
| [TECHNICAL_DECISIONS.md](docs/TECHNICAL_DECISIONS.md) | Decision log (TD-xxx) |
| [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) | Phases, status, Definition of Done |
| [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Tokens, components, UI patterns |

## Development prerequisites

- Node.js 24 LTS (see `.nvmrc`)
- pnpm 10+
- Git
- Optional: Microsoft Word (Windows), for `pnpm verify:word`

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start the app at http://localhost:5173 (with live reload) |
| `pnpm build` | Production build into `apps/web/dist` |
| `pnpm preview` | Serve the production build at http://localhost:4173 |
| `pnpm typecheck` | Strict TypeScript check (packages and app) |
| `pnpm test` | All tests, including the document matrix; writes real files to `tests/documents/__output__/` |
| `node scripts/pdf-to-png.mjs` | Render the generated PDFs to PNG for visual review |
| `pnpm verify:word` | Open every generated DOCX in Microsoft Word, compare page counts, and export Word's PDF |

## Third-party fonts

`packages/render-pdf/fonts/` contains Carlito and Caladea under the SIL Open Font License 1.1. The licence texts are stored alongside the fonts.

## Repository rules

- Never commit real resumes, personal data, `.env` files or API keys. Test fixtures are synthetic.
- Every architectural change is recorded in `docs/TECHNICAL_DECISIONS.md`.
