# Deployment: Cloudflare

Phase 9 milestone 5. Production hosting is approved as Cloudflare (owner, 2026-12-12). The owner created the Cloudflare
account and a Worker, `wispy-truth-2d04`, on 2026-12-16 by uploading a build; its test address is its
`workers.dev` address (kept out of these docs: it contains the account's subdomain). The app is served by Cloudflare **Workers static assets**: no server
code, only the built files. **The public production launch, a custom domain and the final brand still need the owner's
approval** (docs/BRAND_DECISION.md). The GitHub Pages site remains a test site too.

## What the build provides

| Need | How | Checked by |
|---|---|---|
| Security headers on every response | `_headers`, generated at build time from `apps/web/securityHeaders.ts` (the values every browser test runs under), plus `Strict-Transport-Security` | `tests/hosting.test.ts`, `pnpm check:release`; on the live Worker 2026-12-16 |
| App addresses such as `/resumes` open the app | `wrangler.jsonc`: `not_found_handling: single-page-application`. A drag-and-drop upload in the dashboard does not set it, so deploy with the configuration | after the first configured deploy |
| Updates reach people | Hashed files (`/assets/*`) cached for a year; `sw.js` always rechecked; pages revalidated | `tests/hosting.test.ts`; on the live Worker 2026-12-16 |
| Works offline after the first visit | `sw.js` stores the app's own files; the app page under `/`, because Cloudflare redirects `/index.html` to `/` and browsers refuse a redirected page | `e2e/offline.spec.ts`, `pnpm check:release`, a local server that redirects like Cloudflare |
| Within Cloudflare's limits | 25 MiB a file, 20,000 files (today about 80 files, 22.5 MiB including source maps) | `pnpm check:release` |

## How it is deployed

The workflow's **Publish to Cloudflare** job runs after the checks and browser tests pass, like the GitHub Pages job:
`pnpm build`, `pnpm check:release`, then `wrangler deploy`, which uploads `apps/web/dist` to the Worker named in
`wrangler.jsonc`. Until both secrets below exist, the job only prints a note and publishes nothing.

**Owner steps (one-time):**

1. Cloudflare → My Profile → API Tokens → Create Token → **Edit Cloudflare Workers** template (or a custom token with
   **Account · Workers Scripts · Edit**), limited to this account. Copy it once.
2. Account ID: Workers & Pages overview, right side.
3. GitHub → repository → Settings → Secrets and variables → Actions: add `CLOUDFLARE_API_TOKEN` and
   `CLOUDFLARE_ACCOUNT_ID`. Never paste either into chat or a file.
4. The next push to `main` that passes every test publishes to the Worker.

**Renaming the Worker** (for example to the approved brand): rename it in the dashboard and change `name` in
`wrangler.jsonc` in the same change. **Custom domain** (after approval): Worker → Settings → Domains & Routes. Note that
`Strict-Transport-Security` includes subdomains: every subdomain of that domain must then be served over HTTPS.

**Rollback:** Worker → Deployments → choose an earlier version → Deploy. Then fix forward through the workflow.

## After each deployment

1. `curl -sI https://<address>/` shows every header in `_headers`; `curl -sI https://<address>/assets/<file>` shows the
   one-year `Cache-Control`.
2. `https://<address>/resumes` opened directly shows the app.
3. Open the app once, switch the network off, open `/resumes` and reload: the app opens and makes a PDF.
4. Browser console during a full journey: no security policy errors.

## Decisions still open (owner)

- Final brand, production domain and its clearance (BRAND_DECISION.md); approval of the production launch.
- Source maps: published with the build (the code is public in this repository anyway); can be left out if preferred.
