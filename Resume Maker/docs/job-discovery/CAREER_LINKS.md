# Employer career links · 14 December 2026

The owner authorized a directory of permitted outbound links. Discover Jobs offers local company-name filtering. The separate job search still previews criteria locally. A company match says nothing about vacancies or eligibility.

## Link decisions

| Destination | Basis for a plain text link | Limits |
|---|---|---|
| [HP Careers](https://apply.hp.com/careers) | [HP India terms, Linking to This Website](https://www.hp.com/in-en/terms-of-use.html) allow links subject to conditions. The careers destination is global. | No copied material, branding, framing, affiliation claims or misleading presentation. Maintain an appropriate audience and context. |
| [IBM India job search](https://www.ibm.com/in-en/careers/search) | [IBM terms, Linking to this site](https://www.ibm.com/legal/terms) permit links under specified conditions. The India-localized page may include worldwide openings. | No framing, misleading presentation or implied endorsement. Remove immediately on withdrawal. |
| [Microsoft India careers](https://careers.microsoft.com/v2/global/en/locations/india.html) | [Microsoft content permissions](https://www.microsoft.com/en-us/legal/intellectualproperty/copyright/permissions) allow plain text links to Microsoft content. | Use neutral, descriptive text. No logos, copied jobs or suggestion of sponsorship. |

These decisions concern outbound navigation only. No employer partnership, listing licence, API authorization, caching or redistribution rights are implied. Links to deeper pages with homepage-only conditions were excluded, including [Novartis](https://www.novartis.com/terms-use) and [IKEA](https://jobs.ikea.com/en/terms).

## Local previews

[Desktop](../studio-ui/screenshots/JD02-links-desktop.png) · [Tablet](../studio-ui/screenshots/JD02-links-tablet.png) · [Phone](../studio-ui/screenshots/JD02-links-phone.png)

## Maintenance and privacy

- Maintain the reviewed list in [CareerDirectory.tsx](../../apps/web/src/features/jobs/CareerDirectory.tsx). No automatic import from either research CSV. Check the destination, terms and permitted scope before any addition or release. Remove broken, withdrawn or uncertain destinations pending review.
- Use a fixed HTTPS address. Do not append a role, employer search, location, experience, resume reference, tracking or referral parameter. No remote logos, embedded content or programmatic employer fetches. An intentional click opens the employer in a separate tab with no opener or referrer. The employer receives an ordinary browser visit under its own privacy policy.
- [Browser tests](../../e2e/jobs.spec.ts) intercept external requests locally. Check exact destinations, name filtering, keyboard activation, isolated tabs, privacy, reflow and accessibility. This is independent of the [live data decision](JD02_REVIEW.md).
