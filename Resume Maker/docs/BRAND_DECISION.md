# Brand decision: ProgressMiles

Date: 2026-12-15
Status: Approved working brand (provisional, not final commercial clearance)

The project owner has approved **ProgressMiles** as the working brand for the application previously called ApplyMate. The initial product remains a Resume Maker; future career services are outside the current implementation scope.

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

Domain, Cloudflare project name, company name and trademark availability remain unverified. ProgressMiles may be changed later. Obtain final clearance before commercial launch or significant marketing expenditure.

This document records the brand decision only; it does not implement runtime rebranding or authorize expansion of the current product scope.
