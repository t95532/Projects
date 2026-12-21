import { useState } from 'react';
import { useStoreState } from '../../app/StoreProvider.tsx';
import { StorageNotice, Loading } from '../../app/StorageNotice.tsx';
import { Page } from '../../components/Page.tsx';
import { Button, ButtonLink } from '../../components/ui/Button.tsx';
import { inputClass } from '../../components/ui/field.tsx';
import { Tabs } from '../../components/ui/Overlay.tsx';
import { useResumeList } from '../library/useResumeList.ts';
import { LiveListings } from './LiveListings.tsx';
import { emptyFilters, type Filters } from './jobSearch.ts';
import { CareerDirectory } from './CareerDirectory.tsx';
import type { LocalStore } from '../../repositories/local/store.ts';

const experienceLevels = ['Fresher', 'Mid-level', 'Senior', 'Manager', 'Director', 'Executive'];
type Selection = { id: string; role: string };
type PickerProps = { selected: Selection; onChange: (value: Selection) => void };
const none = { id: '', role: '' };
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
      <select
        className={jobInputClass}
        value={selected.id}
        onChange={(event) => {
          const item = state.items.find((entry) => entry.id === event.target.value);
          onChange(item ? { id: item.id, role: item.targetRole ?? '' } : none);
        }}
      >
        <option value="">Choose a resume</option>
        {state.items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.title}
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

export function JobSearch({ selected, onChange }: PickerProps) {
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [experience, setExperience] = useState('');
  const [useResume, setUseResume] = useState(Boolean(selected.id));
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [description, setDescription] = useState('');
  const [revision, submitted] = useState(0);
  const summary = [
    filters.role.split(/\s+/).length > 6 || filters.role.length > 70 ? 'Job description' : filters.role,
    filters.description ? 'Job description' : '',
    filters.location,
    filters.level,
  ].filter(Boolean);
  function submit(next: Filters) {
    setFilters(next);
    submitted((n) => n + 1);
  }
  return (
    <>
      <CareerDirectory />
      <form
        aria-label="Job search"
        className="rounded-card border border-line-subtle bg-surface p-4 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          submit({
            role: role.trim() || selected.role,
            description: description.trim(),
            location: location.trim(),
            level: experience,
          });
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
              value={role}
              onChange={(event) => setRole(event.target.value)}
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
              if (!event.target.checked) onChange(none);
            }}
          />
          Use an existing resume
        </label>
        {useResume && (
          <div className="mb-4">
            <ResumePicker selected={selected} onChange={onChange} />
            <p className="mt-2 text-sm text-ink-muted">A selected resume’s target role is used if Role is blank.</p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Search Jobs</Button>
          <Button
            type="button"
            variant="ghost"
            onPress={() => {
              setRole('');
              setLocation('');
              setExperience('');
              setUseResume(false);
              onChange(none);
              setFilters(emptyFilters);
              setDescription('');
              submitted(0);
            }}
          >
            Clear filters
          </Button>
        </div>
      </form>
      <div aria-live="polite" className="text-center wrap-anywhere">
        {revision > 0 && (
          <p className="mt-4 font-semibold">Search: {[...new Set(summary)].join(' · ') || 'All opportunities'}</p>
        )}
      </div>
      <LiveListings
        filters={filters}
        revision={revision}
        clearLocation={() => {
          setLocation('');
          submit({ ...filters, location: '' });
        }}
      />
    </>
  );
}

export function JobsPage() {
  const [selected, setSelected] = useState(none);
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
            content: (
              <div className="grid gap-4">
                <ResumePicker {...picker} />
                {selected.role.trim() ? (
                  <>
                    <p>
                      Openings matching your target role of <strong>{selected.role}</strong>.
                    </p>
                    <LiveListings filters={{ ...emptyFilters, role: selected.role }} />
                  </>
                ) : (
                  <p>
                    {selected.id
                      ? 'Add a target role to your resume to see matching openings.'
                      : 'Choose a resume to find openings based on its target role.'}
                  </p>
                )}
              </div>
            ),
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
