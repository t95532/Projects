import { useMemo, useState } from 'react';
import { useStoreState } from '../../app/StoreProvider.tsx';
import { StorageNotice, Loading } from '../../app/StorageNotice.tsx';
import { Page } from '../../components/Page.tsx';
import { Button, ButtonLink } from '../../components/ui/Button.tsx';
import { inputClass } from '../../components/ui/field.tsx';
import { Tabs } from '../../components/ui/Overlay.tsx';
import { useResumeList } from '../library/useResumeList.ts';
import { useResumeSearch, type ResumeSelection } from './useResumeSearch.ts';
import { LiveListings } from './LiveListings.tsx';
import { emptyFilters, type Filters } from './jobSearch.ts';
import { CareerDirectory } from './CareerDirectory.tsx';
import type { LocalStore } from '../../repositories/local/store.ts';

const experienceLevels = ['Fresher', 'Mid-level', 'Senior', 'Manager', 'Director', 'Executive'];
type PickerProps = { selected: ResumeSelection; onChange: (id: string) => void };
type Submitted = Omit<Filters, 'role' | 'resumeSkills'> & { role: string | null };
const initial: Submitted = { ...emptyFilters, role: null };
const jobInputClass = `${inputClass} font-normal focus:outline-3 focus:outline-solid focus:outline-focus focus:outline-offset-2`;

function ResumeOptions({ store, selected, onChange }: PickerProps & { store: LocalStore }) {
  const { state } = useResumeList(store);
  if (state.status === 'loading') return <Loading label="Loading your resumes" />;
  if (state.status === 'error') return <p role="alert">{state.message}</p>;
  if (!state.items.length)
    return (
      <ButtonLink variant="secondary" href="/resumes">
        Create or import a resume
      </ButtonLink>
    );
  return (
    <label className="block max-w-md text-sm font-semibold">
      Resume
      <select className={jobInputClass} value={selected.id} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose a resume</option>
        {state.items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.title}
            {item.targetRole ? ' · ' + item.targetRole : ''}
          </option>
        ))}
      </select>
    </label>
  );
}

function ResumePicker(props: PickerProps) {
  const state = useStoreState();
  return state.status === 'ready' ? <ResumeOptions {...props} store={state.store} /> : <StorageNotice state={state} />;
}

function ResumeInfo({ selected }: { selected: ResumeSelection }) {
  const { id, criteria } = selected;
  if (!id) return <p>Choose a resume to see matching openings.</p>;
  if (criteria === undefined) return <p>Reading your saved resume…</p>;
  if (!criteria) return <p role="alert">This resume is unavailable. Choose another resume or check My resumes.</p>;
  if (!criteria.role && !criteria.skills.length)
    return <p>This resume has no role or skills to match. Add a headline, a job title or skills in Studio.</p>;
  return (
    <div className="space-y-1 wrap-anywhere">
      {criteria.role && (
        <p>
          Using your {criteria.source} · <strong>{criteria.role}</strong>
        </p>
      )}
      {criteria.skills.length > 0 && (
        <p>
          Resume skills · {criteria.skills.slice(0, 6).join(', ')}
          {criteria.skills.length > 6 ? ' +' + (criteria.skills.length - 6) : ''}
        </p>
      )}
    </div>
  );
}

function Recommendations(props: PickerProps) {
  const { id, criteria } = props.selected;
  const filters = useMemo(
    () => (criteria ? { ...emptyFilters, role: criteria.role, resumeSkills: criteria.skills } : emptyFilters),
    [criteria],
  );
  return (
    <div className="grid gap-4">
      <ResumePicker {...props} />
      <div aria-live="polite">
        <ResumeInfo selected={props.selected} />
      </div>
      {criteria && (criteria.role || criteria.skills.length > 0) ? (
        <LiveListings filters={filters} revision={id + '-' + criteria.revision} />
      ) : null}
    </div>
  );
}

