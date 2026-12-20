import type { ResumeDocument } from '@applymate/resume-schema';
import { Button } from '../../components/ui/Button.tsx';
import { completeness, type GuidanceTarget } from '../../lib/completeness.ts';

export function CompletenessPanel({ doc, onGo }: { doc: ResumeDocument; onGo: (target: GuidanceTarget) => void }) {
  const { checks, done, percent } = completeness(doc);
  return (
    <section aria-label="Resume completeness" className="rounded-2xl border border-line-subtle bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Resume completeness</h2>
        <strong className="text-2xl text-primary">{percent}%</strong>
      </div>
      <progress
        aria-label="Resume completeness"
        className="my-3 block h-2 w-full overflow-hidden rounded-full accent-primary"
        value={percent}
        max={100}
      />
      <p className="text-sm text-ink-muted">
        {done} of {checks.length} basics covered. Each counts for 25%. Only visible sections count. This measures
        content coverage. ATS checks and Job match are separate.
      </p>
      <ul className="mt-3 divide-y divide-line-subtle">
        {checks.map(({ label, hint, done: covered, target }) => (
          <li key={label} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0 flex-1 basis-48">
              <strong>{label}</strong>
              {!covered && (
                <p className="mt-1 text-sm text-ink-muted">
                  {hint}{' '}
                  {target.kind === 'section' && target.hidden
                    ? 'This section is hidden. Show it to include it.'
                    : target.kind === 'add'
                      ? 'Use Add section in Content.'
                      : ''}
                </p>
              )}
            </div>
            {covered ? (
              <span className="text-sm font-semibold text-success">✓ Covered</span>
            ) : (
              <Button variant="secondary" onPress={() => onGo(target)}>
                Edit {label.toLowerCase()}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <p className="rounded-control bg-surface-sunken p-3 text-sm text-ink-muted">
        {percent === 100
          ? 'Review your details for accuracy and tailor the resume to the role before applying.'
          : 'Summary, links and certifications are optional. You can reach 100% without paid work experience.'}
      </p>
    </section>
  );
}
