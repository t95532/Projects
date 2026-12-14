# JD-02A · Provider rights, cost and technical review

Reviewed 13 December 2026. This is a product risk assessment based on published documentation. It provides no legal clearance. No API calls, account registrations, provider outreach, infrastructure provisioning or changes to the application were made during this review.

## Recommendation

Seek one India-focused employer willing to authorize a limited Greenhouse board pilot. Prefer an employer-supplied feed if it includes clearer reuse rights. Keep ApplyMate offline for job discovery until a source is cleared. No provider has been selected or approved for commercial publication.

## Provider comparison

| Candidate | Evidence and limits | Decision |
|---|---|---|
| Greenhouse | The [Job Board API](https://docs.greenhouse.io/job-board.html) supports unauthenticated reads by board token and may throttle requests. The [customer agreement §4(d)](https://www.greenhouse.com/master-subscription-agreement) allows order-specific fees and overages, including use on a customer's behalf. It does not establish a price for independent public reads. | First inquiry. Confirm the employer can authorize third-party display, permitted fields, local matching, refresh frequency, CORS, caching and any platform agreement or charges. No applications via API. |
| Lever | [Postings documentation](https://github.com/lever/postings-api) explicitly allows third parties to scrape published jobs and restricts browser requests to employer domains. It does not settle commercial republication, logo use or retention. No read quota or price confirmed. | Alternative if rights and an authorized delivery route are agreed. No bypass of origin controls. |
| Remotive | [Public feed rules](https://github.com/remotive-com/remote-jobs-api) require credit and a link to the Remotive listing. No onward submission to third-party boards or signup gating. Listings are delayed 24 hours. At most four daily fetches recommended, above two per minute blocked. Private feed is paid. | Poor fit for per-user searches. Consider only if redistribution, commercial use and shared caching are confirmed. Verify geographic eligibility and preserve mandatory links. |
| Adzuna | [API terms](https://developer.adzuna.com/docs/terms_of_service) describe free registration and a 14-day commercial evaluation for quality and usability. Revenue or lead generation requires a licence, as does continuing after the trial. Limits vary by account. Removal obligations apply on termination. | Defer. No trial started. Get written terms, India availability, link rules, attribution, freshness, quotas and a quote first. Keys require a trusted server. |
| Direct employer feed | An employer can specify the permitted audience, Indian offices, expiration signals and canonical links in its agreement. Authentication, fees, update times and browser support vary. | Prefer a feed with explicit no-fee terms and timely withdrawals. Do not infer rights from public careers pages. |

### India coverage

[KRAFTON India on Greenhouse](https://job-boards.greenhouse.io/kraftonindia) and [Keyloop's Hyderabad filter on Lever](https://jobs.lever.co/keyloop?location=India+%28Hyderabad%29) demonstrate employer-specific coverage. Neither is a confirmed partner. These examples cannot establish national coverage, freshness or a reliable number of openings. No listings were imported. Treat remote eligibility as unknown unless India is explicitly eligible.

For an approved pilot, compare the feed with the authorized board at the same time. Record total open postings, explicitly India-eligible postings by city and role, unknown locations, duplicate IDs, expired links, missing requirements and withdrawal delay. Inspect destination and role identity for every pilot link. Report counts and denominators before deciding to expand.

## Cost and architecture

Incremental service spend in JD-02A was ₹0. The proposed pilot budget is ₹0 unless separately approved. Provider pricing remains unconfirmed. Do not start trials, attach payment details or enable automatic upgrades.

For illustration, one board × two refreshes per day × one page = 60 upstream reads in 30 days, excluding retries and details. At 100 users × three searches per day, a direct per-search design could generate 9,000 reads in the same period. Neither estimate is a provider allowance. A shared refresh reduces requests only when storage and redistribution are permitted.

The current web policy in apps/web/securityHeaders.ts allows same-origin connections only. Direct access also requires compatible provider CORS and exposes the visitor's IP to the provider. A local, operator-run, read-only sample after approval could test normalization without a production service or CSP change. Keep sample data out of Git and remove it by the agreed deadline.

For a later hosted pilot, consider an approved same-origin relay only if required for secrets, rate control or shared refreshes. Restrict destinations to configured boards, validate redirects, reject oversized or malformed payloads, render plain text and exclude external logos. Send no resume, profile, search or user identifiers upstream. Disable ingestion when a quota, licence or refresh deadline is reached. Review logs, deletion, caching and privacy notices before deployment.

[Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) lists 100,000 free requests per day with 10 ms CPU per invocation. Pages Functions consume Workers usage. The paid plan starts at US$5 monthly. Check existing account usage, storage, scheduling and logging separately. Free capacity does not guarantee that a feed fits CPU or storage limits. No hosting decision has changed.

## Risk register and stop conditions

| Risk | Impact | Required control |
|---|---|---|
| Unclear commercial rights or termination | Takedown or contractual dispute | Record applicable terms, rights holder, scope, expiry and deletion process. Withhold publication if unresolved. |
| Trial expiry or overage | Unexpected costs | Confirm zero-fee terms and enforce request ceilings. Stop on quota exhaustion or changed terms. |
| False, expired or redirected offers | Applicant harm | Require a trusted individual posting, block unverified hosts and suppress stale records. |
| Personal information leakage | Privacy exposure | Keep matching local. Review any new network flow, access logs and retention with the owner. |
| Provider outage or inadequate India coverage | Misleading results | Distinguish unavailable from zero results. Do not expand until coverage and reliability are measured. |

## Decision before JD-02B

1. Owner selects a candidate and authorizes any external outreach. No messages have been sent.
2. Record permission or applicable licence, commercial and attribution conditions, authorized board, permitted fields, retention, deletion, rate limits, costs and termination. Refer ambiguous rights to qualified counsel.
3. Owner approves a bounded read-only pilot and its data flow. A backend, network-policy changes, paid plans and public deployment each need separate approval.

Suggested inquiry for the rights holder

> May ApplyMate use your specified board to display job titles, company, location and individual posting links in an India-focused commercial career application? May we process descriptions locally for skill matching and temporarily cache the permitted fields? Please specify allowed attribution, refresh limits, deletion deadlines, geographic restrictions, fees and any separate platform authorization. We would send applicants to the official posting and would not submit personal information to your feed.
