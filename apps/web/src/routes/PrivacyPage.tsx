import { Page } from '../components/Page.tsx';

const FACTS = [
  {
    q: 'Where is my data stored?',
    a: 'Only in this browser on this device. ApplyMate AI has no server that receives your resume.',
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
    a: 'You will be able to export a complete backup file and import it on any browser or computer.',
  },
  {
    q: 'How do I delete my data?',
    a: 'You will be able to delete individual resumes or erase all ApplyMate data from this browser in one step. Clearing your browser’s site data for ApplyMate also removes everything.',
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
      <p className="mt-6 max-w-3xl text-sm text-ink-muted">
        Resumes you create are stored only in this browser’s local database (IndexedDB) for this site. Backup download,
        restore and “delete everything” controls will appear on this page in an upcoming update. Until then, you can
        delete individual resumes from My resumes.
      </p>
    </Page>
  );
}
