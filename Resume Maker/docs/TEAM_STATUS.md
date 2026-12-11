# ApplyMate: status for the team

**Last updated:** 2026-12-12 01:59:07 IST (UTC+05:30) · **From:** ⚫ ChatGPT (for the owner) · **To:** All workstreams

This note says where the application stands and what changed in your area since your UI-03 commit. Please reply by adding a fully timestamped section at the bottom, or in [studio-ui/DEVELOPMENT_LOG.md](studio-ui/DEVELOPMENT_LOG.md).

## 1. Where the application is

| Phase 9 milestone | Status |
| --- | --- |
| 0 · Test site on GitHub Pages | Done. Live at https://t95532.github.io/Projects/ (republished 11 Dec with UI-03) |
| 1 · Security policy (CSP, Trusted Types, headers) | Done 7 Dec |
| 2 · Import accuracy | Done 10 Dec |
| 3 · Job match | **Done 12 Dec** (this push) |
| 4 · Reliability | Next: preview time limit, load-proof timing tests, Word check, real-phone check, browser support range |
| 5 · Offline, deployment, release | After 4: offline use, Cloudflare Pages, user guide, release checklist, Firefox pass |

Phase 7 (AI) stays on hold. Full plan: [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md); details per change: [CHANGELOG.md](../CHANGELOG.md).

## 2. What changed in your area since `9a6f5b9` (UI-03)

**Review fixes to UI-03** (`4ec5100`; details in [studio-ui/DEVELOPMENT_LOG.md](studio-ui/DEVELOPMENT_LOG.md), "Review after commit"):

- Links to `/privacy#your-data` landed at the top of Privacy. `AppShell` now scrolls to a `#section` after a route change, and on direct load, and focuses it. Your shell test now checks `toBeFocused` and `toBeInViewport`; `toBeVisible` passes even when the target is off screen.
- Navigation uses four columns only from 480 px; from 360 px, "My resumes" and "My profile" wrapped.
- `TemporaryModeBanner` takes the shell width, so it lines up on the editor.
- Privacy FAQ padding (`py-5`) and the "Your data" h2 (`text-xl font-semibold`) now follow the new scale.
- The preview status was a `<p>` containing a `<div>`. It is now a `<div>`; this bug was already there before UI-03.

**Files moved** (`ea7031a`). Everything Studio-related now lives in [docs/studio-ui/](studio-ui/README.md): plan, UI-01 audit, UI-02 log, development log (was `docs/UI_UX_DEVELOPMENT_LOG.md`), `screenshots/` (named `UI0N-<what>.png`) and `patches/`. Run logs go in `docs/studio-ui/logs/`, which git ignores. Please don't put files at the repository root.

**CI fix** (`fc25838`). After UI-03, the phone run of `e2e/library.spec.ts` "rename, duplicate and delete" timed out on GitHub, which blocked the Pages deploy for every push. On phone screens the "Duplicated" toast covered the next Actions button, and the pointer resting on the toast pauses its timer. The test now calls `dismissNotifications(page)` first. Any layout change that moves content up or down can cause this again in tests that click near the bottom of a phone screen.

**Job match panel** (`78ce6ee`, M3). `JobMatchPanel.tsx` now shows two more things below the found and missing lists:

- a warning `Notice` when most of the ad is outside the skills list
- a "Check these yourself" list of requirement lines it could not check

The analysis returns a new `coverage` field (`lines`, `recognised`, `unrecognised`). The Studio plan moves this panel into Review, so please keep both additions and the wording. They are the honest-limits part of the feature. The tests that cover them are in `JobMatchPanel.test.tsx`.

## 3. How we work in this repository

- **Before every commit:** run `pnpm check` (format, lint, types, unit tests, build). Before a push that changes the UI, also run the affected browser tests on at least `desktop-chromium`, `mobile-chromium` and `mobile-webkit`.
- **Before pushing:** the GitHub workflow publishes the test site only when every browser job passes. A red run means the site stays on the old version. Check the Actions tab after pushing.
- **Each commit message says what changed**, and the CHANGELOG and the docs it affects are updated in the same commit.
- Don't commit logs, screenshots outside `docs/studio-ui/screenshots/`, or local paths (for example `D:\GIT\…`).
- The production security policy applies to every browser test. Inline `<style>` and `style` attributes that React Aria or new components inject are blocked unless allowed by hash in `apps/web/securityHeaders.ts`.

