# Delivery gates

1. JD-01 · [Automated development UAT accepted](JD01_UAT.md) on 2026-12-14. Retain GitHub Pages testing. Cloudflare migration on hold. Manual UAT and public production release pending.
2. JD-02 · **Authorized within the ₹0 gates.** [Offline validation and source review](JD02_REVIEW.md) completed for the initial screen. [Employer links](CAREER_LINKS.md) authorized separately. No source cleared for ingestion. Stop before JD-03. [JD-02A feasibility review](JD02A_REVIEW.md) retained.
   - JD-02B · [Employer registry](EMPLOYER_REGISTRY.md) established. After permission, pilot one approved adapter with rate limits, failure handling and measured India coverage.
   - JD-02C · Review rights, costs and results before any live rollout.
   - 2026-12-14 10:54:46 IST (UTC+05:30) · Checkpoint. Three employer links available. [28 candidates screened](JD02_SOURCE_SCREENING.csv), zero approved feeds. Next gate is evidence of commercial reuse, cache and redistribution rights with verified zero fees for one source.
3. JD-03 · Validate duplicate identity, lifecycle, dates, ranking and facets against permitted data.
4. JD-04 · Validate local matching and explanations with reviewed examples.
5. JD-05 · Design saved jobs, confirmed transitions, migrations, backup and deletion.
6. JD-06 · Integrated security, performance, accessibility and cross-browser UAT before release review.


## JD-02 · Owner-directed zero-cost job discovery strategy (2026-12-14)

This is the Codex implementation handoff. The owner requests this strategy be documented. Conditional GO for isolated feasibility work after existing JD-01 gates and explicit execution approval; this documentation does not waive UAT, authorize production traffic, deployment, paid services, or change repository visibility. Preserve JD-03 through JD-06 scope.

### Non-negotiable constraints

- Target INR 0 recurring and incremental infrastructure/API expenditure. No paid APIs, trials, credit-based services, payment-method-dependent services, billable LLMs, automatic upgrades or overages. Verify account-level hard spending controls before enabling any quota-limited automation; if zero spend cannot be guaranteed, keep collection manual/local and retain the last valid catalog. Do not change repository visibility.
- Use only documented public employer endpoints with verified commercial display/cache/redistribution permission and attribution/retention terms. Public access alone is not permission. No unauthorized LinkedIn/Naukri scraping or fabricated listings/URLs. No provider receives resume data or user search queries.
- Preserve current CSP, privacy, accessibility, CI/security checks, release gates and existing functionality. Do not weaken tests or add secrets to frontend.

### Source candidates and evidence

Greenhouse (https://docs.greenhouse.io/job-board.html), Lever (https://github.com/lever/postings-api), Ashby (https://developers.ashbyhq.com/docs/public-job-posting-api) and explicitly authorized employer feeds. Public read endpoints are documented; pricing/terms, rate limits, India coverage and actual employer permission remain to be verified. Earlier review reported an Ashby JSON response but no reproducible probe log is committed; independently reproduce all probes. Greenhouse/Lever live retrieval was inconclusive. Do not claim any source is production approved.

### Proposed architecture

Prefer existing Node/TypeScript/pnpm stack; no additional Python runtime or paid backend. Maintain reviewed employer registry (provider, board identifier, employer, trusted hosts, permission evidence, attribution, limits). Pilot one approved adapter first; target 25–50 candidate employers across India for feasibility research, not a guaranteed inventory. Collect permitted public inventory independently of users, normalize to existing Job display model, validate bounded responses, deduplicate provider IDs/canonical URLs, sanitize descriptions to plain text, distinguish publication/update/retrieval timestamps, preserve unknown fields, handle closures and stale data. Generate versioned static JSON catalog with freshness/source metadata; client-side search/filtering via existing JobsPage and JobResults. Keep resume matching local using existing ATS engine in JD-04; saved jobs/application tracking remain JD-05.

Use provider-returned absolute_url (Greenhouse), applyUrl/hostedUrl (Lever), applyUrl/jobUrl (Ashby), never guess links. Trusted host allowlist must be independent of feed values; verify individual destinations and redirects, HTTPS, no credentials, block private/local network destinations during validation, bound redirects/timeouts/response sizes. Do not imply a job detail link is a direct form or that opening a link submits an application.

Prefer manual local collection first; proposed 12-hour GitHub Actions synchronization only after measured runtime, storage, bandwidth and hard zero-spend controls are approved. Use least privilege, concurrency limits, Retry-After/backoff, request caps, atomic publication, last-known-good catalog, explicit stale/partial failure status. No per-user external API calls, no new paid database. Verify existing deployment can serve catalog without relaxing CSP or release gates.

### JD-02 execution checklist

1. Confirm JD-01 corrective actions/UAT and owner execution approval; inspect current branch and baseline.
2. Research 25–50 candidate employers, verify board IDs, permission/terms and India eligibility; select one permitted adapter for pilot.
3. Run bounded live probes and record timestamp, HTTP status, counts of India-eligible jobs, role coverage, missing fields, duplicates, valid individual links and closure signals. Record failures honestly; no fabricated data.
4. Implement isolated typed adapter and catalog generation with fixtures, schema validation, safe URLs, sanitization, rate limits, failure handling and reproducible tests. Preserve JD-03 ownership of full lifecycle/ranking validation.
5. Integrate catalog into existing JobsPage/JobResults only after pilot review; support optional role/location/experience filters, loading/empty/error/stale states and verified Apply Now links. Unknown experience must not be invented.
6. Measure free-tier usage including existing CI consumption; document hard zero-spend configuration or retain manual-only operation. Do not enable scheduler without approval.
7. Run existing checks and targeted security, privacy, accessibility, browser and regression tests; report results, blockers, evidence, changed files and rollback plan. Stop for owner review before production rollout or expansion.

Acceptance: real permitted India-eligible listings with verified job-specific links, reproducible evidence, no paid dependencies or billing exposure, no external resume transfer, no regression, honest freshness and coverage disclosure. If any condition fails, report conditional/no-go rather than silently switching to a billable source.
