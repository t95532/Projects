# JD-01 corrective actions

## 2026-12-14 09:53:39 IST (UTC+05:30) — Owner decision

🔵 Owner accepted JD-01 automated development UAT based on [49134728707](https://github.com/t95532/Projects/actions/runs/49134728707) and [49205102902](https://github.com/t95532/Projects/actions/runs/49205102902), each with seven successful CI jobs. JD-02 authorized within the zero-cost gates. Retain GitHub Pages for testing. Hold Cloudflare migration. Manual UAT and public production release remain pending. This supersedes earlier pending-acceptance and test-host proposals below. Keep the manual accessibility checks.

Baseline [workflow 49127448235](https://github.com/t95532/Projects/actions/runs/49127448235) ran commit 5e228a9. The owner supplied the aggregate of 1,760 passed, one failed and 64 skipped. Keep JD-02 paused through corrective action and UAT review.

## 2026-12-14 09:43:25 IST (UTC+05:30) — Prerequisite review

**Owner decision: JD-01 acceptance remains pending. JD-02 is on hold.** Only the prerequisite review was authorized. The historical checkout failure below does not describe the latest workflow.

| Gate | Evidence | Decision |
|---|---|---|
| JD-UAT-001 automated correction | [Run 49205102902](https://github.com/t95532/Projects/actions/runs/49205102902) on affda0e shows all seven jobs successful. Fresh local e2e/jobs.spec.ts checks passed 3/3 on desktop Firefox, desktop Chromium and mobile WebKit, including the focused and post-search axe scans. | Automated evidence available. No manual UAT sign-off. |
| JD-UAT-002 hosting | GitHub metadata reports a public repository. The [publish job](https://github.com/t95532/Projects/actions/runs/49205102902/job/151373783030) succeeded. A single signed-out GET to the [test homepage](https://t95532.github.io/Projects/) returned HTTP 200 and ApplyMate AI HTML without redirection. | Public access to the homepage confirmed. The intended audience remains unconfirmed. Other paths, assets and authenticated behavior were not tested. No Cloudflare setup or visibility change. |
| Owner gate | Manual Firefox and assistive-technology review, the test-host decision and explicit JD-01 acceptance remain outstanding. | Resolve the intended audience and verify access accordingly. Retain all manual release gates. No employer checks or live pilot until separately cleared. |

No source probes, account changes, collection, deployment or scheduler activity occurred in this review. No new expenditure was incurred. Future zero-spend controls remain unverified.

## JD-UAT-001 · Jobs search

The [Firefox log](https://github.com/t95532/Projects/actions/runs/49127448235/job/151127511647) identifies the axe partial scan at jobs.spec.ts line 44. The original test reproduced locally on Playwright Firefox build 1572 with axe-core 4.14.1. The crash is consistent with R11, including the editor's label-rule symptom. It differs from R16 browser startup hangs.

| Controlled experiment on the original Jobs form | Firefox outcome |
| --- | --- |
| Reload without field interaction, submit blank, or clear only | Full scan passed |
| Focus the React Aria Role text field without typing, fill it or type into it | Full scan crashed |
| Run only the label rule after the search sequence | Crashed |
| Focus the native experience selector or checkbox before scanning | Passed |
| Scan only the experience selector after the search sequence | Passed |
| Blur after the sequence, switch axe to legacy execution, or disable JIT | Still crashed |
| Substitute native labelled text inputs before focus | Passed |

This isolates the application trigger to the focus path of the shared React Aria TextField in JobSearch. It does not identify a native Gecko fault or prove that all R11 reports share one cause. No accessible-name failure was reported before the process died. Keep the existing manual Firefox and screen-reader checks.

The fix uses controlled native Role and Location inputs with wrapping labels, existing Studio styles and visible focus outlines. Shared fields outside Jobs are unchanged. The original post-search scan remains. A second scan runs with Role focused before typing and keyboard navigation checks that Tab advances to Location. The CSP guard, WCAG tags, browser matrix and skip list are unchanged. The corrected Firefox journey passed twice locally. See the [development log](DEVELOPMENT_LOG.md) for the regression run.

## JD-UAT-002 · Test hosting handoff

The [publishing log](https://github.com/t95532/Projects/actions/runs/49127448235/job/151128789714) shows three repository-not-found responses and exit 128 during checkout. No build or Pages setup step ran. Other jobs checked out the same private repository. The deploy job specifies pages write and OIDC write, overriding workflow permissions and omitting [the contents read permission needed by checkout](https://github.com/actions/checkout#recommended-permissions). See [GitHub permission semantics](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions). This explains the access failure. Disabled Pages is a separate obstacle even if checkout succeeds. No publishing rerun was attempted.

### Proposed test environment for Claude and the owner

The owner selected planning for an access-protected Cloudflare Pages test site. Setup requires separate approval. No access grants, configuration, paid services, visibility changes or deployments have been authorized.

1. Owner and Claude agree on a separate test project, authorized reviewers, cost limits and test origin. Keep production credentials, domains and deployment decisions separate. Do not connect automatic publishing from main.
2. After approval, retire the disabled GitHub Pages publishing job. Keep all checks. Build the tested revision with read-only repository access, the Resume Maker working directory, the root base path and production security headers. Exclude GitHub Pages URL and meta overrides. Prefer transferring only the verified web dist artifact to an approved, environment-gated [test upload](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/).
3. Deny anonymous access before uploading application content. [Cloudflare preview Access](https://developers.cloudflare.com/pages/configuration/preview-deployments/) alone leaves the project base hostname and custom domains outside its coverage. Verify the base, aliases, preview URLs and assets individually. Block any unprotected route. Use only synthetic resumes on the new origin.
4. Confirm signed-out denial and authorized access, direct /jobs refresh, Jobs immediately before Privacy, keyboard paths, CSP headers, resume creation, export and rollback to the last approved test artifact. Record the tested SHA and evidence. Owner review is still required before resuming JD-02.
