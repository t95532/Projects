# JD-02 · Zero-cost feasibility and implementation plan

Reviewed 14 December 2026 against [affda0e](https://github.com/t95532/Projects/commit/affda0ef5299a5cf9f6d6ace45457e8637032448) and the [delivery gates](DEVELOPMENT_ROADMAP.md). This report is a proposal. No collection, new dependency, infrastructure change, deployment or scheduled task is authorized by it.

## Current authorization

The owner accepted automated JD-01 UAT and authorized gated JD-02 work on 14 December 2026. Retain GitHub Pages for testing. Cloudflare migration, manual UAT and production approval remain open. [Current findings](JD02_REVIEW.md) supersede the earlier prerequisite status below.

## Original proposal

**Technically feasible for a local pilot. Hold execution.** The simplest viable design is a manually generated, validated static catalog served with the application. It can preserve the same-origin security policy, keep searches local and avoid recurring API calls per user. A commercially distributable, India-relevant catalog at ₹0 has not yet been demonstrated.

| Decision | Current position | Evidence needed to proceed |
|---|---|---|
| JD-01 acceptance | Automated correction verified. UAT review still open. | Owner closes the [corrective action review](JD01_UAT.md), resolves test-host exposure and explicitly approves isolated work. |
| Source | No employer cleared. | One documented board, permitted validation, commercial reuse, caching and redistribution rights, no charges or payment requirement. |
| Local pilot | Proposed only. | A reproducible, bounded sample with real India-eligible postings, verified destinations and documented limitations. |
| Frontend | Existing components reusable with changes. | Owner reviews pilot evidence first. Then pass integration, privacy, security, accessibility and regression checks. |
| Hosting and scheduled collection | Blocked. | Confirm intended audience, enforceable zero spend, retention and deletion controls, measured resource use and explicit approval for each. Manual operation remains valid indefinitely. |

## 1. Baseline and exposure

- The commit adds 35 lines to the job discovery roadmap. It changes no runtime files. The local roadmap adds earlier research references. The 55-row employer CSV, registry report and JD-02A assessment are local working files absent from this commit. They are leads, not release inputs.
- [Workflow 49205102902](https://github.com/t95532/Projects/actions/runs/49205102902) reported all seven jobs successful. The logs show 1,257 unit/document passes and 28 skips, plus 504 browser passes and 36 skips. Firefox passed 80 with 10 existing skips. Initial JS was 123.7 KB gzip. This is evidence for JD-01 only. No new tests were run for this review.
- GitHub's repository metadata returned **public** during review. Both the [corrective workflow](https://github.com/t95532/Projects/actions/runs/49134728707) and the roadmap workflow report a successful GitHub Pages publishing job. This updates the older failure record. It does not establish who can access the site, that the Cloudflare plan was executed, or that UAT is signed off. Owner and Claude should reconcile the intended exposure and check the existing test host before any new push. Do not change visibility as part of JD-02.
- A static catalog can be downloaded in full, regardless of which fields the UI displays. A private review document, raw feed, logo, unlicensed description or source permission letter must never be included in public assets, source maps, logs, artifacts or Git history. If rights cover display only, reject static distribution. An access-controlled test site does not grant new rights.

## 2. Source eligibility before retrieval

The following are documentation findings and indexed career-page examples. Board names are research leads. No endpoint requests, application submissions, commercial approvals or live vacancy counts were obtained for this review.

| Source and India lead | Proposed read and link mapping | Conditions and uncertainties |
|---|---|---|
| [Greenhouse Job Board](https://docs.greenhouse.io/job-board.html) · [KRAFTON India](https://job-boards.greenhouse.io/kraftonindia), Bengaluru | Read published jobs using a confirmed board token. GET does not require an application key. Keep the returned absolute_url and its job-identifying query. Treat it as a posting unless a form is independently verified. | GET may be throttled. updated_at is not a posting date. The [customer agreement §4(d)](https://www.greenhouse.com/master-subscription-agreement) allows contractual limits and overages. Confirm third-party terms, employer authorization and no fees. Never use submission endpoints. |
| [Lever Postings](https://github.com/lever/postings-api) · [Keyloop](https://jobs.lever.co/keyloop?location=India+%28Hyderabad%29), Hyderabad | Read published JSON by verified site and region. Prefer applyUrl for the form and hostedUrl for the posting. Check all pages. | Documentation allows third-party scraping of published postings and restricts browser origins. Neither establishes all commercial redistribution, cache, attribution and price conditions. Use only authorized reads. |
| [Ashby public postings](https://developers.ashbyhq.com/docs/public-job-posting-api) · [Ema](https://jobs.ashbyhq.com/ema/eb62df31-0370-447f-8cc6-707e79cbc9fa), Bengaluru | Read the confirmed board name. Require isListed to be true. Prefer applyUrl for a form and jobUrl for details. publishedAt is the last publication. | Omit unlisted jobs even if individually reachable. Documentation is framed for the employer's careers page. Verify reuse, rate limits, fees and withdrawal policy. The earlier JSON observation has no reproducible log. |
| Direct employer feed | Require a documented read endpoint, stable ID, returned individual URL, closure process and named operator. | Prefer this option if the operator provides the clearest free commercial rights. Do not substitute HTML crawling, logged-in pages, search-engine extracts or inferred URLs. |

**Selection rule.** Choose the first eligible board with clear rights, India-specific roles, auditable individual links and a complete bounded inventory. If equally qualified, prefer Ashby for its explicit listing flag and separate form and posting URLs. If none qualifies, retain the existing disconnected state. Do not automatically fall back to another source.

**Permission record per employer.** Record employer, provider, region, exact board ID, official source URI, trusted endpoint and destination hosts, authority granting rights, dated terms and review date, permitted fields, automated read and destination validation rights, commercial display, downloadable redistribution, cache lifetime, local matching, attribution, logo and description rights, deletion deadline, revocation process, rate limits, fees and expiration. Keep confidential evidence separately. Approve only with explicit, applicable terms or written permission from the necessary rights holders. Unknown or expired rights disable the source. Refer ambiguous rights to counsel before publication. No external outreach without authorization.

## 3. India evidence plan

The local registry contains 55 unique employers across 20 sectors. Five career pages were reviewed directly and 50 entries were based on search evidence. All 55 mark commercial reuse unverified. No career URL uses a Greenhouse, Lever or Ashby host directly. No provider ID column exists. A custom career URL may still use one of those systems.

Start with **28 research candidates**. Use the 25 India-search entries below and the three provider leads above. Do not treat any of these as approved data sources.

| Review group | Employers |
|---|---|
| Software, hardware and connectivity | Adobe, Arm, Cisco, IBM, Nokia, Philips, Salesforce, SAP |
| Services and consulting | Accenture, Cognizant, Deloitte, HCLTech, Wipro |
| Finance | American Express, Barclays, Citi |
| Consumer, retail and mobility | Amazon, IKEA, PepsiCo, Uber, Unilever |
| Engineering, logistics and life sciences | AstraZeneca, Bosch, FedEx, Novartis |

For each, verify the official careers page links to the actual operator and board. Distinguish office presence, India search support and currently open Indian positions. Follow permitted documentation only. Classify each posting as explicit India eligibility, explicit exclusion or unknown. Require an Indian location or explicit eligibility to work remotely from India. Check multi-location and residency restrictions. Remote alone is insufficient. Count one role once even if it lists multiple cities.

For an approved sample, report the complete source denominator, excluded/unlisted records, unknown geography, eligible unique jobs, roles, cities, workplace types, explicit fresher roles, missing experience, invalid links, duplicates and closed roles. Compare with the official board at the same time. Do not extrapolate to national coverage. Zero eligible jobs is a valid probe result and fails the pilot's relevance criterion.

## 4. Proposed execution sequence

| Stage | Work after approval | Exit evidence |
|---|---|---|
| 0 · Preconditions | Close JD-01 UAT, confirm test visibility and deployment behavior, review the rights register and budget. | Dated owner approval for one named source and its bounded validation scope. |
| 1 · Manual validation | Use the existing local Node/TypeScript environment. No credentials or user inputs. Request one permitted list page first. | Reproducible probe log, coverage and link evidence, permission and cost decision. No application integration yet. |
| 2 · Offline adapter | Add one typed adapter, runtime schema, URL policy, normalizer and catalog writer. Build deterministic synthetic tests. | Reviewable local catalog, invalid-row report, resource measurements and successful rollback exercise. Stop for pilot review. |
| 3 · UI integration | After pilot acceptance, wire the lazy Jobs route to a local fixture build first. Then validate an authorized snapshot locally. | Functional and accessibility results, no external search traffic, verified links, explicit empty and stale states. |
| 4 · Release decision | Present coverage, cost evidence, privacy review, test results and rollback drill. | Owner decides separately on test publication, production release, additional sources and scheduling. No automatic transition. |

### Reproducible validation

Proposed initial limits, subject to stricter provider terms and owner approval, are one board, one list request, up to five individual destination checks, one request at a time, a ten-second deadline per request, a 2 MiB decoded response cap and at most two redirects per destination. Cap the entire run at 16 requests including redirects. Stop on throttling, denied access, unapproved redirects or quota exhaustion. Honor Retry-After before a separately permitted run. No automatic retries in the first sample. Mark pagination or truncation incomplete. Never publish partial samples as full inventories.

Record UTC and IST timestamps, revision and tool versions, permission reference, exact public board identifier, sanitized endpoint, response status, bytes, duration, pagination, request/redirect counts, source timestamps, counts above, destination kind, validation failures and closure signals. Keep only permitted evidence. Do not log personal content, tokens, cookies or resume text. Independently reproduce any earlier provider result before relying on it, after that source is cleared.

### Genuine links and content

1. Validate the provider schema and employer identity. Accept only returned URLs. A trusted configuration independent of downloaded records must authorize the protocol, hostname, port, board and job ID pattern. Preserve required query parameters. Reject generic portals, search pages, mismatched IDs and credentials.
2. Use HTTPS only. Before any network validation, enforce approved origins and public destinations at connection time, including IPv4 and IPv6. Check each redirect again, bound total requests and disallow private, loopback, link-local or reserved destinations. Stop when validation is inconclusive. Do not forward cookies, credentials or user query text.
3. A successful HTTP response alone is insufficient. Check the destination identifies the same company and role, is open, and actually exposes the expected posting or application form. Mark login challenges, expired roles and ambiguous results unavailable. Never submit a form. Reject unverifiable JavaScript-only destinations until authorized manual review.
4. Render plain text only. Use **Apply Now** only for a verified application destination and **View official posting** for a verified detail page. Keep external-link isolation and no referrer. No remote logos, tracking pixels or automatic navigation. An outbound click never confirms submission.

## 5. Proposed changes to existing architecture

| Location | Current behavior and planned change |
|---|---|
| New local scripts under scripts/job-discovery/ | Keep provider adapters out of the client bundle. Read reviewed board configuration only. Use existing Node, TypeScript and pnpm tooling. No service, database, account, AI model or additional runtime. |
| New shared catalog contract | Use one versioned contract with runtime validation at generation and consumption. Reuse existing validation tooling where declared. Keep source ID, board, listing ID, returned links, normalized locations, explicit eligibility, optional facts and separate publication, update, retrieval, verification and expiry times. Strip unapproved fields. |
| apps/web/src/features/jobs/JobsPage.tsx | JobSearch currently produces a local summary. Preserve the native accessible fields and optional selected-resume target-role fallback. Submit structured criteria, filter locally and render JobResults. With no configured catalog keep JD-01 unchanged. |
| apps/web/src/features/jobs/JobResults.tsx | Reuse conditional cards, filters and sort controls. Today approvedHost arrives alongside the URL. Replace that trust decision with a separate reviewed policy and verify destination kind. Reset obsolete facets when results change, sort normalized dates and suppress unsupported relevance or compatibility claims. |
| Vite assets and routing | Load only on demand under /jobs using import.meta.env.BASE_URL for root and subdirectory builds. A fixed same-origin manifest references validated versioned local filenames only. Reject redirects, unexpected HTML fallbacks, oversized JSON and incompatible schemas. Do not include catalogs in production by default. |
| Security and local data | Keep connect-src 'self', Trusted Types, image policy and CSP tests intact. Do not change editor, parser, renderer, IndexedDB schema, backup format or profile storage. No provider requests from the browser before intentional navigation. |

Use local case-insensitive role/title or permitted skill matches, normalized location matches and explicit experience ranges only. With an experience filter, keep unknown values out of definite matches and disclose the excluded count. Never infer fresher eligibility from missing experience. Preserve all-blank discovery, individual fields, clear/reset, 320 px reflow and Home → My resumes → My profile → Jobs → Privacy.

**Catalog lifecycle.** Key records by provider, board and posting ID. Deduplicate exact canonical destinations without removing identifying parameters. Keep uncertain matches separate for JD-03. Generate to staging, validate, hash and atomically switch the manifest only on success. Explicit closure or expired rights suppress records immediately. Infer removal only from a complete successful snapshot. On failure preserve the last permitted snapshot without extending its age. Show source, last verification, partial coverage and stale warnings. Disable stale links and suppress data past the earliest rights, retention or freshness deadline. If deletion is required, purge every retained copy. Do not host data if cache or artifact deletion cannot be assured.

JD-03 owns full lifecycle and ranking. JD-04 owns explainable local matching with the existing ATS engine. JD-05 owns saves, confirmed applications and migrations. JD-06 owns integrated UAT. Phase 7 AI, Studio work, Phase 9 M5 and release decisions remain unchanged.

## 6. ₹0 verification

Treat zero incremental and recurring spend as a release condition. Exclude paid APIs, trials, credits, payment-method requirements, billable LLMs, automatic upgrades, usage-based fallback and overage exposure. Use existing local equipment and existing tools only. If local connectivity itself adds charges, use offline fixtures only. No service registration or billing change is proposed.

| Resource | Evidence and decision |
|---|---|
| Provider reads | Public documentation is insufficient proof of no fees. Verify written or published no-fee conditions for the intended usage, including employer-side liabilities. If unverified, do not collect. |
| Local generation | Manual operation can avoid new hosted compute. Measure request count, transfer, runtime, peak disk and catalog size on a permitted sample. Keep it outside Git and public build paths by default. |
| GitHub Actions | [Standard public runners and private usage rules](https://docs.github.com/en/billing/concepts/product-billing/github-actions) differ. Repository visibility can change. Account-wide consumption, paid features, payment settings and [hard stops](https://docs.github.com/en/billing/how-tos/set-up-budgets) were not verified. A spending alert alone is insufficient. No schedule. |
| Storage and bandwidth | Inventory all caches, logs, build outputs, artifact retention, hosting requests, downloads and prior versions. The current workflow retains some artifacts for 14 days. Do not add real catalogs to those artifacts. Measure compressed and decoded bytes. No approval based on assumed free capacity. |
| Static hosting | [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) restrict commercial SaaS use. Treat the existing test workflow as distinct from commercial hosting approval. [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) and [preview access](https://developers.cloudflare.com/pages/configuration/preview-deployments/) require separate review. Preview protection alone does not protect every hostname. No hosting switch, Functions, Workers or paid fallback. |

**Measured comparison.** The first and last timestamps in the seven job logs for [affda0e](https://github.com/t95532/Projects/actions/runs/49205102902) give approximately 21.2 aggregate runner-minutes, including parallel jobs. This is neither an invoice nor monthly account usage. The workflow watches changes under Resume Maker on main and includes a publishing job. A 12-hour process that triggered an equivalent run every time would mean 60 runs in 30 days, roughly 1,270 aggregate runner-minutes before collection or ordinary development. Actual triggers, billing and runtime vary. Do not commit changing catalogs on a timer or weaken CI to save capacity.

**Sizing example only.** At 25 boards, two refreshes daily and one page per board, 30 days means 1,500 list reads before link checks, retries or extra pages. One 500 KiB compressed snapshot downloaded 10,000 times transfers about 4.77 GiB before other assets. Use measured values before considering any host.

Before any automation proposal, obtain dated evidence of the account plan, applicable allowances, existing monthly use across projects, runner type, storage and bandwidth, no payment dependency, enforceable zero-spend stops for every resource and behavior at exhaustion. Reject any plan requiring a credit balance or paid account feature. If a hard stop cannot be demonstrated, remain local. Even with evidence, require a separate owner decision, single-flight execution, bounded work and a tested disable switch.

## 7. Acceptance and rollback

These are proposed minimum gates, not completed test results.

| Gate | Evidence required |
|---|---|
| Rights and cost | All enabled sources have current evidence for every permitted action, a removal process and ₹0 exposure. Missing or expired evidence prevents ingestion. |
| Authenticity | At least one real, currently open, explicitly India-eligible role from one authorized board for pilot acceptance. Every displayed outbound link independently verified against the role. No invented facts, unsupported form labels or unlisted records. One role proves connectivity only. |
| Adapter and lifecycle | Offline tests cover missing fields, malformed and oversized responses, duplicate IDs, complete and partial pagination, 429, timeout, 5xx, closure, expiry, revoked permission, corrupted snapshots and atomic recovery. No live provider dependency in CI. |
| URL and content safety | Synthetic tests for invalid destinations, untrusted hosts, changed redirects, private destinations, HTML as data, unsafe input and mismatched role identity. No real network targets in negative tests. |
| Local privacy | Extend e2e/privacy-network.spec.ts with sentinel resume and search values. Verify only fixed same-origin asset requests, no query leakage in URLs, payloads, logs or referrers, and no new IndexedDB or backup data. Mock intentional external navigation. |
| Jobs UX | Extend JobResults.test.tsx and e2e/jobs.spec.ts. Cover all optional fields, unknown experience, no catalog, zero matches, loading, invalid, stale, partial and expired states, filters, Tab order and all four tabs. Retain both Firefox axe scans and existing CSP checks. Check long titles and 320 px reflow. |
| Regression | Run pnpm check, pnpm check:bundle, the existing dependency audit in an approved environment, all browser projects including Firefox and available Edge, and isolated performance tests. Preserve the 200 KB gzip initial JS budget. Check editor, preview, import, export, backup, ATS, route refresh and oldest supported browsers. Report existing skips separately. No unexplained skips or new failures. |
| Release | Record tested SHA, catalog version, current rights, counts, budget evidence, owner acceptance and manual UAT. No production, scheduler or expansion inferred from pilot success. |

**Rollback.** Disable the catalog loader and return to the JD-01 disconnected experience. Stop collection. Remove revoked records and invalidate affected caches. Restore only a still-permitted, fresh, independently verified snapshot. If none qualifies, show no listings. Recheck Jobs accessibility and the resume smoke journey. No data migration should be needed.

**Next decision.** Resolve JD-01 UAT and the reported public exposure first. Then authorize a single employer permission review and isolated validation scope. Until clearance, no live probes, source adapters, catalog publication or scheduling.
