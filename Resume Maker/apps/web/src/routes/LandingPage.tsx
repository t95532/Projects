import { ButtonLink } from '../components/ui/Button.tsx';
import { Notice } from '../components/ui/Notice.tsx';
import { Page } from '../components/Page.tsx';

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
    title: 'AI that stays optional',
    body: 'Everything works without AI. When you want help, use free models running on your own computer.',
  },
] as const;

export function LandingPage() {
  return (
    <Page
      title="Build a professional resume, privately"
      documentTitle="ApplyMate AI — private resume maker"
      intro={<p>Create polished PDF and editable Word resumes in your browser. Your data never leaves your device.</p>}
    >
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/resumes">Go to my resumes</ButtonLink>
        <ButtonLink href="/privacy" variant="secondary">
          How your data is handled
        </ButtonLink>
      </div>

      <div className="mt-8 max-w-3xl">
        <Notice title="Early preview">
          ApplyMate AI is in active development. You can already create and organise resumes; the editor for filling in
          their content, and PDF and Word downloads, are being built next.
        </Notice>
      </div>

      <section aria-labelledby="principles-heading" className="mt-12">
        <h2 id="principles-heading" className="text-xl font-semibold text-ink">
          Built on four principles
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <li key={p.title} className="rounded-card border border-line-subtle bg-surface p-5">
              <h3 className="font-semibold text-ink">{p.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
