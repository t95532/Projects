# Deployment: Cloudflare Pages

Phase 9 milestone 5. Production hosting is approved as Cloudflare Pages (owner, 2026-12-12). The build is prepared and
checked automatically. **Nothing is deployed to production until the owner approves it**, together with the final
brand and domain (docs/BRAND_DECISION.md). The GitHub Pages site remains the test site.

## What the build already provides

| Need | How | Checked by |
|---|---|---|
| Security headers on every response | `_headers`, generated at build time from `apps/web/securityHeaders.ts` (the same values `vite preview` sends to every browser test), plus `Strict-Transport-Security` | `tests/hosting.test.ts`, `pnpm check:release` |
| App addresses such as `/resumes` open the app | Cloudflare Pages serves `index.html` for unknown paths when the build has no top-level `404.html` | `pnpm check:release` |
| Updates reach people | Hashed files (`/assets/*`) are cached for a year; `sw.js` is always rechecked; pages are revalidated by Cloudflare's default | `tests/hosting.test.ts` |
| Works offline after the first visit | `sw.js` stores the app's own files (docs/SECURITY.md, offline section) | `e2e/offline.spec.ts`, `pnpm check:release` |
| Within Cloudflare's limits | 25 MiB a file, 20,000 files (today: about 80 files, 22.5 MiB including source maps) | `pnpm check:release` |

`pnpm check:release` runs in CI after every build of `main`. Run it locally after `pnpm build`.

## Recommended setup: deploy from GitHub Actions after all tests pass

Cloudflare can also build from the repository itself, but its build does not run the browser tests. Deploying from the
existing workflow publishes only a build that passed every check, as the GitHub Pages test site does today.

**Owner steps (one-time, about 15 minutes; free plan):**

1. Create or sign in to a Cloudflare account.
2. Workers & Pages → Create → Pages → **Direct Upload**. Name the project (for example the approved brand). Do not
   connect Git. The project gets a free `<project>.pages.dev` address.
3. My Profile → API Tokens → Create Token → custom token with **Account · Cloudflare Pages · Edit** only, for this
   account. Copy it once.
4. In GitHub: repository → Settings → Secrets and variables → Actions → add `CLOUDFLARE_API_TOKEN` (the token) and
   `CLOUDFLARE_ACCOUNT_ID` (shown on the Cloudflare dashboard's right side). Never paste either into chat or a file.
5. Tell Claude the project name. Claude adds a deploy job that runs after the existing checks and browser tests:
   `pnpm build`, `pnpm check:release`, then `wrangler pages deploy apps/web/dist --project-name <name>`.

**Custom domain (later, after brand and domain approval):** Cloudflare Pages project → Custom domains. Note that
`Strict-Transport-Security` includes subdomains: every subdomain of that domain must then be served over HTTPS.

## After each production deployment

Run these against the live address (they are also in docs/MANUAL_RELEASE_CHECKLIST.md):

1. `curl -sI https://<address>/` shows every header in `_headers`, including `Content-Security-Policy` and
   `Strict-Transport-Security`; `curl -sI https://<address>/assets/<any file>` shows the one-year `Cache-Control`.
2. Open `https://<address>/resumes` directly: the app opens, not an error page.
3. Open the app once, switch the network off, reload: it still opens and makes a PDF.
4. Browser console on the live site: no security policy errors during a full journey.

## Decisions still open (owner)

- Final brand, production domain and its clearance (BRAND_DECISION.md).
- Approval of the production deployment itself.
- Source maps: they are published with the build (useful for diagnosing problems; the code is public in this
  repository anyway). They can be left out of production if preferred.
