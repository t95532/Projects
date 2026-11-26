# ApplyMate AI — ATS Compatibility

| | |
|---|---|
| Last updated | 2026-11-26 (Phase 6, milestone 1) |
| Related | [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) TD-012 · [DOCUMENT_GENERATION.md](DOCUMENT_GENERATION.md) |

## 1. Principles

- **No invented score.** Applicant tracking systems (ATS) are built by many vendors, configured by each employer, and their parsers are not published. A single "ATS score" would claim a precision nobody has, so ApplyMate never shows one.
- **Explained, specific checks.** Every check says *why* it matters and *how to fix* it, and points at the content involved.
- **Measured on the real file.** The read-back test creates the actual PDF the user would upload, extracts its text the way a parser does, and reports what came back.
- **No invented content.** Checks only look at what the user wrote; nothing is added to the resume.

## 2. Formatting checks (`packages/ats-engine/src/rules.ts`)

| Check | Risk / suggestion when | Why |
|---|---|---|
| Layout | The template has two columns (risk) | Parsers that read line by line across the page can mix the side column into the main text. |
| Name | Missing (risk) | The name is used to create the candidate record. |
| Email | Missing (risk) | Used to identify and contact the candidate. |
| Phone | Missing (suggestion) | Expected by many forms; some systems fill it in from the resume. |
| Core sections | No experience or projects, education or skills (suggestion) | Recruiters search by skill; only skills that are written on the resume can be found. |
| Section headings | Heading not among familiar ones, or a custom section (suggestion) | Parsers recognise sections by familiar headings (list in `RECOGNISED_HEADINGS`). |
| Dates | A job or qualification without a start date (suggestion) | Systems calculate years of experience from dates. |
| Emoji and pictographs | Present in visible content (suggestion) | They can come out as boxes or question marks. |

Hidden sections are never checked. Checks describe widely documented parsing behaviour, phrased as risks rather than certainties.

## 3. Read-back test (`packages/ats-engine/src/extraction.ts`)

The PDF is generated in the browser (the same file as Download PDF), its text is extracted with pdf.js in **content order**, and four separate measures are reported:

| Measure | What is compared |
|---|---|
| Text recovered | Every expected line (from the same layout the PDF was made from) is found in the extracted text. |
| Reading order | Lines appear in the order written. Each line is searched for after the previous match, so text that legitimately repeats does not cause false alarms. |
| Section headings readable | Every section heading can be read as text. |
| Contact details readable | Email and phone are found exactly as written. |

**Verified on real files:** every template × every test resume (42 combinations, `tests/documents/ats-extraction.test.ts`) recovers all text, keeps the order, and has readable headings and contact details. A deliberately damaged text proves that missing lines, reordering and a lost email are reported.

**Limitation:** content order is how many parsers read a PDF, but some read by position on the page. With those, two-column layouts can still be mixed up even though our PDFs keep the main column first. That is why two-column templates remain flagged as a risk.

## 4. Job match (`packages/ats-engine/src/jobDescription.ts`)

The user pastes a job ad into the editor's **Job match** panel. The ad stays in memory on this device and is never saved.

- **Skills:** a curated list (`skills.ts`) with alternative names (k8s → Kubernetes, Golang → Go). Matching is whole-term and symbol-aware (C++, C#, .NET, Node.js). Short names and names that are also ordinary words (Swift, Spring, Express, Spark…) match only with their capitalisation, and "Go" only as Golang / Go language.
- **Importance:** from the ad's headings ("Requirements" → required; "Nice to have" → preferred) and inline cues ("is a plus", "must"). Benefits, perks, compensation and how-to-apply sections are ignored. A line that names a skill is never treated as a heading.
- **Where in the resume:** for each skill, the sections that show it (skills, experience, projects, headline…).
- **Experience asked for:** phrases like "3+ years of experience", quoted as written.
- **Honesty:** missing skills come with "only add a skill you really have" advice. Nothing is added to the resume automatically, and there is no match percentage.
- **Limitation, shown in the panel:** only skills on the list are recognised; the user should read the ad too.

## 5. Platform notes (`packages/ats-engine/src/platforms.ts`)

In the ATS check, **Where are you applying?** lets the user pick an application system.

- **Verified systems** (vendor's own documentation, read on 2026-11-26): Greenhouse, Lever, Workable, SAP SuccessFactors, Breezy HR, Recruitee, Zoho Recruit, Oracle Taleo, Ashby. Each note shows the facts as the vendor states them and links to the source pages. The research log, with what each page says, is [ATS_PLATFORM_SOURCES.md](ATS_PLATFORM_SOURCES.md).
- **Not verified:** iCIMS, Workday, SmartRecruiters, BambooHR, Teamtailor. No vendor documentation was found, so ApplyMate shows no facts for them and says so. Third-party blogs are not used.
- **File check:** creates the real PDF and DOCX and compares each with the system's documented formats and size limit (for example Greenhouse cannot parse resumes over 2.5 MB; Workable's resume limit is 5 MB). Where the vendor documents nothing, the result is "Unknown", never a guess.
- **Kept honest by tests:** every source URL in `platforms.ts` must also be in the research log, and an unverified system must have no facts, formats or limits.
- **Limits:** employers can change their own settings, and vendor pages change; each note shows the date it was checked. Notes should be re-checked before each release.

## 6. Planned (Phase 6, later milestones)

| Milestone | Scope |
|---|---|
| 4 | Import of an existing PDF or DOCX resume (uses the same extraction code) |
