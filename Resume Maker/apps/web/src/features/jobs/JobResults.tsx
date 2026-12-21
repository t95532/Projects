import { useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { inputClass } from '../../components/ui/field.tsx';

export type Job = {
  id: string;
  title: string;
  company?: string;
  logoAsset?: string;
  location?: string;
  experience?: string;
  employment?: string;
  workplace?: string;
  salary?: string;
  skills?: string[];
  posted?: string;
  source?: string;
  description?: string;
  compatibility?: number;
  matchReason?: string;
  sharedSkills?: string[];
  titleMatch?: boolean;
  // The source adapter validates the posting identity before passing the URL here.
  posting?: { url: string; approvedHost: string };
};

function postingLink(posting: Job['posting']) {
  if (!posting) return;
  try {
    const url = new URL(posting.url);
    if (
      url.protocol === 'https:' &&
      url.host === posting.approvedHost &&
      !url.username &&
      !url.password &&
      url.pathname !== '/'
    )
      return url.href;
  } catch {
    return;
  }
}

export function JobCard({ job, onSave }: { job: Job; onSave?: (job: Job) => void }) {
  const href = postingLink(job.posting);
  const facts = [job.location, job.workplace, job.employment, job.experience, job.salary].filter(Boolean);
  return (
    <article className="flex min-w-0 flex-col gap-1 rounded-card border border-line-subtle bg-surface p-5 wrap-anywhere">
      {job.logoAsset && /^[a-z0-9_-]+$/i.test(job.logoAsset) && (
        <img src={`/logos/${job.logoAsset}.png`} width={40} height={40} alt="" />
      )}
      {job.matchReason && <p className="mb-1 text-sm font-semibold text-ink-muted">{job.matchReason}</p>}
      <h3 className="text-lg font-semibold text-ink">{job.title}</h3>
      {job.company && <p className="font-medium text-primary">{job.company}</p>}
      {facts.length > 0 && <p className="mt-2 text-sm text-ink-muted">{facts.join(' · ')}</p>}
      {job.sharedSkills?.length ? (
        <p className="mt-2 text-sm text-ink">
          <span className="font-semibold">Skills in common</span> · {job.sharedSkills.slice(0, 5).join(', ')}
          {job.sharedSkills.length > 5 ? ' +' + (job.sharedSkills.length - 5) : ''}
        </p>
      ) : null}
      {job.skills?.length ? <p className="mt-3">Skills: {job.skills.join(', ')}</p> : null}
      {job.compatibility !== undefined && <p>Resume compatibility: {job.compatibility}%</p>}
      {job.description && (
        <details className="mt-3">
          <summary className="cursor-pointer py-3 font-semibold text-primary">Read summary</summary>
          <p className="whitespace-pre-line">{job.description}</p>
        </details>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-3 text-sm">
        <span className="mr-auto text-ink-muted">{[job.source, job.posted].filter(Boolean).join(' · ')}</span>
        {onSave && (
          <Button variant="secondary" onPress={() => onSave(job)}>
            Save job
          </Button>
        )}
        {href && (
          <a
            className="rounded-control bg-primary px-4 py-3 font-semibold text-on-primary"
            aria-label={
              'View opening for ' + job.title + (job.company ? ' at ' + job.company : '') + ' (opens in a new tab)'
            }
            referrerPolicy="no-referrer"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            View opening{' '}
            <svg
              width="14"
              height="14"
              className="ml-1 inline-block"
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m3 13 10-10M4 3h9v9" />
            </svg>
          </a>
        )}
      </div>
    </article>
  );
}

const facets = {
  company: 'Company',
  location: 'Location',
  experience: 'Experience',
  employment: 'Employment type',
  workplace: 'Workplace',
  source: 'Source',
  salary: 'Salary',
  skills: 'Skill',
} as const;
type Facet = keyof typeof facets;
function options(job: Job, key: Facet) {
  const value = job[key];
  return Array.isArray(value) ? value : value ? [value] : [];
}

function FilteredJobs({ jobs }: { jobs: Job[] }) {
  const [filters, setFilters] = useState<Partial<Record<Facet, string>>>({});
  const [titlesOnly, setTitlesOnly] = useState(false);
  const [limit, setLimit] = useState(8);
  const [sort, setSort] = useState(jobs[0]?.source === 'Himalayas' && !jobs[0].matchReason ? 'newest' : 'relevance');
  const keys = Object.keys(facets).filter((key): key is Facet => Object.hasOwn(facets, key));
  const eligible = jobs.filter((job) =>
    keys.every((key) => !filters[key] || options(job, key).includes(filters[key] ?? '')),
  );
  const titles = eligible.filter((job) => job.titleMatch);
  const visible = titlesOnly ? titles : eligible;
  if (sort === 'company') visible.sort((a, b) => (a.company ?? '').localeCompare(b.company ?? ''));
  if (sort === 'newest') visible.sort((a, b) => (b.posted ?? '').localeCompare(a.posted ?? ''));
  if (sort === 'match') visible.sort((a, b) => (b.compatibility ?? -1) - (a.compatibility ?? -1));
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-4">
        {keys.map((key) => {
          if (key === 'experience' && jobs[0]?.source === 'Himalayas') return null;
          const values = [...new Set(jobs.flatMap((job) => options(job, key)))].toSorted();
          if (values.length < 2) return null;
          return (
            <label key={key} className="min-w-0 max-w-full text-sm font-semibold">
              {facets[key]}
              <select
                className={inputClass}
                value={filters[key] ?? ''}
                onChange={(event) => {
                  setLimit(8);
                  setFilters({ ...filters, [key]: event.target.value });
                }}
              >
                <option value="">All</option>
                {values.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          );
        })}
        <label className="min-w-0 max-w-full text-sm font-semibold">
          Sort by
          <select className={inputClass} value={sort} onChange={(event) => setSort(event.target.value)}>
            {(jobs[0]?.matchReason || jobs[0]?.source !== 'Himalayas') && <option value="relevance">Relevance</option>}
            {jobs[0]?.source === 'Himalayas' && <option value="company">Company A–Z</option>}
            {jobs.some((job) => job.posted) && <option value="newest">Newest postings</option>}
            {jobs.some((job) => job.compatibility !== undefined) && <option value="match">Resume compatibility</option>}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <output>
          {visible.length} {visible.length === 1 ? 'result' : 'results'}
        </output>
        {(titlesOnly || (titles.length > 0 && titles.length < eligible.length)) && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={titlesOnly}
              onChange={(event) => {
                setLimit(8);
                setTitlesOnly(event.target.checked);
              }}
            />
            Title matches only ({titles.length})
          </label>
        )}
      </div>
      <div className="grid min-w-0 items-start gap-4 md:grid-cols-2">
        {visible.slice(0, limit).map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
      {visible.length > limit && (
        <div className="text-center">
          <Button variant="secondary" onPress={() => setLimit((n) => n + 8)}>
            Show more jobs
          </Button>
        </div>
      )}
      {!visible.length && <p>No jobs match these filters. Try removing a filter.</p>}
    </div>
  );
}

export type ResultState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; jobs: Job[] };
export function JobResults({ result }: { result: ResultState }) {
  if (result.status === 'loading')
    return (
      <output>
        <Spinner label="Loading jobs" />
      </output>
    );
  if (result.status === 'error')
    return (
      <div role="alert">
        <Notice tone="danger" title="Jobs could not be loaded">
          Try searching again later.
        </Notice>
      </div>
    );
  if (!result.jobs.length) return <output>No jobs match your search. Try fewer filters.</output>;
  return <FilteredJobs jobs={result.jobs} />;
}
