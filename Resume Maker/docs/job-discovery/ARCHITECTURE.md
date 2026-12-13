# Design and integration boundaries

React Router lazy-loads Jobs under AppShell. Studio fields, buttons, tabs and storage notices share existing styling and semantics. The resume chooser opens the library through StoreProvider and useResumeList on demand. Only ID and target role enter selection state. Searches stay in component memory. No new storage schema, provider requests, keys or CSP exceptions.

JobResults defines a proposed display model. Require a provider-qualified ID and title. Optional facts include company, location, experience, employment, workplace, salary text, skill labels, ISO posting date, source, description, local compatibility and a verified posting reference. Never infer a salary, date or employer. Restrict future logos to permission-cleared local assets. Display descriptions as text. The link guard checks HTTPS, host, credentials and path. A trusted adapter must supply the host from reviewed configuration independently of feed values and verify individual destinations and redirects.

Proposed provider flow: validate bounded responses → normalize provider ID, canonical URL, timestamps, expiry and attribution → merge exact IDs and canonical duplicates → suppress closed, expired or unverified stale records → rank by explicit criteria → derive facets. Preserve a source timestamp and distinguish retrieval from publication. Respect Retry-After, cap requests and report partial failures. Confirm display/cache rights before any retention.

For later matching, reuse analyzeJobDescription from packages/ats-engine/src/jobDescription.ts locally, as in JobMatchPanel. Show matched and missing required/preferred skills, coverage and unrecognized requirements. Leave ambiguous experience, education, location, certifications and title alignment for manual review. Calibrate before presenting percentages and suppress scores with insufficient evidence. Compatibility describes resume coverage only.

Later repositories should reference provider IDs separately from resume records, ensure idempotent saves and require explicit submission confirmation. Review deletion, migrations and backup round trips with Claude. No storage changes are authorized here.
