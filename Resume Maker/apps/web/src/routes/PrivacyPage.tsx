import { lazy, Suspense } from 'react';
import { Loading } from '../app/StorageNotice.tsx';
import { Page } from '../components/Page.tsx';

// Loaded on demand: the data controls (file picker, dialogs) are only needed on this page.
const DataControls = lazy(async () => {
  const m = await import('../features/data/DataControls.tsx');
  return { default: m.DataControls };
});

const FACTS = [
  {
    q: 'Where is my data stored?',
    a: 'Only in this browser on this device (its local IndexedDB database for this site). ApplyMate AI has no server that receives your resume.',
  },
  {
    q: 'Do I need an account?',
    a: 'No. There is no sign-up and no login.',
  },
  {
    q: 'Is anything sent to AI services?',
    a: 'Never without your explicit permission. AI is optional; when you choose a model running on your own computer, your data does not leave it. Before anything is sent to an external AI provider, you will see exactly what will be sent and must confirm.',
  },
  {
    q: 'How do I move my resumes to another computer?',
    a: 'Download a backup below, then use “Restore from a backup” in ApplyMate on the other computer. The backup file is created on this device and is not uploaded.',
  },
  {
    q: 'How do I delete my data?',
    a: 'Delete individual resumes from My resumes, or use “Delete everything” below to remove all ApplyMate data from this browser in one step. Clearing your browser’s site data for ApplyMate also removes everything.',
  },
] as const;

export function PrivacyPage() {
  return (
    <Page
      title="Privacy"
      intro={<p>Resumes contain personal information. ApplyMate AI is designed to keep it with you.</p>}
    >
      <dl className="max-w-3xl divide-y divide-line-subtle rounded-card border border-line-subtle">
        {FACTS.map((f) => (
          <div key={f.q} className="p-5">
            <dt className="font-semibold text-ink">{f.q}</dt>
            <dd className="mt-1 text-ink-muted">{f.a}</dd>
          </div>
        ))}
      </dl>
      <Suspense
        fallback={
          <div className="mt-10">
            <Loading label="Loading your data controls" />
          </div>
        }
      >
        <DataControls />
      </Suspense>
    </Page>
  );
}
