# Deployment · GitHub Pages and the Cloudflare checkpoint

**2026-12-30 22:37:37 IST (UTC+05:30)** · 🟠 Claude

**Current checkpoint (30 Dec 2026).** With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/52797986977) promoted [4283da3](https://github.com/t95532/Projects/commit/4283da3d43dd0f689a86558f858c2551f23d9a4b) (warning for characters the PDF cannot show, and a Help entry about it; ApplyMate [run 52583890924](https://github.com/t95532/Projects/actions/runs/52583890924) passed on every browser) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was the 0d101f3 checkpoint. That deployment is the **rollback target**: in Pages → Deployments, the entry for commit 0d101f3.

- **Careers.** The same 567-opening snapshot as GitHub Pages (feed timestamp 2026-12-29 23:56:20 IST), outside the offline cache. Without another approved update, the app hides it after seven days: **2027-01-05 23:56 IST**.
- **Checked live afterwards:** the feed is byte-identical to GitHub Pages; the main pages return 200; the security headers are present; in Chromium and phone WebKit the warning appears for Hindi text and goes away when it is replaced, and the Help entry shows.
- **One stalled visit:** within minutes of the publish, one phone WebKit visit (Playwright on Windows) did not finish opening `/resumes` in 15 s; 64 of 64 later visits did (28 in WebKit, longest 2.4 s). Three of the last four releases had one early miss of some kind. Cause not established.
- The one-time workflow was removed after the release. Normal publishing remains GitHub Pages only; further Cloudflare updates need owner confirmation.

### Previous checkpoint (29 Dec 2026, 23:47 IST)

**2026-12-29 23:47:09 IST (UTC+05:30)** · 🟠 Claude

With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/52583576732) promoted [0d101f3](https://github.com/t95532/Projects/commit/0d101f35a1b730e24155cbac5db28ac2f496b17e) (screen readers announce the results of "Check now", "Check my files for…" and Job match; ApplyMate [run 52580926041](https://github.com/t95532/Projects/actions/runs/52580926041) passed on every browser) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was the 0a930ac checkpoint. That deployment is the **rollback target**: in Pages → Deployments, the entry for commit 0a930ac.

- **Careers.** The same 567-opening snapshot as GitHub Pages (feed timestamp 2026-12-29 23:39:30 IST), outside the offline cache. Without another approved update, the app would have hidden it after seven days (2027-01-05 23:39 IST); superseded by the 4283da3 snapshot.
- **Checked live afterwards:** the feed is byte-identical to GitHub Pages; the main pages return 200; the security headers are present; the read-back and job match announcements work in Chromium and phone WebKit (4 of 4 visits, no early miss this time).
- The one-time workflow was removed after the release. Normal publishing remains GitHub Pages only; further Cloudflare updates need owner confirmation.

### Previous checkpoint (29 Dec 2026, late night)

**2026-12-29 23:30:57 IST (UTC+05:30)** · 🟠 Claude

With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/52580288136) promoted [0a930ac](https://github.com/t95532/Projects/commit/0a930aca74350804eb730c4d145f61e81a62b15c) (the Privacy page says that the hosting company sees IP addresses; ApplyMate [run 52577576485](https://github.com/t95532/Projects/actions/runs/52577576485) passed on every browser) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was the 341e790 checkpoint. That deployment is the **rollback target**: in Pages → Deployments, the entry for commit 341e790.

- **Careers.** The same 567-opening snapshot as GitHub Pages (feed timestamp 2026-12-29 23:25:12 IST), outside the offline cache. Without another approved update, the app would have hidden it after seven days (2027-01-05 23:25 IST); superseded by the 0d101f3 snapshot.
- **Checked live afterwards:** the feed is byte-identical to GitHub Pages; the main pages return 200; the security headers are present; the new Privacy text shows. One of the first six visits, within minutes of the publish, did not show it; 156 of 156 later visits did (Chromium and phone WebKit). The 341e790 release had one early miss too. Probably the previous version still being served for a moment; not proven.
- The one-time workflow was removed after the release. Normal publishing remains GitHub Pages only; further Cloudflare updates need owner confirmation.

### Previous checkpoint (29 Dec 2026, night)

**2026-12-29 22:10:00 IST (UTC+05:30)** · 🟠 Claude

With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/52565577023) promoted [341e790](https://github.com/t95532/Projects/commit/341e790db4b9ca92650845c2875bd3b4f5f8e0b2) (Help page with the user guide; ApplyMate [run 52561060497](https://github.com/t95532/Projects/actions/runs/52561060497) passed on every browser) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was the 309afec checkpoint (by its recorded commit). That deployment is the **rollback target**: in Pages → Deployments, the entry for commit 309afec.

- **Careers.** The same 568-opening snapshot as GitHub Pages (feed timestamp 2026-12-29 21:52:34 IST), outside the offline cache. Without another approved update, the app would have hidden it after seven days (2027-01-05 21:52 IST); superseded by the 0a930ac snapshot.
- **Checked live afterwards:** the feed is byte-identical to GitHub Pages; the Help link, page and a section jump work in Chromium; /help opened directly returns 200. In phone WebKit the Help link was not found on the first visit, shortly after the publish; the link was there on 9 of 9 later visits (phone and desktop). Cause not established.
- The one-time workflow was removed in the next commit. Normal publishing remains GitHub Pages only; further Cloudflare updates need owner confirmation.

### Previous checkpoint (29 Dec 2026, evening)

**2026-12-29 21:17:09 IST (UTC+05:30)** · 🟠 Claude

With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/52555754024) promoted [309afec](https://github.com/t95532/Projects/commit/309afec7a15b31e74c73ba10743dfc40e5d9da19) (Home no longer moves while it loads; ApplyMate [run 52462437456](https://github.com/t95532/Projects/actions/runs/52462437456) passed on every browser) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was the 1b94670 checkpoint (by its recorded commit). That deployment is the **rollback target**: in Pages → Deployments, the entry for commit 1b94670.

- **Careers.** The same 567-opening snapshot as GitHub Pages (feed timestamp 2026-12-29 15:20:50 IST), outside the offline cache. Without another approved update, the app would have hidden it after seven days (2027-01-05 15:20 IST); superseded by the 341e790 snapshot.
- **Checked live afterwards:** the feed is byte-identical to GitHub Pages; the fix is in the served page; direct links to resumes, profile, jobs and privacy return 200; the security headers are present; "Backup and restore" on Home reached the backup controls in 8 of 8 WebKit visits (phone and desktop).
- The one-time workflow was removed in the next commit.

### Previous checkpoint (29 Dec 2026, morning)

**2026-12-29 10:12:14 IST (UTC+05:30)** · 🟠 Claude

With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/52450503562) promoted [1b94670](https://github.com/t95532/Projects/commit/1b946706ac672563149e371694d9aaaad760365c) (same app code as a3e342a, refreshed Careers listings; ApplyMate [run 52270485033](https://github.com/t95532/Projects/actions/runs/52270485033) passed on every browser) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was the a3e342a checkpoint (by its recorded commit). That deployment is the **rollback target**: in Pages → Deployments, the entry for commit a3e342a.

- **Careers.** The same 570-opening snapshot as GitHub Pages (feed timestamp 2026-12-28 15:32:33 IST), outside the offline cache. Without another approved update, the app would have hidden it after seven days (2027-01-04 15:32 IST); superseded by the 309afec snapshot.
- **Checked live afterwards:** the feed is byte-identical to GitHub Pages; the home page, its scripts and styles, and direct links to resumes, profile, jobs and privacy return 200; the security headers are present. No browser journey was run.
- The one-time workflow was removed in the next commit.

### Previous checkpoint (23 Dec 2026, evening)

**2026-12-23 16:48:14 IST (UTC+05:30)** · 🟠 Claude

With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/51318556940) promoted [a3e342a](https://github.com/t95532/Projects/commit/a3e342a903f893835f37f207bfa392f42ef4c680) (hover magnifier, zoom scrolling fix; ApplyMate [run 51313965518](https://github.com/t95532/Projects/actions/runs/51313965518) passed on every browser) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was the fc63e98 checkpoint (by its recorded commit). That deployment is the **rollback target**: in Pages → Deployments, the entry for commit fc63e98.

- **Careers.** The same 570-opening snapshot as GitHub Pages (feed timestamp 2026-12-23 16:35:49 IST), outside the offline cache. Without another approved update, the app would have hidden it after seven days (2026-12-30 16:35 IST); superseded by the 1b94670 snapshot.
- **Checked live afterwards:** the feed (570 openings, same timestamp); "Magnify on hover" and the magnifier layer, the section tabs and the update banner are in the served files; the security policy header is present.
- The one-time workflow was removed in the next commit.

### Previous checkpoint (23 Dec 2026, afternoon)

**2026-12-23 16:03:47 IST (UTC+05:30)** · 🟠 Claude

With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/51308803370) promoted [fc63e98](https://github.com/t95532/Projects/commit/fc63e985c866615e183a26b29e507d876f491655) (update banner, sideways section tabs on phones, slow-device typing fix, per-attempt Pages upload; ApplyMate [run 51306658163](https://github.com/t95532/Projects/actions/runs/51306658163) passed on every browser) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was the cbfdf58 checkpoint (by its recorded commit, not its address). That deployment is the **rollback target**: in Pages → Deployments, the entry for commit cbfdf58. The new deployment is listed above it.

- **Careers.** The same 570-opening snapshot as GitHub Pages was validated and copied to `/jobs/openings-v2.json` outside the offline cache (feed timestamp 2026-12-23 15:51:41 IST). Without another approved update, the app would have hidden it after seven days (2026-12-30 15:51 IST); superseded by the a3e342a snapshot.
- **Checked live afterwards:** the feed (570 openings, same timestamp), the update banner text, the "Jump to section" tabs and the service worker's `skip-waiting` message are in the served files; the security policy header is unchanged.
- The one-time workflow was removed in the next commit.

### Previous checkpoint (22 Dec 2026)

**2026-12-22 00:21:41 IST (UTC+05:30)** · 🟠 Claude

 With owner approval, the [one-time publish job](https://github.com/t95532/Projects/actions/runs/50873193844) promoted [cbfdf58](https://github.com/t95532/Projects/commit/cbfdf5846b019da6a7cd3e7f6c3806077ce5579e) (Sections list from 1024 px, pinned actions; ApplyMate [run 50870690963](https://github.com/t95532/Projects/actions/runs/50870690963) passed) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). Before uploading it confirmed that the live deployment was [34976367](https://34976367.progressmiles.pages.dev/) (aa2b302). That deployment is the **rollback target**: select it in Pages → Deployments if needed. The new deployment's own address is listed there too.

- **Careers.** The same 565-opening snapshot as GitHub Pages was validated and copied to `/jobs/openings-v2.json` outside the offline cache (feed timestamp 2026-12-22 00:16:53 IST). Without another approved update, the app hides it after seven days: **2026-12-29 00:16 IST**.
- **Checked live afterwards:** new HTML and stylesheet (the 9.5 rem / 22 rem columns are present), security headers unchanged, one Web Analytics beacon; the 15-step journey passed on desktop Chromium, including offline reload; the Sections list shows from 1024 px and the compact menu below.
- The one-time workflow was removed in the next commit. Normal publishing remains GitHub Pages only; further Cloudflare updates need owner confirmation.

### Previous checkpoint (21 Dec 2026)

**2026-12-21 20:21:37 IST (UTC+05:30)** · ⚫ ChatGPT

On 21 December 2026 at 20:18:26 IST the [one-time publish job](https://github.com/t95532/Projects/actions/runs/50826115647) promoted [aa2b302](https://github.com/t95532/Projects/commit/aa2b302f959c247d993f81ef70ccc0966929f373) to [progressmiles.pages.dev](https://progressmiles.pages.dev/). The [deployment address](https://34976367.progressmiles.pages.dev/) identifies this version. It uses the root path, real response headers, offline assets and the existing Web Analytics setting. The one-time workflow checked the project and previous deployment before upload and was removed after verification.

- **Normal publishing.** Pushes, manual runs and daily refreshes still publish only to [GitHub Pages](https://t95532.github.io/Projects/) after the existing checks. Further Cloudflare updates require owner confirmation. Do not rerun historical dual-deployment workflows.
- **Rollback.** The previous Cloudflare deployment was [955f93e8](https://955f93e8.progressmiles.pages.dev/), built from [bee8307](https://github.com/t95532/Projects/commit/bee83076147f0dc8ba722d429d8c03bde454ccc7). Its service worker matched the live site before promotion. If rollback is requested, select that deployment in the existing Pages project and verify the main address. Keep the current GitHub Pages workflow. Avoid restoring historical workflows from a source archive.
- **Careers.** The root build excludes listings by default. After the application checks the publish job verified and copied the same 566-opening snapshot used by GitHub Pages to `/jobs/openings-v2.json` outside the offline cache. Feed timestamp 2026-12-21 20:09:02 IST. Expired records disappear individually. The app hides the entire snapshot after seven days (2026-12-28 20:09 IST) unless refreshed. Refresh listings reads the file on this host. No ongoing Cloudflare data sync was enabled.
- **Storage.** Saved resumes stay in the original browser and site. Use the backup and restore controls in Privacy to copy them between sites. Never clear site data as part of an upgrade.

## Historical Cloudflare configuration (inactive)

Phase 9 milestone 5. Production hosting is approved as Cloudflare (owner, 2026-12-12). On 2026-12-16 the owner first
uploaded a build as a Cloudflare Worker, then chose **Cloudflare Pages** instead (its address, `<project>.pages.dev`,
carries no account name) and deleted the Worker. The workflow created the Pages project and first deployed it on 2026-12-16: **https://progressmiles.pages.dev/** (test address; checked live: every header, direct /resumes, offline /resumes and /jobs, no security policy errors). **The public production launch, a custom domain and the final brand
still need the owner's approval** (docs/BRAND_DECISION.md). The GitHub Pages site remains a test site too.

## What the build provides

| Need | How | Checked by |
|---|---|---|
| Security headers on every response | `_headers`, generated at build time from `apps/web/securityHeaders.ts` (the values every browser test runs under), plus `Strict-Transport-Security` | `tests/hosting.test.ts`, `pnpm check:release`; seen arriving on Cloudflare 2026-12-16 |
| App addresses such as `/resumes` open the app | Cloudflare Pages serves `index.html` for unknown paths when the build has no top-level `404.html` | `pnpm check:release` |
| Updates reach people | Hashed files (`/assets/*`) cached for a year; `sw.js` always rechecked; pages revalidated by Cloudflare's default | `tests/hosting.test.ts` |
| Works offline after the first visit | `sw.js` stores the app's own files; the app page under `/`, because Cloudflare redirects `/index.html` to `/` and browsers refuse a redirected page | `e2e/offline.spec.ts`, `pnpm check:release`, a local server that redirects like Cloudflare |
| Within Cloudflare's limits | 25 MiB a file, 20,000 files (today about 80 files, 22.5 MiB including source maps) | `pnpm check:release` |

## Previous deployment process (inactive)

The old workflow's **Publish to Cloudflare Pages** job ran after the checks and browser tests pass, like the GitHub Pages
job: `pnpm build`, `pnpm check:release`, creates the Pages project if it does not exist yet, then
`wrangler pages deploy apps/web/dist` to the production branch of the project. Until the two secrets and the project-name variable exist, it only prints a note and publishes nothing.

**Owner steps (one-time, free plan):**

1. **Do not create the project in the dashboard.** Since November 2026 every main option on the Workers & Pages
   create screen (including "Upload your static files") makes a Worker on `workers.dev`; Pages is only behind the small
   "Continue to Pages" link (cloudflare/cloudflare-docs issue #35232). The workflow creates the Pages project itself
   on its first run (`wrangler pages project create <name> --production-branch main`), which can only make a Pages
   project. Choose the name now: lowercase letters, digits, dashes; the address is `<name>.pages.dev`.
2. My Profile → API Tokens → Create Token → custom token with **Account · Cloudflare Pages · Edit** only, for this
   account. Copy it once.
3. Account ID: Workers & Pages overview, right side.
4. GitHub → repository → Settings → Secrets and variables → Actions:
   - **Secrets** tab: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Never paste either into chat or a file.
   - **Variables** tab: `CLOUDFLARE_PAGES_PROJECT` = the project name from step 1.
5. The next push to `main` that passes every test publishes to the project.

**Visit counting (optional, free; owner decision 2026-12-17):** Cloudflare dashboard → **Analytics & Logs → Web
Analytics → Add a site** → enter the `pages.dev` address and choose the **manual** setup (JavaScript snippet), not the
automatic one, whose injected script the security policy would block. Copy only the `token` value from the snippet. GitHub
→ Settings → Secrets and variables → Actions → **Variables** tab: `CLOUDFLARE_ANALYTICS_TOKEN` = that token (a
variable, not a secret: it is visible in the page). The next deployment adds the counting script and allows its two
Cloudflare addresses in the policy; the Privacy page then says visits are counted. Empty the variable to turn it off.
Numbers appear under Web Analytics within minutes; ad blockers stop it, so real visits are somewhat higher.

**Custom domain** (after approval): Pages project → Custom domains. `Strict-Transport-Security` includes subdomains:
every subdomain of that domain must then be served over HTTPS.

**Rollback:** Pages project → Deployments → an earlier deployment → Rollback to this deployment. Then fix forward
through the workflow.

## After each deployment

1. `curl -sI https://<address>/` shows every header in `_headers`; `curl -sI https://<address>/assets/<file>` shows the
   one-year `Cache-Control`.
2. `https://<address>/resumes` opened directly shows the app.
3. Open the app once, switch the network off, open `/resumes` and reload: the app opens and makes a PDF.
4. Browser console during a full journey: no security policy errors.
5. With visit counting on: the page source has the `static.cloudflareinsights.com/beacon.min.js` script, the Privacy
   page answers "Do you count visitors?", and a visit appears under Web Analytics.

## Decisions still open (owner)

- Production domain and its clearance (the brand is final: ProgressMiles, BRAND_DECISION.md); approval of the production launch.
- Source maps: published with the build (the code is public in this repository anyway); can be left out if preferred.

## Verify upgrades with two tabs (M5-UAT-001)

Use two distinct builds on one local or staging origin and a disposable browser profile. Keep unrelated user data out of the test. A refresh can leave the old worker in control while another tab is open.

1. Serve A. Wait for the service worker to control the page. Create a synthetic resume, edit the name, wait for autosave and record the editor URL and current cache name.
2. Open a second tab on the same origin. Serve B with different asset hashes, request a worker update and wait for its **installed, waiting** state. Confirm both caches exist.
3. Go offline. In tab two open /profile and /resumes directly. Verify both screens render. In tab one download PDF and Word and confirm both files have content.
4. Reconnect and close tab two. B must still be waiting and the cache for A must still exist.
5. Close the editor and reopen its URL. Confirm B activates, A's cache disappears, the saved name remains and both routes still open. Repeat on a real phone with a backgrounded tab.
5a. **Reload banner (added 2026-12-22).** With B waiting, both open tabs show "A new version of ProgressMiles is ready" with a **Reload** button. Pressing it in one tab activates B at once and reloads only that tab; the other tab keeps the banner and is never reloaded without asking. Coming back to a tab also checks for a new version. Ctrl+Shift+R is no longer needed.
6. If this fails, capture browser version, failed asset URL and content type, build IDs and worker states. Keep resume contents out of logs. Never clear site data as a recovery step.
