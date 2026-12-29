import { APP_NAME } from '@applymate/resume-schema/brand';
import { lazy, Suspense } from 'react';
import { Loading } from '../app/StorageNotice.tsx';
import { Page } from '../components/Page.tsx';

// Loaded on demand: the data controls (file picker, dialogs) are only needed on this page.
const DataControls = lazy(async () => {
  const m = await import('../features/data/DataControls.tsx');
  return { default: m.DataControls };
});

/** Only on the Cloudflare Pages site, which counts visits (apps/web/visitCounting.ts). */
const VISIT_COUNTING = import.meta.env['VITE_VISIT_COUNTING'] === true;

const FACTS = [
  {
    q: 'Where is my data stored?',
    a: `Only in this browser on this device (its local IndexedDB database for this site). ${APP_NAME} has no server that receives your resume.`,
  },
  {
    q: 'Do I need an account?',
    a: 'No. There is no sign-up and no login.',
  },
  {
    q: 'Is anything sent to AI services?',
    a: 'The current app processes your resume on this device. AI assistance is planned for a future version.',
  },
  {
    q: 'How does job search work?',
    a: 'Careers loads recent remote jobs from this site while online. When you select a resume, Careers uses its target role, headline, visible experience, projects and skills to rank jobs in this browser. Your contact information is excluded. Opening a posting or a company link takes you to another site with its own privacy policy. No resume is attached or sent.',
  },
  {
    q: 'Does it work without internet?',
    a: `Yes, after your first visit in this browser. ${APP_NAME} keeps a copy of its own program files (not your resumes) so it can open and make PDF and Word files offline. New versions download automatically when you are online. Close all open tabs for this site and reopen it to use the update.`,
  },
  {
    q: 'Does anyone see my IP address?',
    a: 'Yes, the company that hosts this site does, as with any website. It uses technical details such as your IP address and browser type to deliver the pages and keep the site secure, and may keep them in its logs. It never receives your resumes or anything you type.',
  },
  ...(VISIT_COUNTING
    ? [
        {
          q: 'Do you count visitors?',
          a: 'Yes, anonymously. This site uses Cloudflare Web Analytics to count visits, which pages are opened, and the country and type of device. It uses no cookies, does not identify you, and never receives your resumes or anything you type. If an ad blocker stops it, the app works the same.',
        },
      ]
    : []),
  {
    q: 'How do I move my resumes to another computer?',
    a: `Download a backup below, then use “Restore from a backup” in ${APP_NAME} on the other computer. The backup file is created on this device and is not uploaded.`,
  },
  {
    q: 'How do I delete my data?',
    a: `Delete individual resumes from My resumes, or use “Delete everything” below to remove all ${APP_NAME} data from this browser in one step. Clearing your browser’s site data for ${APP_NAME} also removes everything.`,
  },
] as const;

export function PrivacyPage() {
  return (
    <Page
      title="Privacy"
      intro={<p>Manage the resumes saved in this browser, download a backup or restore your work.</p>}
    >
      <a
        href="#your-data"
        className="mb-6 inline-flex min-h-11 items-center rounded-control font-semibold text-primary underline underline-offset-4"
      >
        Go to backup, restore and storage controls
      </a>
      <dl className="max-w-3xl divide-y divide-line-subtle">
        {FACTS.map((f) => (
          <div key={f.q} className="py-5">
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
