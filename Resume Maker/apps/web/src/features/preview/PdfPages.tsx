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
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { lensFor, MAGNIFY, panelSize, sourceRect } from './magnifier.ts';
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
  /** Show the hover magnifier (mouse only; the caller checks that the device has one). */
  magnify?: boolean;
  /** Called when the pages of ytes are on screen. */
  onPageCount: (n: number, bytes: Uint8Array) => void;
  onError: (message: string) => void;
};

/** Longest side of the sharper page picture drawn for the magnifier, in device pixels (memory on small laptops). */
const MAGNIFIER_MAX_PX = 2400;

export function PdfPages({ bytes, zoom, magnify = false, onPageCount, onError }: PdfPagesProps) {
  const host = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [magnifier] = useState(createMagnifier);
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
    const el = sheet.current;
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
        magnifier.reset(bytes);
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
  }, [bytes, zoom, width, magnifier, onPageCount, onError]);
  // The host only measures the width. The pages sit in a sheet that is as wide as the widest page and centred
  // while it fits; zoomed wider than the panel it starts at the left edge, so every side can be scrolled to.
  // (Centring an overflowing page cut off its left side, out of scroll reach: owner report, 2026-12-23.)
  return (
    <div ref={host} data-pdf-pages>
      <div
        ref={sheet}
        className="mx-auto flex w-fit flex-col gap-4"
        onPointerMove={magnify ? magnifier.move : undefined}
        onPointerLeave={magnify ? magnifier.hide : undefined}
      />
      {magnify ? <MagnifierLayer magnifier={magnifier} /> : null}
    </div>
  );
}

/**
 * Hover magnifier, like a shop's product photo: a lens follows the mouse over a page and a panel in the middle of the
 * screen shows that part enlarged ({@link MAGNIFY}×). A sharper picture of the page is drawn on first hover so the
 * enlargement stays crisp. Purely visual (hidden from assistive technology); Zoom and Outline remain the accessible
 * ways to read the page. It never takes pointer events, so it cannot block clicks.
 *
 * A plain object made once per page view: its state lives outside React and changes on every mouse move.
 */
function createMagnifier() {
  let lens: HTMLDivElement | null = null;
  let panel: HTMLDivElement | null = null;
  let view: HTMLCanvasElement | null = null;
  let bytes: Uint8Array | null = null;
  let sharp = new Map<number, HTMLCanvasElement | 'pending'>();
  let last: { canvas: HTMLCanvasElement; x: number; y: number } | null = null;
  let frame = 0;

  const hide = () => {
    last = null;
    cancelAnimationFrame(frame);
    if (lens) lens.hidden = true;
    if (panel) panel.hidden = true;
  };

  /** Draws page n again at MAGNIFY× (capped), off screen, then repaints if the mouse is still there. */
  const requestSharp = (n: number, cssWidth: number) => {
    const forBytes = bytes;
    if (!forBytes) return;
    sharp.set(n, 'pending');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const draw = async () => {
      const pdfjs = await loadPdfJs();
      const doc = pdfjs.getDocument({ data: forBytes.slice(), enableXfa: false, verbosity: 0 });
      try {
        const page = await (await doc.promise).getPage(n);
        const base = page.getViewport({ scale: 1 });
        const wanted = (cssWidth * MAGNIFY * ratio) / base.width;
        const longest = Math.max(base.width, base.height) * wanted;
        const viewport = page.getViewport({ scale: wanted * Math.min(1, MAGNIFIER_MAX_PX / longest) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        if (bytes !== forBytes) return;
        sharp.set(n, canvas);
        if (last) paint();
      } finally {
        await doc.destroy();
      }
    };
    drawQueue = drawQueue
      .then(() => withTimeLimit(draw(), DRAW_TIME_LIMIT_MS, DRAW_TIMEOUT_MESSAGE, () => undefined))
      .catch(() => {
        /* the magnifier keeps using the on-screen picture */
      });
  };

  function paint() {
    const at = last;
    if (!at || !lens || !panel || !view || !at.canvas.isConnected) return;
    const page = at.canvas.getBoundingClientRect();
    const area = lensFor(page, at.x, at.y, panelSize(window.innerWidth, window.innerHeight));
    const n = Number(at.canvas.dataset['page']);
    const better = sharp.get(n);
    if (better === undefined) requestSharp(n, page.width);
    const source = better instanceof HTMLCanvasElement ? better : at.canvas;
    const from = sourceRect(page, area, source.width, source.height);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(area.width * MAGNIFY);
    const h = Math.round(area.height * MAGNIFY);
    if (view.width !== Math.round(w * ratio)) view.width = Math.round(w * ratio);
    if (view.height !== Math.round(h * ratio)) view.height = Math.round(h * ratio);
    view.style.setProperty('width', `${w}px`);
    view.style.setProperty('height', `${h}px`);
    const ctx = view.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.drawImage(source, from.left, from.top, from.width, from.height, 0, 0, view.width, view.height);
    lens.style.setProperty('left', `${area.left}px`);
    lens.style.setProperty('top', `${area.top}px`);
    lens.style.setProperty('width', `${area.width}px`);
    lens.style.setProperty('height', `${area.height}px`);
    lens.hidden = false;
    panel.hidden = false;
  }

  return {
    hide,
    move: (e: ReactPointerEvent<HTMLDivElement>) => {
      const canvas = e.target;
      if (e.pointerType !== 'mouse' || !(canvas instanceof HTMLCanvasElement) || !canvas.dataset['page']) {
        hide();
        return;
      }
      last = { canvas, x: e.clientX, y: e.clientY };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    },
    /** New pages on screen: sharper pictures of earlier ones show an older version. */
    reset: (next: Uint8Array) => {
      bytes = next;
      sharp = new Map();
      hide();
    },
    attachLens: (el: HTMLDivElement | null) => {
      lens = el;
    },
    attachPanel: (el: HTMLDivElement | null) => {
      panel = el;
    },
    attachView: (el: HTMLCanvasElement | null) => {
      view = el;
    },
  };
}

function MagnifierLayer({ magnifier }: { magnifier: ReturnType<typeof createMagnifier> }) {
  // Hidden on any scroll (the lens is placed in screen coordinates) and when switched off or unmounted.
  useEffect(() => {
    const hide = magnifier.hide;
    window.addEventListener('scroll', hide, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', hide, { capture: true });
      hide();
    };
  }, [magnifier]);
  const { attachLens, attachPanel, attachView } = magnifier;
  return createPortal(
    <>
      <div
        ref={attachLens}
        hidden
        aria-hidden="true"
        data-magnifier-lens
        className="pointer-events-none fixed z-50 rounded-sm border-2 border-primary bg-primary/10"
      />
      <div
        ref={attachPanel}
        hidden
        aria-hidden="true"
        data-magnifier
        className="pointer-events-none fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-card bg-white shadow-2xl ring-1 ring-line-strong"
      >
        <canvas ref={attachView} className="block" />
      </div>
    </>,
    document.body,
  );
}
