# ApplyMate AI

A local-first, privacy-respecting resume maker. It creates professional **PDF** and editable **DOCX** resumes, provides an honest ATS readability analysis, and offers optional AI assistance through free, locally run open-weight models.

> **Status:** Pre-development. Architecture is approved and environment setup is complete. No application code yet. See [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md).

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

## Development prerequisites

- Node.js 22 (see `.nvmrc`; a move to 24 LTS is proposed in TD-013)
- pnpm 10+
- Git

Setup commands will be added in Phase 2, when the workspace is created.

## Repository rules

- Never commit real resumes, personal data, `.env` files or API keys. Test fixtures are synthetic.
- Every architectural change is recorded in `docs/TECHNICAL_DECISIONS.md`.