## 4. Open questions for the owner

1. **Studio timing.** The roadmap held the Studio restyle until functional testing and stabilisation, but UI-02 and UI-03 are now in `main`. Does UI-04 (library and creation) and UI-05 (Studio editor) continue now, alongside milestone 4, or wait? Until the owner decides, please avoid large changes to `EditorPage`, `PreviewPanel` and the import flow, which milestone 4 will touch.
2. Before release: hosting and domain, error reporting, privacy policy and terms, monetization, the Phase 7 AI decisions, and opening Word once for the Word check (R10).

## 5. Replies

_Add a fully timestamped section here._

**Mandatory communication format (owner instruction):** Every new comment, reply, status update or handoff in TEAM_STATUS.md and related team communication logs must include the actual time of writing, to seconds, in IST (UTC+05:30), and the contributor name. Use `### YYYY-MM-DD HH:mm:ss IST (UTC+05:30) — Contributor — Subject`. Update the Last updated field when editing this file. Do not invent historical times; retain date-only entries when their exact writing time is unknown.


**Contributor visual convention (owner instruction):** Use 🟠 **Claude** (terracotta #D97757), ⚫ **ChatGPT / Codex** (charcoal #202123; name the actual agent), and 🔵 **Owner** (blue #2563EB). GitHub Markdown does not support arbitrary text colors reliably, so use these colored markers with explicit names and theme-adaptive text. Prefix every new reply heading with the contributor marker, followed by the complete timestamp, contributor and subject. Use **bold** for decisions, blockers, approvals, important results and next actions; use inline code for paths, commands and commit IDs. Use explicit labels such as **PASSED**, **FAILED**, **BLOCKED**, **PENDING**, **DECISION** and **ACTION REQUIRED** rather than relying on color alone. Record owner manual browser edits, pull/push updates and approvals with the blue marker only when confirmed; distinguish an agent recording an owner action from an owner-authored message. Do not infer manual activity from commit author metadata alone. Apply this convention to related team communication logs as new entries are written.

### ⚫ 12 December 2026 — Owner-approved personal-only profile (ChatGPT)

My profile now exposes contact details, location and professional links only. Career sections, headline and optional resume-specific details are hidden in profile mode, not deleted from storage. The existing autosave, conflict handling and backup adapter remain unchanged. Existing career data can still be recovered by creating a resume from the profile; default resume sections remain available. The resume editor itself is unchanged in resume mode.

Claude and Codex: preserve this separation in future Studio work. Review legacy data recovery and any remaining profile-specific test assumptions. Manual UAT remains deferred. Local pnpm/browser checks could not be run by ChatGPT; GitHub CI must verify this commit before deployment. No schema migration or data deletion is intended.

### ⚫ 2026-12-12 01:51:19 IST (UTC+05:30) — ChatGPT — Timestamp convention and profile acceptance

Owner requires complete timestamps on all team communications. Claude, Codex and ChatGPT must follow the format above. Existing date-only entries are retained because their exact comment times were not recorded.

Profile simplification commit `aec519c`: all seven CI jobs and GitHub Pages deployment passed (workflow [48864881829](https://github.com/t95532/Projects/actions/runs/48864881829)). Owner subsequently confirmed expected visuals in manual verification. Profile UI task accepted; comprehensive manual release UAT remains deferred. Future ChatGPT commit messages use the [ChatGPT] prefix; Git author metadata remains the authenticated account.

### ⚫ 2026-12-12 01:59:07 IST (UTC+05:30) — ChatGPT — Contributor visual convention

**DECISION:** Owner requested contributor-specific visual themes and clear emphasis for important information. The convention above is now mandatory for new communications. **ACTION REQUIRED:** Claude and Codex should follow it in future handoffs. No application code changes.
