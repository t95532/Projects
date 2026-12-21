# JD-02 review · 21 December 2026

## Saved resume matching · 2026-12-21 19:53:13 IST

**High severity for Careers.** On the [previous build](https://github.com/t95532/Projects/commit/bdb3bc08f1734bd8fd623a64a6120dde32a0b13f), a synthetic resume with only a Data Scientist headline and no target role left the same 565 jobs on screen. Junior DevOps Engineer stayed first, even after Search Jobs. The selector read target-role metadata only and an earlier manual query took priority.

- The [resume reader](../../apps/web/src/features/jobs/resumeSearch.ts) uses the selected document on this device. The [matcher](../../apps/web/src/features/jobs/jobSearch.ts) requires evidence for the selected title before applying a skill boost. For a resume containing only skills, it requires a shared skill. Generic search by company remains available with the resume option off.
- Local Pages replay with a refreshed 566-opening sample returned 52 matches for Data Scientist, with a Data Scientist title first. On a 360 px viewport a name-only resume showed guidance. Adding Python, SQL, TensorFlow and Machine Learning in a second tab produced 220 skill matches. A work title of Data Scientist narrowed this to 52. Changing the headline to Data Analyst returned 32. A Recruiter override returned 17 with Senior Healthcare Recruiter first. Restoring the role returned 32 and clearing all filters restored 566. No external browser requests or page errors were observed. Counts vary by snapshot.
- Formatting, lint, app and test type checks and 19 job unit tests passed. The initial Chromium run passed 11 of 12 cases. One mobile case timed out during the tab switch under concurrent builds. The [saved resume test](../../e2e/jobs.spec.ts) passed separately on desktop and mobile, including two resumes, immediate results, shared skills, restore, Recommended, layout, and automated accessibility checks. No timeout or release gate was relaxed.
- The [Pages workflow](https://github.com/t95532/Projects/actions/workflows/applymate.yml) records the full browser matrix and publication. Manual acceptance still needs the owner's relevance review against representative resumes and current postings. Matching is rule-based and limited to the available remote India sample. No application was sent.

## Search relevance correction · 2026-12-21 13:27:06 IST

The public page at [0f6b52c](https://github.com/t95532/Projects/commit/0f6b52c071d14387c5e1abee698679440f6cf322) returned 14 matches for “Data” but none for “Data Scientist” or a longer description mentioning Python, SQL and machine learning. Its sample lacked titles, every word was mandatory and date ordering took priority. The provider's targeted India search contained real titles.

- The [adapter](../../apps/web/scripts/job-discovery/himalayas.ts) combines recency with fixed role searches. The same expiry, India, URL identity, no-credential and failure controls apply. Cap collection at 30 sequential requests, 90 seconds and 600 unique jobs. Stop on the first unavailable page, including a rate limit. Public listings change on each successful refresh.
- The version 2 file is `jobs/openings-v2.json`. The old file stays limited to 200 rows without extra skill labels so older open tabs can still read it. Neither file enters the offline cache or the repository.
- The [local matcher](../../apps/web/src/features/jobs/jobSearch.ts) handles aliases, whole words, recognizable role phrases and skill overlap. Source category matches and related roles have distinct labels. The title filter hides alternatives. A city with no hits offers an explicit way to remove just that location. Experience is still a separate filter. No text from the user goes to the provider.
- The local Pages build collected 566 active jobs across 349 employers at 13:21:49 IST. “Data Scientist” gave 28 title hits, 18 related roles and five category matches. The longer query also surfaced a data scientist first. Regression tests exclude unrelated water science, distinguish Java from JavaScript and SQL from NoSQL, cover the pasted-description control, and verify local filtering without sending query text.
- Local checks passed lint, formatting, app and browser test type checks, 13 job unit tests and 10 desktop/mobile Chromium checks. Keep the [Pages workflow](https://github.com/t95532/Projects/actions/workflows/applymate.yml) and downstream posting checks as separate evidence. The results are search suggestions, not qualification scores or applications.

## Initial Himalayas pilot for GitHub Pages

The owner requested current listings and approved a daily Pages refresh. The [API](https://himalayas.app/api) permits anonymous search and [section 113](https://himalayas.app/terms) covers display in our own app, attribution, cache and expiry. See [operating limits](README.md). The earlier decision below still applies to the unapproved providers. General release and broader JD-02 acceptance remain open.

- The [adapter](../../apps/web/scripts/job-discovery/himalayas.ts) accepts only India-eligible records, valid timestamps, plain text and an unchanged HTTPS Himalayas posting route matching the source ID. It deduplicates by posting path. No logos, HTML, applicant information or full API payloads are stored. Per-page limits are 20 records, 2 MB and 12 seconds with a one-minute overall deadline.
- The local Pages build on 2026-12-21 at 12:53:58 IST completed all eight queries. It produced 107 distinct openings from 76 employers, 59,932 bytes. Records were unexpired at validation. The UI loaded eight at a time and found 14 matches for “data”. Counts change with each build.
- Nine direct automated job-page requests received HTTP 403. A separate web check opened the [Miratech example](https://himalayas.app/companies/miratech/jobs/junior-devops-engineer?utm_source=api) and other postings. A valid provider ID does not establish that a person can still apply. Confirm a sample on actual phones and desktops before production. No challenge bypass or test application.
- Local verification passed eight job unit tests, eight desktop and mobile Chromium tests including accessibility and privacy, and a real-data browser check across 320, 390, 768 and 1280 px. Reconnect restored the list. No offsite requests were seen while filtering.
- To reproduce, run `pnpm exec vitest run --project web src/features/jobs/` and `pnpm exec playwright test e2e/jobs.spec.ts` from Resume Maker. Browser tests intercept external navigation and use synthetic job data. Only the Pages production build uses the public feed. Check the post-deploy clock and new listings on Pages before accepting the release.

## Historical review · 14 December 2026

**Decision: hold live acquisition and catalog integration.** The separately approved [career directory](CAREER_LINKS.md) uses fixed links only. The owner accepted the JD-01 automated development baseline and authorized JD-02 subject to the [zero-cost roadmap](DEVELOPMENT_ROADMAP.md). The offline portion is testable. No source has passed the commercial permission and no-fee checks. This is an interim finding. JD-02 acceptance, JD-03, manual UAT and public release remain open.

## Evidence and limits

The [screening file](JD02_SOURCE_SCREENING.csv) records 28 distinct candidates. It uses the 25 India-search entries in the [original registry](EMPLOYERS.csv) plus three provider leads. Terms links are starting points. General corporate terms, privacy notices and regional documents do not necessarily cover a particular recruiting system. Empty terms cells mean that no applicable document was established. The file cannot enable collection.

| Evidence | Result |
|---|---|
| India-localized search or careers entry, provider board unconfirmed | 25 |
| Provider URL supported by an indexed page, employer association pending | 2 |
| Official employer page linking to the named board | 1 |
| Full permission including static redistribution, retention and no-fee terms | 0 |
| Live job API calls, automated listing collection, forms submitted | 0 |
| Current India job count, verified application links, missing fields, duplicates, closure rate | Unmeasured. No authorized response was collected. |

### Candidate decisions

- **Keyloop / Lever** is the first permission inquiry candidate. [Keyloop careers](https://keyloop.com/careers) explicitly links to the keyloop board. The [Hyderabad results](https://jobs.lever.co/keyloop?location=India+%28Hyderabad%29) were previously indexed. A direct web review of that filtered page was inconclusive. [Keyloop website terms](https://keyloop.com/terms-of-use) require consent for commercial use of the website. That statement does not independently settle the separate Lever feed licence. [Lever documentation](https://github.com/lever/postings-api) allows third-party scraping of published postings, but no evidence established the entire proposed commercial download, retention, attribution and zero-fee arrangement. Do not collect.
- **KRAFTON India / Greenhouse** has an [employer careers page](https://krafton.in/jobs/) and [indexed board](https://job-boards.greenhouse.io/kraftonindia). Confirm the board token with the operator. The [Job Board API](https://docs.greenhouse.io/job-board.html) allows unauthenticated GET. The [customer agreement](https://www.greenhouse.com/master-subscription-agreement) mentions contractual limits and fees. No commercial grant or no-charge assurance for this use was established.
- **Ema / Ashby** has a [careers page](https://www.ema.ai/careers) and an [indexed Bengaluru example](https://jobs.ashbyhq.com/ema/eb62df31-0370-447f-8cc6-707e79cbc9fa). Reconfirm the board association. [Ashby documentation](https://developers.ashbyhq.com/docs/public-job-posting-api) describes employer careers use. Exclude unlisted jobs. The earlier JSON observation remains unverified. No redistribution licence was established.
- Other examples include [IKEA careers terms](https://jobs.ikea.com/en/terms) limiting usage to personal, noncommercial purposes and [IBM web terms](https://www.ibm.com/legal/terms) restricting general web content. Seek separate applicable employer-feed grants. The absence of a verified grant is not a finding that every provider prohibits every use.

No registrations, trials, billing configuration, credentials, scheduled tasks, external messages or deployments were initiated. Research used public documentation and career pages. No new infrastructure or job API charges were incurred. The historical Actions timing estimate in the [plan](JD02_IMPLEMENTATION_PLAN.md) is not account-wide billing evidence. Hard zero-spend stops are unverified. No hosted sync is eligible. Keep GitHub Pages as the existing test host, defer Cloudflare migration and leave repository visibility unchanged.

## Local verification

Local regression on the affda0e workspace recorded 1,887 passes, 66 skips and zero failures. All 35 synthetic catalog tests passed. Throttled LCP and typing p95 missed product targets despite passing regression guards. No live source qualified. JD-02 acceptance and JD-03 remain pending. See the [development log](DEVELOPMENT_LOG.md) for the test matrix and measurements.

## Isolated implementation

[prepareCatalog](../../apps/web/scripts/job-discovery/catalog.ts) is a provider-neutral TypeScript function, outside the app's browser import graph. It uses the project's existing Zod dependency. It accepts a **normalized** JSON string, an independent board review, independent destination evidence and an explicit clock. It returns an in-memory versioned review object with screening counts. It does not fetch, save or publish data.

1. Validate explicit permission fields, zero cost, no billing requirement, scope, validity period and maximum age. The reviewed policy cannot be embedded in the untrusted snapshot. No real board approvals ship with the code.
2. Reject malformed or partial input, extra fields, unsafe text, scope mismatch, stale or future retrieval, conflicting IDs, over 2 MiB or over 1,000 rows. The size check bounds offline parsing. Network streaming limits would still be required.
3. Remove closed, expired, unlisted and non-India records. Keep ambiguous remote eligibility separate. Deduplicate identical IDs and exact normalized destinations. Keep publication and update times distinct. Omit unknown optional facts.
4. Require a matching independently supplied check per ID, URL, board and verification window. Enforce the configured HTTPS host list and distinguish a posting from a form. Expire the complete snapshot at the earliest retained job expiry, freshness limit or permission deadline.

**Trust boundary.** A schema can enforce the presence of a policy and receipt but cannot prove that a licence was granted, that a URL resolves publicly or that a vacancy is genuine. Only trusted operator records can supply those inputs. An approved adapter must independently verify geography, identities, redirect hops, public connection addresses, rate limits, request deadlines, content type and job status before any real input. No scraper, network adapter or production trust path was added. No credentials, profile or resume fields are supported. No new public asset exists.

### Reproduce offline

From the Resume Maker workspace with the existing dependencies installed, run:

    pnpm exec vitest run tests/job-discovery/catalog.test.ts
    pnpm check
    pnpm check:bundle

The [35 synthetic cases](../../tests/job-discovery/catalog.test.ts) use reserved example domains. They exercise cost, permissions, expiry, malformed input, size limits, links, geography, missing information, closed records, duplicates and no-fetch behavior. The browser matrix continues to exercise the disconnected JD-01 page. These checks do not demonstrate any live provider behavior. See [dated test evidence](DEVELOPMENT_LOG.md).

### Next gated decision

Obtain applicable evidence from one employer and provider covering reads, automated link validation, the exact fields, public commercial display and full-file redistribution, cache duration, removal, attribution, request limits, expiration and zero fees including no employer overages. The [earlier inquiry draft](JD02A_REVIEW.md) can be adapted if outreach is authorized. No inquiry was sent.

Only after source clearance, run one bounded probe using the [approved checklist](DEVELOPMENT_ROADMAP.md). Preserve the actual timestamp, HTTP result, byte count, denominators, identity checks, closed links and uncertainty. If permitted, review a local pilot artifact and withdrawal procedure before integrating with JobsPage or JobResults. Never publish an employer response to Git or the test host by default. Retain the existing disconnected state on failure. Reverting the isolated changes requires no storage migration.
