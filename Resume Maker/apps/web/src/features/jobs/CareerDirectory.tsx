import { useState } from 'react';
import { inputClass } from '../../components/ui/field.tsx';

// Manually reviewed links only. See docs/job-discovery/CAREER_LINKS.md.
// Never populate these URLs from a feed, search criteria or resume data.
const employers = [
  { name: 'HP', scope: 'Global careers', url: 'https://apply.hp.com/careers' },
  { name: 'IBM', scope: 'India job search', url: 'https://www.ibm.com/in-en/careers/search' },
  {
    name: 'Microsoft',
    scope: 'Careers in India',
    url: 'https://careers.microsoft.com/v2/global/en/locations/india.html',
  },
] as const;

export function CareerDirectory() {
  const [query, setQuery] = useState('');
  const matches = employers.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section aria-label="Company career sites" className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Company career sites</h2>
        <label className="flex w-full min-w-0 flex-col gap-1.5 text-sm font-semibold sm:max-w-64">
          Find a company
          <input
            placeholder="Company name"
            autoComplete="off"
            className={`${inputClass} font-normal focus:outline-3 focus:outline-solid focus:outline-focus focus:outline-offset-2`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        Open an employer’s site in a new tab to check current openings. Your search and resume stay here.
      </p>
      <output className="mt-3 block text-sm text-ink-muted">
        {query &&
          (matches.length
            ? `${matches.length} ${matches.length === 1 ? 'company' : 'companies'}`
            : 'No company found. Try another name or clear the search.')}
      </output>
      {matches.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {matches.map(({ name, scope, url }) => (
            <li
              key={name}
              className="min-w-0 rounded-card border border-line-subtle bg-surface px-4 pb-4 pt-2 wrap-anywhere"
            >
              <a
                className="inline-flex min-h-11 items-center rounded-control font-semibold text-primary underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-focus"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                aria-label={`${name} Careers (opens in a new tab)`}
              >
                {name} Careers
              </a>
              <p className="text-sm">{scope}</p>
              <p className="mt-1 text-sm text-ink-muted">{new URL(url).hostname}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
