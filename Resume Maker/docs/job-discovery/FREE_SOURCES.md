# Free, permitted job sources (JD-02) — idea and evidence

**Owner decision, 2026-12-14:** fetch job links only in ways that cost ₹0 and are permitted by each source's published terms, and refresh them automatically. Recorded by 🟠 Claude. **Status: idea only. No code for it is on GitHub**; a working prototype exists on the owner's computer and is not committed (see the end). Terms read 2026-12-14; recheck them before each new source goes live and once a quarter.

## How it would work

A scheduled job on GitHub fetches each enabled source once a day, checks every listing (safe link, plain text only, open to candidates in India), and publishes one file per source with the site (`apps/web/public/data/`). The app reads those files from its own site. No search, resume or personal detail ever reaches a job source, the security policy is unchanged, and nothing is passed to search engines or other job boards.

## Sources

| Source | Status | What the terms allow (quoted) | Obligations we follow | Limits |
| --- | --- | --- | --- | --- |
| **Remotive** public API (remote jobs) | **Proposed. Usable now** (no key). A local prototype showed the jobs on the Jobs page. Written confirmation of caching recommended (owner) | "API documentation and access is granted so that developers can share our jobs further." No commercial restriction stated. Caching not mentioned. | Link to the job's Remotive page and name Remotive as the source; do not pass jobs to "Jooble, Neuvoo, Google Jobs, LinkedIn Jobs"; no signup to see listings | "max. 4 times a day", "more than 2x per minute will be blocked". Listings are delayed 24 hours. **The public feed held only 12 jobs on 2026-12-14, 6 open to India** (all "Worldwide"). The full list is a paid private API |
| **Adzuna** API (covers India) | **Proposed, waiting on the owner:** free developer account, then Adzuna's written confirmation for a free app in India | Permitted uses include "Publishing Adzuna ad listings". "Any other use, including commercial analysis, resale of data, and sales prospecting or lead generation, requires our written agreement"; "for any use in a product or service that generates revenue or leads, a licence agreement is required" | Each listing labelled "Adzuna" (at least 116 × 23 px) linked to the local Adzuna site; key kept as a GitHub secret, never in the app | "The free tier is intended for evaluating the API"; limits are shown in the account. **Must be confirmed in writing before going live.** If ApplyMate ever earns revenue, a licence is needed |
| Careerjet API | **Not usable** | Its FAQ says storing job links and data is not allowed, nor commercial use | — | Also needs a fixed server address |
| Jooble API | **Not usable without written terms** | No public terms; set per partner | — | — |
| Company career boards (Greenhouse, Lever, Ashby, own sites) | **Links only** (`CareerDirectory.tsx`) | 0 of 28 screened allow republishing listings ([screening](JD02_SOURCE_SCREENING.csv)) | Plain links open in a new tab with no referrer | — |
| **Jobs the user adds** (link plus pasted ad) | Planned (saved jobs and applications) | Always permitted: the user's own data, kept on the device | Included in backups; never sent anywhere | — |

Sources: [Remotive API README](https://github.com/remotive-com/remote-jobs-api), [Adzuna API terms](https://developer.adzuna.com/docs/terms_of_service), [Careerjet FAQ](https://www.careerjet.com/faqs), [Jooble API documentation](https://help.jooble.org/en/support/solutions/articles/60001448238-rest-api-documentation).

## Owner actions

1. **Adzuna:** create a free developer account at developer.adzuna.com with your own email (one account per person or organisation). Then write to Adzuna to confirm that a free, non-revenue resume app may show India listings refreshed daily with their attribution. Store the keys as GitHub secrets `ADZUNA_APP_ID` and `ADZUNA_APP_KEY` (repository settings → Secrets and variables → Actions). Do not send them in chat or commit them.
2. **Remotive (optional, recommended):** email hello@remotive.com to confirm that a free app may keep one day's copy of the public feed, shown with their link and credit.
3. **Monetization:** any revenue (ads, paid plan) needs Adzuna's licence first.

## Prototype (local only, not committed)

Tried on 2026-12-14 to check the idea works; kept on the owner's computer, not on GitHub:

- A Remotive collector: one request, every job checked (https Remotive job page, plain text, open to India), the last good list kept on any failure. The live feed returned 12 jobs, 6 open to India.
- The Jobs page listing those jobs from the app's own site, with source credit and a "View and apply" link to each posting, and Role and Location search on the device. Jobs and privacy browser tests passed in all 7 projects.
- Two traps found for whoever builds it: (1) any Zod schema on a page must run with `z.config({ jitless: true })`, or the security policy reports a violation; (2) in Firefox, a `<section aria-labelledby>` for the list crashed the page when typing in Role after an axe scan; `aria-label` did not.

## Next steps (when approved)

1. A daily refresh on GitHub: one request a day, commits the checked list and starts the deploy.
2. The Jobs page listing, with "View and apply" (ApplyMate cannot apply for you; you apply on the employer's or source's site with the resume you downloaded).
3. "Add your own job": link plus pasted ad, match, resume download and application tracking, kept on the device.
4. Adzuna, once the owner's account and Adzuna's written confirmation exist.
