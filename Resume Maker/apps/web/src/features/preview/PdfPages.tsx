/**
 * Draws the generated PDF's pages with pdf.js (the preview IS the downloadable file; approved decision).
 * pdf.js and its worker load only when a preview is first shown. Pages are drawn into fresh canvases and
 * swapped in when all are ready, so the preview never flickers while the user types.
 *
 * Canvases are images to assistive technology; the Outline view presents the same content as text.
 */
// The legacy build: it includes what older browsers lack (Uint8Array.toHex arrived only in Chrome 140; an
// Android phone failed with "a.toHex is not a function", 2026-12-04). The modern build assumes the newest browsers.
import type * as PdfJsModule from 'pdfjs-dist/legacy/build/pdf.mjs';
import { useEffect, useRef, useState } from 'react';
import { withTimeLimit } from '../../lib/timeLimit.ts';

type PdfJs = typeof PdfJsModule;
let pdfjsPromise: Promise<PdfJs> | undefined;
/** Draws are serialised across the app (one pdf.js document in use at a time). */
let drawQueue: Promise<void> = Promise.resolve();

/**
 * Longest one draw may take (Phase 9 M4). Two pages take under a second on a low-end laptop; without a limit, one
 * draw that never finished kept every later preview at "Updating…" with no error (seen on a loaded run, 2026-12-04).
 * A draw that runs out of time is stopped and the queue moves on.
 */
export const DRAW_TIME_LIMIT_MS = 15_000;
const DRAW_TIMEOUT_MESSAGE = `Drawing the pages took longer than ${DRAW_TIME_LIMIT_MS / 1000} seconds, so it was stopped. Your resume is not affected; choose Try again.`;

function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('../../lib/pdfjsWorker.ts?worker&url'), // pdf.js's worker with the polyfills (N9)
  ]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  });
  return pdfjsPromise;
}

/**
 * First page of a PDF as a small picture (template gallery). Decorative: the surrounding label names the
 * template, so the canvas is hidden from assistive technology.
 */
export function PdfThumbnail({ bytes, widthPx }: { bytes: Uint8Array; widthPx: number }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    let task: ReturnType<PdfJs['getDocument']> | undefined;
    const draw = async () => {
      if (cancelled) return;
      const pdfjs = await loadPdfJs();
      const doc = pdfjs.getDocument({ data: bytes.slice(), enableXfa: false, verbosity: 0 });
      task = doc;
      try {
        const page = await (await doc.promise).getPage(1);
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (widthPx / base.width) * ratio });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.style.width = `${widthPx}px`;
        canvas.style.height = `${Math.round(viewport.height / ratio)}px`;
        canvas.className = 'block bg-white shadow ring-1 ring-line-subtle';
        canvas.setAttribute('aria-hidden', 'true');
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        if (!cancelled) el.replaceChildren(canvas);
      } finally {
        await doc.destroy();
      }
    };
    const stop = () => {
      cancelled = true;
      void task?.destroy();
    };
    drawQueue = drawQueue
      .then(() => withTimeLimit(draw(), DRAW_TIME_LIMIT_MS, DRAW_TIMEOUT_MESSAGE, stop))
      .catch(() => {
        /* a missing thumbnail is not an error the user needs to act on */
      });
    return () => {
      cancelled = true;
    };
  }, [bytes, widthPx]);
  return <div ref={host} data-thumbnail />;
}

export type PdfPagesProps = {
  bytes: Uint8Array;
  /** 1 = fit the panel width. */
  zoom: number;
  /** Called when the pages of ytes are on screen. */
  onPageCount: (n: number, bytes: Uint8Array) => void;
  onError: (message: string) => void;
};

export function PdfPages({ bytes, zoom, onPageCount, onError }: PdfPagesProps) {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // Reuse only the parser worker across sequential renders. Each document
  // and its bytes are still released after drawing. Wait for active draws on exit.
  const parser = useRef<PdfJsModule.PDFWorker | null>(null);
  useEffect(
    () => () => {
      const worker = parser.current;
      parser.current = null;
      if (worker) void drawQueue.then(() => worker.destroy());
    },
    [],
  );

  // Track the available width (fit-to-width rendering, re-rendered on resize).
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.floor(entries[0]?.contentRect.width ?? 0);
      setWidth((prev) => (Math.abs(prev - w) > 8 ? w : prev));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = host.current;
    if (!el || width === 0) return;
    let cancelled = false;
    let timedOut = false;
    let task: ReturnType<PdfJs['getDocument']> | undefined;

    const draw = async () => {
      if (cancelled) return;
      const pdfjs = await loadPdfJs();
      if (cancelled || timedOut) return;
      const worker = (parser.current ??= new pdfjs.PDFWorker());
      const doc = pdfjs.getDocument({ data: bytes.slice(), worker, enableXfa: false, verbosity: 0 });
      task = doc;
      try {
        const pdf = await doc.promise;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const cssWidth = Math.round(width * zoom);
        const pages: HTMLElement[] = [];
        for (let n = 1; n <= pdf.numPages; n++) {
          if (cancelled || timedOut) return;
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (cssWidth / base.width) * ratio });
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          canvas.style.width = `${cssWidth}px`;
          canvas.style.height = `${Math.round(viewport.height / ratio)}px`;
          canvas.className = 'block bg-white shadow-md ring-1 ring-line-subtle';
          canvas.setAttribute('role', 'img');
          canvas.setAttribute('aria-label', `Page ${n} of ${pdf.numPages}`);
          canvas.dataset['page'] = String(n);
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('This browser cannot draw the preview.');
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          pages.push(canvas);
        }
        if (cancelled || timedOut) return;
        el.replaceChildren(...pages);
        onPageCount(pdf.numPages, bytes);
      } finally {
        // Destroy only after this document's own operations have finished: destroying a document in the
        // middle of a render can leave pdf.js unable to finish the next one.
        await doc.destroy();
      }
    };

    // One draw at a time, in order; a superseded draw stops at its next step, and a stuck one is given up on.
    const giveUp = () => {
      timedOut = true;
      void task?.destroy();
    };
    drawQueue = drawQueue
      .then(() => withTimeLimit(draw(), DRAW_TIME_LIMIT_MS, DRAW_TIMEOUT_MESSAGE, giveUp))
      .catch((e: unknown) => {
        // A failed or timed-out parser must never hold up the next preview.
        parser.current?.destroy();
        parser.current = null;
        if (!cancelled) onError(e instanceof Error ? e.message : 'The preview could not be drawn.');
      });

    return () => {
      cancelled = true;
    };
  }, [bytes, zoom, width, onPageCount, onError]);
  return <div ref={host} data-pdf-pages className="flex flex-col items-center gap-4" />;
}