export function JobSearch({ selected, onChange }: PickerProps) {
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [experience, setExperience] = useState('');
  const [useResume, setUseResume] = useState(Boolean(selected.id));
  const [applied, setFilters] = useState<Submitted>(initial);
  const [resumeRole, setResumeRole] = useState<string | null>(null);
  const criteria = useResume ? selected.criteria : null;
  const filters = useMemo<Filters>(
    () => ({
      ...applied,
      role: applied.role ?? criteria?.role ?? '',
      ...(criteria ? { resumeSkills: criteria.skills } : {}),
    }),
    [applied, criteria],
  );
  const ready = !useResume || Boolean(criteria && (criteria.role || criteria.skills.length));
  const blocked = !ready || (useResume && !filters.role && !filters.description && !criteria?.skills.length);
  const [description, setDescription] = useState('');
  const [revision, submitted] = useState(0);
  const summary = [
    filters.role.split(/\s+/).length > 6 || filters.role.length > 70 ? 'Job description' : filters.role,
    criteria?.skills.length ? 'Resume skills' : '',
    filters.description ? 'Job description' : '',
    filters.location,
    filters.level,
  ].filter(Boolean);
  function submit(next: Submitted) {
    setFilters(next);
    submitted((n) => n + 1);
  }
  function apply(roleInput: string | null) {
    submit({
      role: roleInput?.trim() ?? null,
      description: description.trim(),
      location: location.trim(),
      level: experience,
    });
  }
  function choose(id: string) {
    setResumeRole(null);
    onChange(id);
    apply(id ? null : role);
  }
  const draftRole = useResume ? resumeRole : role;
  return (
    <>
      <CareerDirectory />
      <form
        aria-label="Job search"
        className="rounded-card border border-line-subtle bg-surface p-4 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) apply(draftRole);
        }}
      >
        <h2 className="text-xl font-semibold">Job search</h2>
        <p className="mt-1 mb-4 text-sm text-ink-muted">
          Search by title, company or skills, or paste a job description. Your search and resume stay on this device.
        </p>
        <div className="grid gap-4 md:grid-cols-[1.3fr_1fr_1fr]">
          {/* Native labels keep the accessible name stable after Firefox focus changes (JD-UAT-001). */}
          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold">
            Role
            <input
              className={jobInputClass}
              placeholder="e.g. Data Scientist"
              autoComplete="off"
              maxLength={10000}
              value={draftRole ?? criteria?.role ?? ''}
              onChange={(event) => (useResume ? setResumeRole(event.target.value) : setRole(event.target.value))}
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold">
            Location
            <input
              className={jobInputClass}
              placeholder="India, remote or city in posting"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold">
            Experience
            <select
              className={jobInputClass}
              value={experience}
              onChange={(event) => setExperience(event.target.value)}
            >
              <option value="">Any experience</option>
              {experienceLevels.map((value) => (
                <option key={value} value={value}>
                  {value === 'Fresher' ? 'Fresher / entry-level' : value}
                </option>
              ))}
            </select>
          </label>
        </div>
        <details className="mt-3">
          <summary className="w-fit cursor-pointer rounded-control py-3 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-focus">
            {description.trim() ? 'Edit job description' : 'Paste a job description'}
          </summary>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Job description
            <textarea
              className={jobInputClass + ' min-h-32 resize-y'}
              autoComplete="off"
              spellCheck={false}
              maxLength={10000}
              rows={4}
              placeholder="Paste responsibilities, skills or a complete job posting"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <p className="mt-2 text-sm text-ink-muted">
            Leave Role blank to search the description alone. Add a role to prioritize its title.
          </p>
        </details>
        <label className="my-3 flex min-h-11 items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            checked={useResume}
            onChange={(event) => {
              setUseResume(event.target.checked);
              if (!event.target.checked) choose('');
            }}
          />
          Use an existing resume
        </label>
        {useResume && (
          <div className="mb-4">
            <ResumePicker selected={selected} onChange={choose} />
            <div className="mt-2 text-sm text-ink-muted" aria-live="polite">
              {criteria && ready && resumeRole !== null ? (
                <p>Role edited for this search. Your saved resume stays unchanged.</p>
              ) : (
                <ResumeInfo selected={selected} />
              )}
              {ready && (
                <p className="mt-1">Results update when you choose a resume. Edit Role above to change your search.</p>
              )}
              {ready && blocked && <p>Enter a role or restore your resume role to see matching jobs.</p>}
            </div>
            {criteria && ready && (
              <div className="mt-1 flex flex-wrap gap-2">
                {criteria.skills.length > 0 && draftRole !== '' && criteria.role && (
                  <Button
                    type="button"
                    variant="ghost"
                    onPress={() => {
                      setResumeRole('');
                      apply('');
                    }}
                  >
                    Search by skills only
                  </Button>
                )}
                {resumeRole !== null && criteria.role && (
                  <Button
                    type="button"
                    variant="ghost"
                    onPress={() => {
                      setResumeRole(null);
                      apply(null);
                    }}
                  >
                    Restore resume role
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" isDisabled={!ready}>
            Search Jobs
          </Button>
          <Button
            type="button"
            variant="ghost"
            onPress={() => {
              setRole('');
              setLocation('');
              setExperience('');
              setUseResume(false);
              setResumeRole(null);
              onChange('');
              setFilters(initial);
              setDescription('');
              submitted(0);
            }}
          >
            Clear filters
          </Button>
        </div>
      </form>
      <div aria-live="polite" className="text-center wrap-anywhere">
        {!blocked && (revision > 0 || useResume) && (
          <p className="mt-4 font-semibold">Search: {[...new Set(summary)].join(' · ') || 'All opportunities'}</p>
        )}
      </div>
      <div hidden={blocked}>
        <LiveListings
          filters={filters}
          revision={[revision, selected.id, criteria?.revision].join('-')}
          clearLocation={() => {
            setLocation('');
            submit({ ...applied, location: '' });
          }}
        />
      </div>
    </>
  );
}

export function JobsPage() {
  const [id, setSelected] = useState('');
  const selected = useResumeSearch(id);
  const picker = { selected, onChange: setSelected };
  return (
    <Page
      title="Find your next opportunity"
      intro={<p>Explore employer career sites or search remote openings for India.</p>}
    >
      <Tabs
        label="Careers workspace"
        items={[
          { id: 'discover', label: 'Discover Jobs', content: <JobSearch {...picker} /> },
          {
            id: 'recommended',
            label: 'Recommended',
            content: <Recommendations {...picker} />,
          },
          {
            id: 'saved',
            label: 'Saved Jobs',
            content: <p>Saving jobs is planned. For now, bookmark a posting in your browser.</p>,
          },
          {
            id: 'applications',
            label: 'My Applications',
            content: <p>Application tracking is planned. Opening a posting will never mark it as submitted.</p>,
          },
        ]}
      />
    </Page>
  );
}
