import { lazy, Suspense } from 'react';
import { APP_NAME, APP_TAGLINE } from '@applymate/resume-schema/brand';
import { ButtonLink } from '../components/ui/Button.tsx';
import { Page } from '../components/Page.tsx';
import { IntroDialog } from '../features/intro/IntroDialog.tsx';

const ResumeActions = lazy(async () => ({
  default: (await import('../features/library/ResumeActions.tsx')).ResumeActions,
}));

const PRINCIPLES = [
  {
    title: 'Private by default',
    body: 'Your resume is stored only in this browser. No account, no upload, no tracking of what you write.',
  },
  {
    title: 'What you see is what you download',
    body: 'The preview is the real PDF. You also get a genuine, editable Word document from the same content.',
  },
  {
    title: 'Honest ATS guidance',
    body: 'Clear explanations of how applicant tracking systems may read your resume, without invented vendor scores.',
  },
  {
    title: 'Reuse your contact details',
    body: 'Save your contact details and professional links in My profile to use them in new resumes.',
  },
] as const;

export function LandingPage() {
  return (
    <Page
      title="Build a professional resume, privately"
      documentTitle={`${APP_NAME} — private resume maker`}
      intro={<p>Create, refine and download your resume. Your work is saved in this browser on this device.</p>}
    >
      <section
        aria-labelledby="start-heading"
        className="mt-6 rounded-card border border-line-subtle bg-surface p-5 sm:p-8"
      >
        <h2 id="start-heading" className="text-xl font-semibold text-ink">
          {APP_TAGLINE}
        </h2>
        <p className="mt-2 max-w-prose leading-relaxed text-ink-muted">
          Start from scratch or import a PDF or Word file. Review your changes before downloading.
        </p>
        <div className="mt-6 min-h-11">
          <Suspense fallback={<output>Loading resume tools…</output>}>
            <ResumeActions />
          </Suspense>
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <ButtonLink variant="secondary" href="/resumes">
            Go to my resumes
          </ButtonLink>
          <ButtonLink href="/profile" variant="secondary">
            Set up my profile
          </ButtonLink>
          <IntroDialog />
        </div>
        <p className="mt-4 text-sm text-ink-muted">No account needed. Export to PDF or editable Word for free.</p>
      </section>

      <section aria-labelledby="principles-heading" className="mt-12">
        <h2 id="principles-heading" className="text-xl font-semibold text-ink">
          Build, review and export
        </h2>
        <ul className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <li key={p.title} className="border-t border-line-subtle pt-5">
              <h3 className="font-semibold text-ink">{p.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>
      <section
        aria-labelledby="backup-heading"
        className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line-subtle pt-6"
      >
        <div className="max-w-prose">
          <h2 id="backup-heading" className="font-semibold">
            Keep a copy of your work
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Download a backup to move your resumes to another browser or device.
          </p>
        </div>
        <ButtonLink href="/privacy#your-data" variant="secondary">
          How your data is handled
        </ButtonLink>
      </section>
    </Page>
  );
}
