# Job Discovery & Application Intelligence

## Pages pilot · 21 December 2026

Open [Careers](https://t95532.github.io/Projects/jobs/) before Privacy. The [company directory](CAREER_LINKS.md) opens 81 employers’ own sites. Discover Jobs separately lists recent remote vacancies explicitly open to India. Coverage is a sample from one source. A directory entry does not guarantee a listing. JD-01 automated development UAT was accepted. JD-02 is in Pages UAT. Production approval, saving jobs, application tracking and broader matching remain open.

Use Role for a title, employer, skill or keywords. For a longer search choose **Paste a job description**. Leave Role empty to use only the description, or add a title to prioritize it. **Relevance** ranks title matches before related roles and skill overlap. The labels under each search explain the match. Choose **Title matches only** to hide alternatives when a mix is available. The current list covers a sample of remote positions open to people in India. It does not contain every active vacancy.

Location matches India, remote or text in the title or summary. Experience uses provider levels. Fresher covers entry-level and internships. Employer and employment type filters appear when available. All filters run locally. Results link to the exact job on Himalayas, where availability and requirements must be confirmed. Opening a listing never submits or records an application.

## Search with a saved resume

Under **Discover Jobs**, check **Use an existing resume** and select a document. Results update immediately. The role comes from the target role, then a professional headline, the current or most recent visible job, or a visible project role. The same selection carries into **Recommended**. A document with no usable role or skills shows guidance.

- Matching uses technical skill groups, project and experience technologies and recognized skills in the headline, visible summary and bullets. Up to 40 distinct skills are used. Listings with matching titles are ranked by shared skills. **Skills in common** shows the evidence. Related titles and categories may follow.
- Without a role, a listing needs at least one matching skill. **Search by skills only** also lets you try other titles. Short skill names may be ambiguous and the source may omit some skills.
- You can edit Role and press **Search Jobs** for a one-off change or use **Restore resume role**. Location, experience and pasted descriptions stay active in Discover Jobs. Unchecking the box restores the previous manual role. **Clear filters** removes the selection.
- All matching happens in this browser. The job search does not use the name, contact fields, employer fields or hidden sections. It never changes the stored resume or attaches it to a vacancy.

## Source, freshness and privacy

- The [Himalayas API](https://himalayas.app/api) and [terms, section 113](https://himalayas.app/terms) permit the site's own commercial display with a visible source link and unchanged application links. No syndication, structured job exports, unauthorised employer scraping or external sharing. Use only public, keyless requests.
- Only the Pages build fetches data. It checks up to 30 fixed India queries in sequence, combining recent postings, entry-level positions and relevance searches across technology, operations, finance, health, sales, HR and other roles. It extracts skill names from job text using the existing skills dictionary. Raw HTML stays out of the published data. Stop on a failed request including rate limits. A validated partial list is flagged. A completely empty or invalid upstream response fails publication and preserves the last deployment. Review the deploy job and retry manually after recovery.
- The approved schedule targets 07:53 IST daily (02:23 UTC) on the original public repository with standard Ubuntu runners. Push and manual builds also refresh. Existing gates still apply. Runs may be delayed or disabled after inactivity. Check the [workflow](https://github.com/t95532/Projects/actions/workflows/applymate.yml) and the displayed timestamp. No paid API, new platform or Cloudflare deployment. See [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) and [schedule limits](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
- The browser loads the latest published data from this site on entry, reconnect or Refresh listings. No live query goes to the provider. Search text, pasted descriptions, resumes and selected role stay in the browser. No job data is stored in the service worker cache. Job expiry and snapshot age are rechecked while the page is open. Show a warning after one day and hide listings at seven days. No fabricated fallback.
- Review the [pilot evidence](JD02_REVIEW.md). Previous [provider review](JD02A_REVIEW.md) and [employer registry](EMPLOYER_REGISTRY.md) remain research material.

See [scope](REQUIREMENTS.md), [milestones](DEVELOPMENT_ROADMAP.md), [design](ARCHITECTURE.md), [sources](DATA_SOURCE_FEASIBILITY.md), [verification](TESTING_STRATEGY.md) and [log](DEVELOPMENT_LOG.md).
