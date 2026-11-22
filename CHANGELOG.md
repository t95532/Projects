# Changelog

All notable changes to ApplyMate AI. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The project has not been released yet.

## [Unreleased]

### Phase 2, milestone 2 — quality tooling, components, browser tests, CI (2026-11-22)

**Added**

- Linting with oxlint, including type-aware rules via oxlint-tsgolint (TypeScript 7 native), and formatting with Prettier. typescript-eslint was not used because it supports only TypeScript < 6.1 (TD-019).
- Accessible UI components:
  - TextField and TextArea, SelectField, ComboBoxField, Checkbox, Switch;
  - Dialog and ConfirmDialog;
  - MenuButton, Tabs, Tooltip;
  - toast notifications through `notify()`;
  - Spinner and Skeleton, and Button pending and danger variants.
- `/design-system` showcase. It is available in development and test builds only and compiled out of production, which a bundle check verifies.
- Playwright browser tests on Chromium, Firefox and WebKit, across desktop, tablet and mobile profiles plus 320 px reflow, with axe WCAG 2.2 AA checks and keyboard-only journeys.
- GitHub Actions CI:
  - audit, format, lint, types, unit and document tests, build and bundle check;
  - per-engine browser jobs;
  - failure artifacts.
- Docs: SECURITY.md (with the planned production CSP), ACCESSIBILITY_GUIDELINES.md, TESTING_STRATEGY.md, THIRD_PARTY_NOTICES.md and this changelog.

**Fixed**

- The accent colour is now validated with a type guard instead of an unsafe cast.
- The pdfmake module shape is checked at runtime.
- A checkbox validation error no longer stays attached to the checkbox (via `aria-describedby`) after it is fixed.
- Confirmation dialogs focus Cancel first.

**Known issues**

- R10: automated Microsoft Word verification is blocked by a hidden Word dialog on the development machine.
- R11: Firefox crashes when axe-core computes the Select trigger's accessible name. The affected scans are marked `fixme` in Firefox, and a manual screen-reader check is required.

### Phase 2, milestone 1 — application shell (2026-11-21)

- Vite 8, React 19, React Router 8, Tailwind v4, React Aria app at `http://localhost:5173`.
- Landing, My resumes (empty state), Privacy and 404 pages.
- Design tokens with contrast tests.
- Accessible shell: skip link, landmarks, route focus and announcements, reduced motion.

### Phase 1.6 — export feasibility spike (2026-11-21)

- Layout IR, plus two templates (ATS Standard and Professional Two-Column).
- A pdfmake PDF renderer and a `docx` DOCX renderer sharing one IR.
- A 97-check document test matrix on real files.

### Phase 1.5 — environment and documentation (2026-11-21)

- Separate git repository, Node 24 LTS, pnpm.
- Product requirements, architecture, data model, roadmap and technical decisions.
