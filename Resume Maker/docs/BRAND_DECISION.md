# Brand decision: ProgressMiles

Date: 2026-12-15
Status: **Final brand, decided by the owner on 2026-12-29.** Domain and trademark checks are still to be done (see Commercial clearance)

The project owner has approved **ProgressMiles** as the brand for the application previously called ApplyMate: first as a working name (2026-12-15), then as the final name (2026-12-29). The initial product remains a Resume Maker; future career services are outside the current implementation scope.

## Implementation guidance

- Centralize user-facing brand names, tagline, logos, favicons and metadata in a shared configuration and design tokens when implementing the rebrand.
- Preserve existing functionality, data compatibility, repository paths, API contracts, storage identifiers, CI and UAT requirements.
- Do not rename the repository or change hosting, DNS, deployment configuration or repository visibility as part of this decision.
- Complete existing functional UAT before broader UI/UX work; coordinate any runtime branding changes with the active development workstream.
- Suggested tagline: Your next milestone starts here.
- Existing design accent: #9D426B.

## UI terminology

- Use **Careers** instead of **Jobs** as the user-facing navigation and section label. Keep existing routes, internal identifiers and functionality unchanged for this label-only change.
- This terminology decision does not authorize new career features or expand the current Resume Maker scope.

## Commercial clearance

Website address: `progressmiles.pages.dev` for now (owner, 2026-12-29); no own domain has been bought. Own domain, company name and trademark availability remain unverified. The owner has fixed the name; if a check finds a conflict, it goes back to the owner. Obtain final clearance before commercial launch or significant marketing expenditure.

This document records the brand decision only; it does not authorize expansion of the current product scope.

## Implementation

2026-12-15 16:41:40 IST (UTC+05:30), 🟠 Claude: runtime rebrand and the Careers label are implemented. The name and tagline live in `packages/resume-schema/src/brand.ts` (imported as `@applymate/resume-schema/brand` by the app and the PDF and Word renderers); `apps/web/index.html` repeats the name for the page before scripts run, and `tests/brand.test.ts` keeps both in step and blocks the old name in visible text. Kept unchanged on purpose: database name and storage keys (`applymate`), backup format id (`applymate-backup`), package names, `APPLYMATE_*` build variables, routes such as `/jobs`, the logo (document icon in #9D426B) and code identifiers. Job-level labels (Search Jobs, Discover Jobs, Saved Jobs) still say jobs; only the navigation item and the section (tab group) say Careers.
