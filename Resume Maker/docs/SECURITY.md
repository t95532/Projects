# ApplyMate AI — Security

| | |
|---|---|
| Status | Phase 2. Development controls are active. Production headers are planned for Phase 9 and are a **mandatory release requirement**. |
| Last updated | 2026-11-21 |
| Report a vulnerability | (to be defined before public launch) |

Resumes are sensitive personal documents. ApplyMate AI is **local-first** (TD-002):

- There is no backend and no account.
- Data stays in the user's browser unless the user explicitly sends it somewhere.

The main threats are therefore client-side:

- malicious uploaded files;
- injected script (XSS) reading local data;
- unintended data egress (analytics, AI providers, error reporting);
- supply-chain compromise.

## 1. Controls in place now (Phase 2)

| Area | Control | Where / evidence |
|---|---|---|
| Secrets | No secrets exist in the codebase. `.env*`, keys, `.wrangler/` and `.dev.vars` are git-ignored. | `.gitignore` |
| Personal data in the repo | Real resumes, backups and exports are git-ignored. Fixtures are synthetic. | `.gitignore`, `packages/resume-schema/fixtures` |
| Dev server exposure | Vite binds to `localhost` only with a strict port, so it is not exposed on the LAN. | `apps/web/vite.config.ts` |
| PDF generation | pdfmake URL access and local-file access are **denied**, so document content cannot make the renderer fetch URLs or read files. | `packages/render-pdf/src/node.ts` |
| PDF parsing | pdf.js 6: `enableXfa: false`. The `eval` font path (CVE-2024-4367) no longer exists in v6. | `tests/documents/inspect.ts`; importer in Phase 3 |
| Links in documents | Data model restricts links to `http:`, `https:` and `mailto:` (validation enforced in Phase 3 Zod schemas). | RESUME_DATA_MODEL.md §4 |
| Third-party code at runtime | No CDNs, web fonts, analytics or trackers. All assets are self-hosted. | `index.html`, DESIGN_SYSTEM.md |
| Development-only code | The `/design-system` showcase is compiled out of production builds, verified by `pnpm check:bundle` in CI. | `scripts/check-prod-bundle.mjs` |
| Dependencies | Lockfile with `--frozen-lockfile` in CI; `pnpm audit --audit-level high` fails CI; all runtime licences are permissive. | `.github/workflows/ci.yml`, THIRD_PARTY_NOTICES.md |
| CI permissions | Workflow token limited to `contents: read`. | `ci.yml` |
| Type-level safety | Strict TypeScript; lint bans unsafe assertions, `any`, floating promises and misused promises; domain packages cannot import UI code. | `.oxlintrc.json` |

## 2. Controls planned by phase

| Phase | Control |
|---|---|
| 3 | Zod validation at every boundary: editor, IndexedDB reads, backup import. Control characters stripped. Length limits. |
| 3 | Backup import: size limit; parsed in a worker; schema-validated before anything is written; API keys never exported. |
| 3–6 | File import: size ≤ 10 MB; extension, MIME and magic-byte checks; DOCX zip entry-count and uncompressed-size caps (zip bombs); parsing only in a Web Worker with a timeout; mammoth HTML → DOMPurify → parsed, **never injected**. |
| 3 | Photo upload: JPEG/PNG only, re-encoded to strip EXIF/GPS metadata. |
| 7 | AI: explicit consent before any external call, showing exactly what will be sent; optional redaction; local/external badge; API keys stored only locally; never in source, logs, backups or error reports. |
| 9 | Production CSP and security headers (§3); optional, consent-based error reporting with all user values scrubbed. |

## 3. Planned production Content Security Policy (Phase 9 — mandatory)

The development server needs inline scripts for hot-module reload, so CSP is enforced **only in production**. It is delivered as an HTTP header, via Cloudflare Pages `_headers`.

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self';
  img-src 'self' data: blob:;
  font-src 'self';
  worker-src 'self' blob:;
  connect-src 'self' http://localhost:11434 http://127.0.0.1:11434 http://localhost:1234 http://127.0.0.1:1234 <external AI allowlist>;
  object-src 'none';
  base-uri 'none';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests
```

### Required exceptions and open questions

| Directive | Exception | Reason | Status |
|---|---|---|---|
| `img-src data: blob:` | Data and blob URLs | Resume photos (re-encoded locally), PDF preview canvas exports | Required |
| `worker-src 'self'` (render and pdf.js workers) | Same-origin workers | Phase 4: documents are generated in `renderWorker.ts` and pdf.js draws the preview with its own bundled worker. Fonts and the pdf.js worker are same-origin files (`connect-src 'self'`). pdfmake runs with URL access denied. pdf.js under the production CSP to be verified in Phase 9. | Required |
| `worker-src 'self'` | Same-origin module worker | Used since Phase 3 M4: backup files are parsed and validated in `backupWorker.ts` (bundled, same origin). If a policy blocks it, the app parses on the main thread instead. | Required |
| `worker-src blob:` | Blob workers | Only if a bundled library spawns workers from blobs (pdf.js, pdfmake); remove if unneeded | Verify in Phase 4 |
| `connect-src http://localhost:11434` and `:1234` | Plain HTTP to localhost | Ollama and LM Studio run locally over HTTP (TD-010). Browsers treat localhost as potentially trustworthy. | Required for local AI |
| `connect-src <external AI allowlist>` | Specific HTTPS origins | CSP is static, so user-entered endpoints cannot be added at runtime. **Decision needed in Phase 7:** a fixed allowlist of supported OpenAI-compatible providers (recommended), *or* `https:` (weaker). | Open |
| `style-src` | **No** `'unsafe-inline'` planned | React and React Aria set styles through the CSSOM (`element.style`), which CSP does not block. Must be verified against the production build. | Verify in Phase 9 |
| Trusted Types | `require-trusted-types-for 'script'` desirable | Must confirm React, pdf.js and the docx library are compatible | Evaluate in Phase 9 |

