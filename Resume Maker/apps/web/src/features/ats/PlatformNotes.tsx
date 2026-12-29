/**
 * "Where are you applying?" (Phase 6 M3): notes about one applicant tracking system, ONLY from the vendor's own
 * documentation, with sources and the date checked. Platforms without vendor documentation say so and show nothing
 * else. The file check creates the real PDF and DOCX and compares them with the documented formats and limits.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import { formatBytes, platformFit, PLATFORMS, type FileFormat, type PlatformFit } from '@applymate/ats-engine';
import type { ResumeDocument } from '@applymate/resume-schema';
import { useId, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { SelectField, type Option } from '../../components/ui/SelectField.tsx';
import type { DocumentRenderer } from '../preview/renderClient.ts';

const OPTIONS: Option[] = [
  ...PLATFORMS.filter((p) => p.verified).map((p) => ({ id: p.id, label: p.name })),
  ...PLATFORMS.filter((p) => !p.verified).map((p) => ({ id: p.id, label: `${p.name} (not verified)` })),
];
const FIT_STYLE = { ok: 'text-success', risk: 'text-danger', unknown: 'text-ink-muted' } as const;
const FIT_LABEL = { ok: 'OK', risk: 'Risk', unknown: 'Unknown' } as const;
const FORMAT_NAME: Record<FileFormat, string> = { pdf: 'PDF', docx: 'Word' };
const FIT_GLYPH = { ok: '✓', risk: '×', unknown: '?' } as const;

const readableDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

type FileCheck =
  | { status: 'idle' }
  | { status: 'running' }
  | {
      status: 'done';
      for: ResumeDocument;
      platform: string;
      results: { format: FileFormat; bytes: number; fit: PlatformFit }[];
    }
  | { status: 'error'; message: string };

export function PlatformNotes({ doc, renderer }: { doc: ResumeDocument; renderer: DocumentRenderer }) {
  const ids = useId();
  const [platformId, setPlatformId] = useState<string | null>(null);
  const [check, setCheck] = useState<FileCheck>({ status: 'idle' });
  const platform = PLATFORMS.find((p) => p.id === platformId);

  const runCheck = async () => {
    if (!platform) return;
    setCheck({ status: 'running' });
    try {
      const results = [];
      for (const format of ['pdf', 'docx'] as const) {
        const bytes = (await renderer.render(doc, format)).byteLength;
        results.push({ format, bytes, fit: platformFit(platform, format, bytes) });
      }
      setCheck({ status: 'done', for: doc, platform: platform.id, results });
    } catch (e) {
      setCheck({ status: 'error', message: e instanceof Error ? e.message : 'The check could not be completed.' });
    }
  };

  return (
    <section aria-labelledby={`${ids}-h`} className="flex flex-col gap-3">
      <h3 id={`${ids}-h`} className="font-semibold text-ink">
        Where are you applying?
      </h3>
      <SelectField
        label="Application system (optional)"
        description="Notes come only from each vendor’s own documentation. Employers can change these settings."
        placeholder="Choose a system…"
        options={OPTIONS}
        selectedKey={platformId}
        onSelectionChange={(k) => {
          setPlatformId(typeof k === 'string' ? k : null);
          setCheck({ status: 'idle' });
        }}
      />

      {/* Always present, so screen readers announce the result when it arrives (WCAG 4.1.3). */}
      <p aria-live="polite" className="sr-only">
        {platform && check.status === 'done' && check.platform === platform.id
          ? `File check for ${platform.name} finished. ${check.results.map((r) => `${FORMAT_NAME[r.format]}: ${FIT_LABEL[r.fit.status]}`).join('. ')}.`
          : ''}
      </p>

      {platform && !platform.verified ? (
        <p className="text-sm text-ink-muted">
          We could not find {platform.name}’s own documentation about resume files, so {APP_NAME} has no notes for it
          and does not guess. Every system that documents its formats accepts PDF.
        </p>
      ) : null}

      {platform?.verified ? (
        <div className="flex flex-col gap-3 rounded-control border border-line-subtle bg-canvas p-3">
          <ul className="list-disc pl-5 text-sm text-ink">
            {platform.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <div className="text-sm text-ink-muted">
            <p>
              {platform.sources.length > 1 ? 'Sources' : 'Source'} (checked {readableDate(platform.verifiedOn)}):
            </p>
            <ul className="flex flex-col gap-1 pl-5">
              {platform.sources.map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline underline-offset-2"
                  >
                    {s.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <Button
            variant="secondary"
            className="self-start"
            onPress={() => void runCheck()}
            isPending={check.status === 'running'}
          >
            Check my files for {platform.name}
          </Button>
          {check.status === 'error' ? (
            <p role="alert" className="text-sm text-danger">
              <span aria-hidden="true">× </span>
              {check.message}
            </p>
          ) : null}
          {check.status === 'done' && check.platform === platform.id ? (
            <>
              {check.for !== doc ? (
                <p className="text-sm text-ink-muted">
                  Your resume changed since this check. Check again to update it.
                </p>
              ) : null}
              <ul aria-label={`File check for ${platform.name}`} className="flex flex-col gap-2">
                {check.results.map((r) => (
                  <li key={r.format} className="flex items-start gap-2 text-sm text-ink">
                    <span aria-hidden="true" className={`font-bold ${FIT_STYLE[r.fit.status]}`}>
                      {FIT_GLYPH[r.fit.status]}
                    </span>
                    <span>
                      <span className={`font-semibold ${FIT_STYLE[r.fit.status]}`}>{FIT_LABEL[r.fit.status]}:</span>{' '}
                      {r.format.toUpperCase()} ({formatBytes(r.bytes)}). {r.fit.message}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
