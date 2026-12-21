# JD-02 review · 21 December 2026

## Himalayas pilot for GitHub Pages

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