### Feasibility probe (2026-12-03, before Phase 9)

The production build was served with the planned policy (with `connect-src 'self'`, since Phase 7 is on hold) and a full journey was run in Chromium and WebKit. Results, to be fixed in Phase 9 milestone 1:

| Finding | Effect | Likely cause, to confirm |
|---|---|---|
| **ATS read-back ("Check now") and resume import fail** | Both features stop working under the policy; the live preview (also pdf.js) and PDF download work | pdf.js text extraction needs something the policy blocks; first suspect is WebAssembly (`'wasm-unsafe-eval'`) |
| `script-src` blocks an `eval` in the `errors-*.js` chunk | Reported violation; the app continues | A library probing whether it may generate code (probably Zod; it has a "jitless" setting) |
| `style-src` blocks one inline `<style>` element (`Notice-*.js` chunk) | Reported violation; styling may be missing in one component | A UI library injecting a style element; fix with a hash or by avoiding the injection |
### Other production headers

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
X-Frame-Options: DENY            # legacy; frame-ancestors is authoritative
```

**Release gate (Phase 9):**

- Headers are verified on the deployed preview URL with an automated test: a Playwright request checks every header.
- No CSP violations are reported during the full E2E suite run against the production build.
- Every header is reviewed against this document before launch.

## 4. Secure development practices

- Never log resume content, personal data or API keys. Production error reporting is opt-in and scrubs values.
- Never render user or uploaded content as raw HTML (`dangerouslySetInnerHTML` is not used). Any future exception requires DOMPurify and review.
- New dependencies need a stated reason (TECHNICAL_DECISIONS.md or the commit message), a licence check and an audit pass.
- Security-relevant changes update this document in the same commit.

## 5. Security review (Phase 8, milestone 2, 2026-12-02)

Scope: everything on the main line (Phases 1 to 6). The AI data flows are reviewed when Phase 7 resumes (it is on hold).

| Area | What was checked | Result | Evidence |
|---|---|---|---|
| Dependencies | `pnpm audit`, production and development | No known vulnerabilities | command output, 2026-12-02 |
| Dynamic code | `eval`, `new Function`, `dangerouslySetInnerHTML`, `innerHTML`, `document.write` in app source; `eval` / `new Function` in the production bundle | None found | source search; `apps/web/dist/assets/*.js` scan |
| Logging | `console.*` in app source (could leak resume text) | None | source search |
| Network | Every `fetch` / XHR / beacon / WebSocket in app and packages | One: the preview worker fetches the app's own 8 font files by fixed name; unknown names are refused | `renderWorker.ts` |
| Privacy (N7) | A full journey (create, personal details, preview, PDF and Word download, ATS read-back, Job match, import) | **No request leaves the app's origin** | `e2e/privacy-network.spec.ts` |
| Backup restore | Size caps (50 MB file, 1 MB per resume, 2 MB per photo), schema validation before any write, photo hashes recomputed | Sound. **Fixed:** photos were trusted to be the image type they claimed; a backup could store any data labelled PNG/JPEG. Photos must now start with a real PNG or JPEG signature, or they are skipped with a message | `backup.ts`; `dataAdmin.test.ts` (fails without the fix) |
| Resume import | 10 MB and 10-page limits, type from file bytes, refusals for .doc / scanned / damaged files, no HTML ever injected | Sound. **Fixed:** a Word file was fully decompressed before its size was checked, so a "zip bomb" (a few KB declaring a small size, expanding to gigabytes) could freeze the tab. Decompression now counts bytes and stops at 20 MB | `importSources.ts`; `importResume.test.ts` |
| Resume import, threads | Planned control: parse in a Web Worker with a timeout | **Open:** PDF text extraction runs in pdf.js's worker, but the Word reader and the importer run on the main thread. Moved to Phase 8 milestone 3 (performance target N4, "off the main thread") | — |
| Links in documents | Unsafe link targets (`javascript:`, relative, malformed) never become links | Covered by existing tests | `partials.test.ts` |
| Secrets | API keys only exist in Phase 7 (on hold). The `secrets` table (database version 2) is never in backups | Verified by test | `dbVersion.test.ts` |
| Photo upload | Planned control: JPEG/PNG only, re-encoded to strip metadata | **Not applicable yet:** there is no photo upload screen; photos only arrive through backups (now signature-checked) | — |
| Content Security Policy | Production CSP and headers | Phase 9 (mandatory), unchanged | §3 |
| Emergency copies (Phase 8 M4) | Unsaved edits written to `localStorage` when a page closes | Same device and origin as IndexedDB, so no new exposure; removed after the next save and by `Delete everything`; validated when read back; never written in temporary mode | `draftStore.ts`, `EditorPage.test.tsx`, `dataAdmin.test.ts` |
