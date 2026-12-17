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
| Third-party code at runtime | No CDNs, web fonts or trackers. All app assets are self-hosted. **One exception (owner decision 2026-12-17):** the Cloudflare Pages site counts visits with Cloudflare Web Analytics (no cookies, does not identify visitors). Only that build loads its script, from `static.cloudflareinsights.com`, and reports to `cloudflareinsights.com`; its policy allows exactly those two addresses. Reports contain the page address (the app puts nothing a person types into addresses), referrer, timings and browser details, never resume content. Every browser test and the GitHub Pages test site run without it. | `apps/web/visitCounting.ts`, `securityHeaders.ts`, `tests/hosting.test.ts`, `pnpm check:release` |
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
| 9 | Production CSP and security headers (§3, in place 2026-12-07); optional, consent-based error reporting with all user values scrubbed. |

## 3. Production Content Security Policy and headers (Phase 9 milestone 1, in place 2026-12-07)

The single source is `apps/web/securityHeaders.ts`. The development server does not use it (hot reload needs inline scripts); everything else does:

- **Browser tests:** `vite preview` serves the production build with these headers, so every browser test runs under the real policy. The shared fixture `e2e/fixtures.ts` fails any test during which the browser reports a violation (the page's `securitypolicyviolation` event and the browser's own console message, which also covers workers). Proven by removing one allowance: the tests failed and named the blocked style and its file.
- **Header check:** `e2e/security-headers.spec.ts` checks every header on the page, a deep link, an unknown address, a script and a worker file.
- **GitHub Pages test site:** Pages cannot send headers, so the deploy build (`APPLYMATE_CSP_META=1`) puts the same policy into the page as the first element of `<head>`, without `frame-ancestors` (browsers ignore it in a meta tag). Checked in a Pages-like setup (files only, 404 fallback): preview and "Check now" work, no violations.
- **Production (Cloudflare Pages, milestone 5):** the same values as real headers, plus `Strict-Transport-Security`: the build writes them to `_headers` from securityHeaders.ts, and `tests/hosting.test.ts` and `pnpm check:release` confirm the file says exactly that (DEPLOYMENT.md).

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self' 'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o=';
  img-src 'self' data: blob:;
  font-src 'self';
  worker-src 'self';
  connect-src 'self';
  object-src 'none';
  base-uri 'none';
  form-action 'self';
  frame-ancestors 'none';
  require-trusted-types-for 'script';
  trusted-types default
```

### Allowances and decisions

| Directive | Allowance | Reason | Status |
|---|---|---|---|
| `script-src 'self'` | None: no `'unsafe-inline'`, no `'unsafe-eval'` | Zod tried `new Function('')` once to test whether it may generate code; browsers report that even though Zod catches it. Zod now runs with `jitless` (`packages/resume-schema/src/schema.ts`), so it never tries | Done |
| `style-src` hash | One fixed `<style>` element | React Aria's `usePress` adds `@layer { [data-react-aria-pressable] { touch-action: pan-x pan-y pinch-zoom; } }` (id `react-aria-pressable-style`) so that scrolling on iPhones still cancels a press. Without the hash the rule was blocked. Hash measured from the element's text in Chromium, WebKit and Firefox (identical). If a React Aria update changes the text, the browser tests fail | Done; recheck on React Aria updates |
| `style-src` | No `'unsafe-inline'` | React and React Aria set other styles through `element.style`, which the policy does not block. Verified on the production build | Done |
| `img-src data: blob:` | Data and blob URLs | Resume photos (re-encoded on the device) | Required |
| `worker-src 'self'` | Same-origin workers only | Render, import and backup workers and pdf.js's worker are files of the app. `blob:` is not needed (verified): removed | Done |
| `connect-src 'self'` | Nothing outside the app | Phase 7 (AI) is on hold. The local AI entries (`http://localhost:11434`, `:1234`) and an HTTPS allowlist are added only when Phase 7 ships; the allowlist-or-`https:` decision is still open for Phase 7 | Open for Phase 7 |
| Trusted Types | `require-trusted-types-for 'script'`, `trusted-types default` | The only dangerous-API use is starting the app's own workers. A "default" policy (`src/app/trustedTypes.ts`, installed first in `main.tsx`) approves a script URL only when it is one of the app's own `.js`/`.mjs` files under its address; HTML and script strings are never approved. Enforced in Chromium-based browsers; others ignore it | Done |
| `upgrade-insecure-requests` | Left out | Every resource is same-origin, so it would change nothing; HTTPS is enforced by the host and HSTS | Decided |

### The 2026-12-03 probe findings

| Finding (2026-12-03) | Result (2026-12-07) |
|---|---|
| `eval` reported in the `errors-*.js` chunk | Cause confirmed through the source map: Zod's code-generation probe. Fixed with `jitless`; no longer reported |
| Inline `<style>` blocked in the `Notice-*.js` chunk | Cause confirmed through the source map: React Aria `usePress`. Fixed with the hash |
| "Check now" and resume import failed under the policy | **Not reproduced, cause not established.** Under the policy both work in Chromium, WebKit and Firefox, with the legacy and with the modern pdf.js build, and with `upgrade-insecure-requests` added. The 2026-12-03 probe used a home-made test server that had already caused false failures; that is the likeliest explanation but is not proven. The ATS and import browser tests now run under the policy on every run, so a real recurrence would fail them |

### Other production headers

```
Strict-Transport-Security: max-age=63072000; includeSubDomains   # by the host, HTTPS only
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
X-Frame-Options: DENY            # legacy; frame-ancestors is authoritative
```

`preload` was dropped from HSTS: joining the browsers' preload list is a separate, hard-to-undo decision for the owner once the domain is chosen. `interest-cohort` was dropped from Permissions-Policy: browsers no longer recognise it and log a warning.

**Release gate:**

- Every browser test runs under the policy and fails on a violation (in place).
- The header test checks every header on the served build (in place); on the live site, the owner checks them by hand (MANUAL_RELEASE_CHECKLIST.md §7).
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

## Offline service worker (Phase 9 milestone 5)

- The service worker (apps/web/src/offline/serviceWorker.ts, built to sw.js) is one of the app's own files: allowed by `worker-src 'self'` and, under Trusted Types, by the default policy that approves only the app's own .js files. No policy change was needed.
- It stores only the app's built files and answers only same-origin GET requests inside the app's address; other websites and non-GET requests pass through untouched. Nothing a person types, uploads or downloads enters its store (checked by e2e/offline.spec.ts).
- Stored responses keep their original headers, so the security headers apply offline as online; on the GitHub Pages test site the policy is inside the page, which is stored too.
- The first-visit intro video (`intro/intro.webm`, 2026-12-17) is an app file under `default-src 'self'` (no policy change, no outside video host) and is left out of the offline store. Its "seen" flag is the only value it keeps, in localStorage, and "Delete everything" removes it.
- “Delete everything” does not remove the stored program files: they hold no personal data, and clearing the browser's site data removes them.
