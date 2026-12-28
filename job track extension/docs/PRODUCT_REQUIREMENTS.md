# Product requirements — draft v0.1
## Vision
Independent local-first Chrome extension for every supported job application, with automatic tracking, adaptive autofill and confirmed learning. No ApplyMate dependency.
## P0 requirements
- TR-01: Capture company, role, job ID, location, URL, platform, description, application date and timestamp with timezone, resume filename if observable, reference number and notes. Unknown optional values remain blank. Never fabricate.
- TR-02: Distinguish in-progress, applied and submission-unverified. Require confirmation evidence or user confirmation; clicking Apply alone is insufficient. Deduplicate by requisition/company/canonical URL with manual override.
- AF-01: Detect labels, ARIA, field names, options, dynamic and multi-step forms. Support text, radio, checkbox, dropdown, date and accessible custom controls. Never overwrite user-entered values without permission; review, edit and undo where feasible. Never submit automatically.
- LE-01: Detect new questions, normalize, classify context, propose answers and request confirmation. Save, use once or never remember. Rejected candidates are not persisted.
- LE-02: When a confirmed default changes, show old and new values and ask update default, use once or retain old default. Preserve answer versions. Never silently update.
- LE-03: Distinguish global, role, company, country, location and skill-specific answers. Do not conflate legal/preferred names, total/relevant experience or current/expected salary.
- KB-01: Search, edit, delete, review and export confirmed questions and answers, aliases, scope and usage history.
- PR-01: Editable profile and configurable autofill/learning, website exclusions and sensitive-field restrictions.
- SEC-01: Local-first, no mandatory account/backend, no passwords, OTPs, CAPTCHA, tokens or financial credentials; sensitive demographic answers excluded by default. Least privilege, no unauthorized transmission.
- BK-01: Versioned JSON backup/restore, CSV application export, deletion and restart recovery.
## P1
Resume metadata management, optional consented local file storage, analytics, accessibility, platform adapters, security review and store documentation. Proposed platforms: Greenhouse, Lever, Workday, Ashby and standard HTML first; SmartRecruiters, iCIMS, Taleo, SuccessFactors, LinkedIn, Indeed and Naukri after feasibility review. No universal compatibility claim.
## P2
Local embeddings, multiple profiles, email/calendar tracking, optional synchronization, Firefox/Edge and monetization. Paid AI held.
## Nonfunctional
Accuracy over coverage, responsive UI, keyboard access, offline persistence, no duplicate records, safe migration, auditable evidence. Establish measured baselines before numeric release targets.
## Acceptance
See UAT_CHECKLIST.md. Owner must approve Phase 0 before application implementation.