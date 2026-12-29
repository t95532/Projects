# ProgressMiles — ATS Compatibility

| | |
|---|---|
| Last updated | 2026-11-26 (Phase 6, milestone 1) |
| Related | [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) TD-012 · [DOCUMENT_GENERATION.md](DOCUMENT_GENERATION.md) |

## 1. Principles

- **No invented score.** Applicant tracking systems (ATS) are built by many vendors, configured by each employer, and their parsers are not published. A single "ATS score" would claim a precision nobody has, so ProgressMiles never shows one.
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

Open **Review → Job match** in Studio. Paste a job ad or read a text PDF, DOCX or UTF-8 TXT locally. File limits are 10 MB, the first 10 PDF pages and 20,000 characters. Review extracted text before acting. Scanned files require pasted text. The ad stays in memory on this device. Reloading or leaving the editor clears it.

- **Skills:** a curated list (`skills.ts`, about 290 skills and 860 names) with alternative names (k8s → Kubernetes, GNM → Registered Nurse, books of accounts → Bookkeeping). Since Phase 9 M3 it covers healthcare, sales, finance and accounting, education, operations and logistics, customer service, marketing and HR as well as technology. Matching is whole-term and symbol-aware (C++, C#, .NET, Node.js). Short names and names that are also ordinary words (Swift, Spring, Excel, Outlook…) match only with their capitalisation, and "Go" only as Golang / Go language. Names that overlap ("communication skills") count as one mention.
- **Importance:** from the ad's headings ("Requirements", "Eligibility", "About you", "Desired candidate profile" → required; "Nice to have", "Desired skills", "Desirable" → preferred; "Essential functions" → the duties) and from cues in the text ("is a plus", "an added advantage", "would be beneficial", "must", "mandatory"). Each part of a line is read on its own: "Required: SQL. Preferred: Python", "Python, Excel (Tableau is a plus)" and "…, ideally in D2C" give each skill its own level. Benefits, perks, salary and how-to-apply sections are ignored. A line that names a skill, and a bullet point, are never taken as headings.
- **Coverage, shown in the panel (Phase 9 M3):** the requirement lines that name no skill on the list are listed under **Check these yourself**, as written in the ad. When fewer than half of at least three requirement lines name a listed skill, the panel says plainly that most of the ad is outside the list, so the result says little about fit.
- **Where in the resume:** for each skill, the sections that show it (skills, experience, projects, headline…).
- **Experience asked for:** phrases like "3+ years of experience", "3 years' experience" and "3+ years in procurement", quoted as written.
- **Honesty:** missing skills come with "only add a skill you really have" advice. Confirm each addition to Technical Skills or Soft Skills. Hidden sections remain hidden. Dismissal hides a suggestion for this ad and leaves the denominator unchanged.
- **RG-06 skill coverage.** Divide distinct recognised skills present in visible resume text by all distinct recognised skills in the analysed ad. Round to the nearest whole percent and omit the percentage when the denominator is zero. Required gaps are shown separately. This is a keyword measure only. It says nothing about competence or hiring outcomes. PySpark and Apache Spark are tracked separately. MLflow is recognised.
- **Tailoring.** Create a named copy before editing to preserve the current version. The copy uses fresh record identifiers. Only the current resume content is copied, and the ad passes to the new editor in memory. Confirmed edits support undo, redo and local autosave. Optional summary, work and project prompts point to the corresponding sections. Review and write your own evidence. No work history is generated.
- **Limitation, shown in the panel:** only skills on the list are recognised, by the names on the list ("Prospect into accounts" is not "Prospecting"); the user should read the ad too.
- **Measured (Phase 9 M3, `tests/job-match/`):** 16 job ads for invented employers in eight fields, each with a hand-written answer key (every skill the ad asks for, and its importance). Before M3: 34% of requirements recognised on the tuning set and 25% on the held-out set; a nursing ad 0 of 12. After M3, first run of the held-out set, which the list and analyzer were not tuned on (the honest figure): **61 of 77 requirements recognised (79%), importance right for 60, 1 false find, experience 7 of 7.** Weakest: an online English tutor ad (1 of 5) and an ICU nurse ad (7 of 12). The same author wrote both sets and the list, so unseen ads will do somewhat worse. Speed: about 2 ms for a typical ad, 57 ms for the 20,000-character maximum (development laptop).

## 5. Platform notes (`packages/ats-engine/src/platforms.ts`)

In the ATS check, **Where are you applying?** lets the user pick an application system.

- **Verified systems** (vendor's own documentation, read on 2026-11-26): Greenhouse, Lever, Workable, SAP SuccessFactors, Breezy HR, Recruitee, Zoho Recruit, Oracle Taleo, Ashby. Each note shows the facts as the vendor states them and links to the source pages. The research log, with what each page says, is [ATS_PLATFORM_SOURCES.md](ATS_PLATFORM_SOURCES.md).
- **Not verified:** iCIMS, Workday, SmartRecruiters, BambooHR, Teamtailor. No vendor documentation was found, so ProgressMiles shows no facts for them and says so. Third-party blogs are not used.
- **File check:** creates the real PDF and DOCX and compares each with the system's documented formats and size limit (for example Greenhouse cannot parse resumes over 2.5 MB; Workable's resume limit is 5 MB). Where the vendor documents nothing, the result is "Unknown", never a guess.
- **Kept honest by tests:** every source URL in `platforms.ts` must also be in the research log, and an unverified system must have no facts, formats or limits.
- **Limits:** employers can change their own settings, and vendor pages change; each note shows the date it was checked. Notes should be re-checked before each release.

## 6. Importing an existing resume (`packages/ats-engine/src/importResume.ts`, `importSources.ts`)

**Import a resume…** on the My resumes page reads a PDF or Word (.docx) file on this device and creates a draft resume after the user reviews what was found. Nothing is uploaded, and nothing is saved until the user chooses **Create resume from import**.

- **Reading the file:** PDF text comes from pdf.js and is rebuilt into lines in content order; a date pushed to the right edge stays a separate piece. Two-column pages (a sidebar on either side) are read one column at a time when the page has a clear column gap with prose on both sides; a narrow column of dates, places or labels (dates on the right, Europass, LaTeX) stays one layout (Phase 9 M2). Word files are read with their page header and footer (templates put the name and contact details there) and each text box once (Word stores two copies); they are opened with the browser's own decompression (no extra library); paragraph styles, including custom styles based on Word headings, give font sizes and headings. The format is detected from the file's first bytes, not its name. Limits: 10 MB, 10 PDF pages. Old `.doc` files, scanned PDFs (images of text) and password-protected PDFs are refused with an explanation.
- **Understanding it:** the name is the largest text near the top (or the Word "Title"); contact details are read from the lines before the first heading or from a "Contact" section; headings are recognised by name (about 80 common variants) or by being larger or in capitals; entries are split by dates and bullet points; wrapped bullets and wrapped lists are joined back; on a new page, text without a heading goes back to the section in the same column (two-column layouts).
- **Honesty:** every text comes from the file and is marked `imported`. Text that cannot be placed is kept in an **Imported text to review** section, never dropped. The review dialog lists what was found and what to check (for example "Check each job title and employer: resumes order them differently, so they may be swapped").
- **Verified on real files:** every template × the two main test resumes is rendered to a real PDF and a real DOCX and imported back: name, email, phone, job titles, employers, dates, bullet counts, education and every skill must come back exactly (56 combinations). For all three test resumes, including the edge cases, every visible text must be found somewhere in the import (14 templates × PDF and DOCX). Hand-written layouts in other common styles (title and employer on one line, "-" bullets, Word heading styles) are covered by unit tests.
- **Measured on other tools' layouts (Phase 9 M2, `tests/documents/import-accuracy.test.ts`):** 24 test resumes for invented people, built as real files in layouts typical of Word templates (styles, page header and footer, tables, text boxes), Google Docs, Canva-style two columns, LaTeX, Europass, academic CVs and Indian form-like CVs, scored field by field. The honest figures are the **first runs of the held-out sets**, which the importer had not been tuned on: round 1, jobs recognised in 7 of 16 cases and text kept 105 of 114; round 2 (after the round-1 fixes), jobs 10 of 12, bullets 6 of 12, name and city 5 of 6, education, skills, email, phone and languages all correct. All sets pass every measure now, but they were all used for tuning since, so that is not an estimate for unseen files. The test fails if any measure drops.
- **Limits:** resumes from other tools vary widely, and the test files were built here to imitate those tools, not exported from them; files from the tools themselves are the next honest check. Structure is inferred from common layouts, so job titles, employers and dates must be checked. Bold text, links inside sentences and photos are not imported. Not covered: three or more columns, skill bars and ratings drawn as graphics, non-Latin scripts, scanned PDFs.

## 7. Planned (Phase 6)

All Phase 6 milestones are complete.

| Milestone | Scope |
|---|---|
| (done) 4 | Import of an existing PDF or DOCX resume (uses the same extraction code) |
