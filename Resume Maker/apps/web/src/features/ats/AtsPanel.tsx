/**
 * "ATS check" panel (Phase 6). Two parts, never one invented score (owner requirement):
 *  1. Formatting checks on the resume and template, each with why and how to fix.
 *  2. Read-back: the real PDF is generated, its text extracted as a parser would, and compared with the resume.
 * Runs on request ("Check now"): it creates a PDF, so it is not repeated on every keystroke.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import { analyzeExtraction, formattingChecks, type AtsCheck, type ExtractionReport } from '@applymate/ats-engine';
import { buildLayout, TEMPLATES } from '@applymate/layout-engine';
import type { ResumeDocument } from '@applymate/resume-schema';
import { useId, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import type { DocumentRenderer } from '../preview/renderClient.ts';
import { PlatformNotes } from './PlatformNotes.tsx';

const STATUS_LABEL: Record<AtsCheck['status'], string> = { risk: 'Risk', advice: 'Suggestion', pass: 'OK' };
const STATUS_STYLE: Record<AtsCheck['status'], string> = {
  risk: 'text-danger',
  advice: 'text-warning',
  pass: 'text-success',
};
const MEASURE_LABEL = { good: 'OK', check: 'Check', problem: 'Problem' } as const;
const MEASURE_STYLE = { good: 'text-success', check: 'text-warning', problem: 'text-danger' } as const;
const GLYPH = { risk: '×', advice: '!', pass: '✓', good: '✓', check: '!', problem: '×' } as const;

type ReadBack =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'done'; report: ExtractionReport; for: ResumeDocument }
  | { status: 'error'; message: string };

function readBackSummary({ measures }: ExtractionReport): string {
  const review = measures.filter((m) => m.status !== 'good').length;
  return `Read-back test finished: ${measures.length - review} of ${measures.length} checks OK${review ? `, ${review} to review` : ''}.`;
}

export function AtsPanel({ doc, renderer }: { doc: ResumeDocument; renderer: DocumentRenderer }) {
  const ids = useId();
  const template = TEMPLATES[doc.templateId];
  const checks = template ? formattingChecks(doc, template) : [];
  const issues = checks.filter((c) => c.status !== 'pass');
  const passes = checks.filter((c) => c.status === 'pass');
  const [readBack, setReadBack] = useState<ReadBack>({ status: 'idle' });

  const runReadBack = async () => {
    setReadBack({ status: 'running' });
    try {
      const layout = buildLayout(doc);
      const [{ extractPdfText }, bytes] = await Promise.all([
        import('./extractPdfText.ts'),
        renderer.render(doc, 'pdf'),
      ]);
      const text = await extractPdfText(bytes);
      setReadBack({ status: 'done', report: analyzeExtraction(doc, layout, text), for: doc });
    } catch (e) {
      setReadBack({ status: 'error', message: e instanceof Error ? e.message : 'The check could not be completed.' });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-ink-muted">
        Applicant tracking systems (ATS) read your resume before a person does. Real systems differ and vendors do not
        publish how they parse, so {APP_NAME} gives <strong>no overall score</strong>: these are specific, explained
        checks.
      </p>

      <section aria-labelledby={`${ids}-fmt`} className="flex flex-col gap-3">
        <h3 id={`${ids}-fmt`} className="font-semibold text-ink">
          Formatting {issues.length === 0 ? '— no issues found' : `— ${issues.length} to review`}
        </h3>
        <ul className="flex flex-col gap-3">
          {[...issues, ...passes].map((c) => (
            <li key={c.id} className="rounded-control border border-line-subtle bg-canvas p-3">
              <p className="flex items-start gap-2 font-medium text-ink">
                <span aria-hidden="true" className={`font-bold ${STATUS_STYLE[c.status]}`}>
                  {GLYPH[c.status]}
                </span>
                <span>
                  <span className={STATUS_STYLE[c.status]}>{STATUS_LABEL[c.status]}:</span> {c.title}
                </span>
              </p>
              {c.status !== 'pass' ? (
                <div className="mt-1 flex flex-col gap-1 pl-5 text-sm">
                  <p className="text-ink-muted">
                    <span className="font-semibold text-ink">Why: </span>
                    {c.why}
                  </p>
                  <p className="text-ink-muted">
                    <span className="font-semibold text-ink">How to fix: </span>
                    {c.fix}
                  </p>
                  {c.where?.length ? <p className="text-ink-muted">Where: {c.where.join('; ')}</p> : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={`${ids}-rb`} className="flex flex-col gap-3">
        <h3 id={`${ids}-rb`} className="font-semibold text-ink">
          Read-back test
        </h3>
        <p className="text-sm text-ink-muted">
          Creates the real PDF on this device, reads its text the way a parser would, and compares it with what you
          wrote.
        </p>
        <Button
          variant="secondary"
          className="self-start"
          onPress={() => void runReadBack()}
          isPending={readBack.status === 'running'}
        >
          {readBack.status === 'done' ? 'Check again' : 'Check now'}
        </Button>
        {/* Always present, so screen readers announce the result when it arrives (WCAG 4.1.3). */}
        <p aria-live="polite" className="sr-only">
          {readBack.status === 'done' ? readBackSummary(readBack.report) : ''}
        </p>
        {readBack.status === 'done' && readBack.for !== doc ? (
          <p className="text-sm text-ink-muted">Your resume changed since this check. Check again to update it.</p>
        ) : null}
        {readBack.status === 'error' ? (
          <p role="alert" className="text-sm text-danger">
            <span aria-hidden="true">× </span>
            {readBack.message}
          </p>
        ) : null}
        {readBack.status === 'done' ? (
          <ul aria-label="Read-back results" className="flex flex-col gap-3">
            {readBack.report.measures.map((m) => (
              <li key={m.id} className="rounded-control border border-line-subtle bg-canvas p-3">
                <p className="flex items-start gap-2 font-medium text-ink">
                  <span aria-hidden="true" className={`font-bold ${MEASURE_STYLE[m.status]}`}>
                    {GLYPH[m.status]}
                  </span>
                  <span>
                    <span className={MEASURE_STYLE[m.status]}>{MEASURE_LABEL[m.status]}:</span> {m.title} ({m.detail})
                  </span>
                </p>
                <p className="mt-1 pl-5 text-sm text-ink-muted">{m.explanation}</p>
                {m.examples.length ? (
                  <ul className="mt-1 list-disc pl-10 text-sm text-ink-muted">
                    {m.examples.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <PlatformNotes doc={doc} renderer={renderer} />
    </div>
  );
}
