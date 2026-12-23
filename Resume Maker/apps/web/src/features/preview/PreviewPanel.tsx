/**
 * Live preview of the actual PDF, plus downloads (PDF and Word).
 * - Regenerated 300 ms after the last edit, in the render worker; out-of-date results are ignored.
 * - Creating and drawing each have a time limit (renderClient, PdfPages); an error offers "Try again".
 * - "Pages" shows the PDF pages; "Outline" shows the same content as accessible text.
 * - Downloads are blocked while content checks report problems (errors, not suggestions).
 */
import type { ResumeDocument } from '@applymate/resume-schema';
import { lazy, memo, Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { notify } from '../../components/ui/Toast.tsx';
import { downloadBlob } from '../../lib/download.ts';
import { useMediaQuery } from '../../lib/useMediaQuery.ts';
import { OutlineView } from './OutlineView.tsx';
import { documentFileName, RenderCancelledError, type DocumentRenderer } from './renderClient.ts';

const PdfPages = memo(lazy(async () => ({ default: (await import('./PdfPages.tsx')).PdfPages })));

// A shorter pause can submit a PDF for nearly every keystroke during ordinary typing.
export const PREVIEW_DELAY_MS = 300;

const ZOOMS = [
  { value: '0.75', label: '75%' },
  { value: '1', label: 'Fit width' },
  { value: '1.25', label: '125%' },
  { value: '1.5', label: '150%' },
  { value: '2', label: '200%' },
];

type View = 'pages' | 'outline';
/** The latest finished render, and which version of the document it shows. */
type Result =
  | { for: ResumeDocument; bytes: Uint8Array; error?: undefined }
  | { for: ResumeDocument; bytes?: undefined; error: string };

const MIME = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const;

export function PreviewPanel({
  doc,
  renderer,
  blockingProblems,
}: {
  doc: ResumeDocument;
  renderer: DocumentRenderer;
  /** Number of content-check errors; downloads are disabled while > 0. */
  blockingProblems: number;
}) {
  const ids = useId();
  const [view, setView] = useState<View>('pages');
  const [zoom, setZoom] = useState(1);
  /** The hover magnifier is offered only where there is a mouse (desktop and laptop). */
  const hasMouse = useMediaQuery('(hover: hover) and (pointer: fine)');
  const [magnify, setMagnify] = useState(true);
  /** Pages on screen, and for which PDF (status says "Updating…" until the current PDF is drawn). */
  const [drawn, setDrawn] = useState<{ bytes: Uint8Array; pages: number } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [downloading, setDownloading] = useState<'pdf' | 'docx' | null>(null);
  /** Bumped by "Try again" after an error (for example a preview stopped by its time limit). */
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(0);
  const started = useRef(false);

  // Regenerate after a pause in editing; only the newest result is shown.
  useEffect(() => {
    const seq = ++latest.current;
    // Start the initial preview on the next tick. Only subsequent edits need a pause.
    const timer = setTimeout(
      () => {
        started.current = true;
        renderer.render(doc, 'pdf', { key: 'preview' }).then(
          (bytes) => {
            if (seq === latest.current) setResult({ for: doc, bytes });
          },
          (e: unknown) => {
            if (e instanceof RenderCancelledError) return; // a newer preview is on its way
            if (seq === latest.current) {
              setResult({ for: doc, error: e instanceof Error ? e.message : 'The preview could not be created.' });
            }
          },
        );
      },
      started.current ? PREVIEW_DELAY_MS : 0,
    );
    return () => clearTimeout(timer);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- attempt is the Try again trigger: bumping it reruns this
  }, [doc, renderer, attempt]);

  const retry = () => {
    setResult(null);
    setAttempt((n) => n + 1);
  };

  const onPageCount = useCallback((pages: number, bytes: Uint8Array) => setDrawn({ bytes, pages }), []);
  const onDrawError = useCallback((message: string) => setResult((r) => (r ? { for: r.for, error: message } : r)), []);

  // Keep the controls stable while typing. A click always reads the last committed
  // draft, even if its new preview has not started rendering yet.
  const snapshot = useRef({ doc, result });
  useLayoutEffect(() => {
    snapshot.current = { doc, result };
  }, [doc, result]);
  const download = useCallback(
    async (format: 'pdf' | 'docx') => {
      const { doc: current, result: preview } = snapshot.current;
      setDownloading(format);
      try {
        // Documents are immutable. Never reuse bytes for a different edit, or for Word.
        const ready = format === 'pdf' && preview?.for === current ? preview.bytes : undefined;
        const bytes = ready ?? (await renderer.render(current, format));
        downloadBlob(new Blob([bytes.slice()], { type: MIME[format] }), documentFileName(current, format));
      } catch (e) {
        notify({
          tone: 'danger',
          title: `The ${format === 'pdf' ? 'PDF' : 'Word'} file could not be created`,
          description: e instanceof Error ? e.message : '',
        });
      } finally {
        setDownloading(null);
      }
    },
    [renderer],
  );

  const blocked = blockingProblems > 0;
  const downloadControls = useMemo(
    () => (
      <div className="flex flex-wrap gap-2">
        <Button onPress={() => void download('pdf')} isDisabled={blocked} isPending={downloading === 'pdf'}>
          Download PDF
        </Button>
        <Button
          variant="secondary"
          onPress={() => void download('docx')}
          isDisabled={blocked}
          isPending={downloading === 'docx'}
        >
          Download Word
        </Button>
      </div>
    ),
    [blocked, downloading, download],
  );
  // Still showing the previous version while the new one is created.
  const updating =
    result === null ||
    result.for !== doc ||
    (result.bytes !== undefined && view === 'pages' && drawn?.bytes !== result.bytes);
  const pageCount = drawn?.pages ?? 0;

  return (
    <section aria-labelledby={`${ids}-h`} className="flex min-h-0 flex-1 flex-col gap-3" data-preview-panel>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${ids}-h`} className="text-xl font-semibold text-ink">
          Preview
        </h2>
        <div className="flex items-center gap-2 text-sm text-ink-muted" data-testid="preview-status">
          {updating ? <Spinner label="Updating preview" size="sm" /> : null}
          {updating
            ? 'Updating…'
            : result.error
              ? 'Preview unavailable'
              : `${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`}
        </div>
      </div>

      {downloadControls}
      {blocked ? (
        <p className="text-sm text-danger">
          <span aria-hidden="true">× </span>
          Fix the {blockingProblems === 1 ? 'problem' : `${blockingProblems} problems`} listed under Checks before
          downloading.
        </p>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <fieldset className="flex flex-col gap-1">
          <legend className="text-sm font-semibold text-ink">Show</legend>
          <div className="flex gap-1">
            {(['pages', 'outline'] as const).map((v) => (
              <label
                key={v}
                className={`flex min-h-11 cursor-pointer items-center rounded-control px-3 text-sm font-medium has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-focus ${
                  view === v ? 'bg-primary-subtle text-primary' : 'text-ink hover:bg-surface-sunken'
                }`}
              >
                <input
                  type="radio"
                  name={`${ids}-view`}
                  value={v}
                  checked={view === v}
                  onChange={() => setView(v)}
                  className="sr-only"
                />
                {v === 'pages' ? 'Pages' : 'Outline (text)'}
              </label>
            ))}
          </div>
        </fieldset>
        {view === 'pages' ? (
          <div className="flex flex-col gap-1">
            <label htmlFor={`${ids}-zoom`} className="text-sm font-semibold text-ink">
              Zoom
            </label>
            <select
              id={`${ids}-zoom`}
              value={String(zoom)}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="min-h-11 rounded-control border border-line-strong bg-canvas px-3 text-base text-ink focus:outline-3 focus:outline-solid focus:outline-focus"
            >
              {ZOOMS.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {view === 'pages' && hasMouse ? (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={magnify}
              onChange={(e) => setMagnify(e.target.checked)}
              className="size-4 accent-primary"
            />
            Magnify on hover
          </label>
        ) : null}
      </div>

      {!updating && result.error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-control bg-danger-subtle p-3">
          <p role="alert" className="min-w-0 flex-1 text-sm text-danger">
            <span aria-hidden="true">× </span>
            <span className="sr-only">Error: </span>
            The preview could not be created. {result.error}
          </p>
          <Button variant="secondary" onPress={retry}>
            Try again
          </Button>
        </div>
      ) : null}

      {view === 'pages' ? (
        // The pages area takes the height left on screen (the panel is a column inside a screen-high box), so both
        // scrollbars stay visible when zoomed in; the sideways one used to sit below the last page, out of sight. Keyboard users can scroll it: it is focusable and named.
        <section
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable area must be reachable by keyboard (axe scrollable-region-focusable)
          tabIndex={0}
          aria-label="Pages"
          data-pages-viewport
          className={`min-h-60 overflow-auto rounded-card bg-surface-sunken p-3 focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-solid ${updating ? 'opacity-70' : ''}`}
        >
          {result?.bytes ? (
            <Suspense fallback={<Spinner label="Loading the preview" />}>
              <PdfPages
                bytes={result.bytes}
                zoom={zoom}
                magnify={hasMouse && magnify}
                onPageCount={onPageCount}
                onError={onDrawError}
              />
            </Suspense>
          ) : (
            <div className="flex min-h-40 items-center justify-center">
              {updating ? <Spinner label="Creating the preview" /> : null}
            </div>
          )}
        </section>
      ) : (
        <OutlineView resume={doc} />
      )}
    </section>
  );
}
