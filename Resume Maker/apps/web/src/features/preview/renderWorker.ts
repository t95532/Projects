/**
 * Document rendering off the main thread: resume → layout IR → PDF (pdfmake) or DOCX (docx).
 * The same renderers and templates as the 99-check document test matrix (TD-004).
 */
import { buildLayout } from '@applymate/layout-engine';
import { renderDocx } from '@applymate/render-docx';
import { BrowserPdfRenderer } from '@applymate/render-pdf/browser';
import caladeaBold from '@applymate/render-pdf/fonts/Caladea-Bold.ttf?url';
import caladeaBoldItalic from '@applymate/render-pdf/fonts/Caladea-BoldItalic.ttf?url';
import caladeaItalic from '@applymate/render-pdf/fonts/Caladea-Italic.ttf?url';
import caladeaRegular from '@applymate/render-pdf/fonts/Caladea-Regular.ttf?url';
import carlitoBold from '@applymate/render-pdf/fonts/Carlito-Bold.ttf?url';
import carlitoBoldItalic from '@applymate/render-pdf/fonts/Carlito-BoldItalic.ttf?url';
import carlitoItalic from '@applymate/render-pdf/fonts/Carlito-Italic.ttf?url';
import carlitoRegular from '@applymate/render-pdf/fonts/Carlito-Regular.ttf?url';
import type { RenderReply, RenderRequest, RenderStarted } from './renderProtocol.ts';
import { enqueue, isRenderRequest } from './renderProtocol.ts';

/** Bundled, same-origin font files (SIL OFL 1.1, THIRD_PARTY_NOTICES.md). */
const FONT_URLS: Record<string, string> = {
  'Carlito-Regular.ttf': carlitoRegular,
  'Carlito-Bold.ttf': carlitoBold,
  'Carlito-Italic.ttf': carlitoItalic,
  'Carlito-BoldItalic.ttf': carlitoBoldItalic,
  'Caladea-Regular.ttf': caladeaRegular,
  'Caladea-Bold.ttf': caladeaBold,
  'Caladea-Italic.ttf': caladeaItalic,
  'Caladea-BoldItalic.ttf': caladeaBoldItalic,
};

const pdf = new BrowserPdfRenderer(async (file) => {
  const url = FONT_URLS[file];
  if (!url) throw new Error(`Unknown font file ${file}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error('A font file could not be loaded. Check your connection and try again.');
  return new Uint8Array(await res.arrayBuffer());
});

// A dedicated worker replies to the page that created it; Worker postMessage has no targetOrigin.
function reply(message: RenderReply | RenderStarted, transfer: Transferable[] = []) {
  globalThis.postMessage(message, { transfer });
}

/** Waiting requests; one runs at a time, so a burst of edits never piles up concurrent renders. */
const queue: RenderRequest[] = [];
let running = false;

globalThis.addEventListener('message', (e: MessageEvent<unknown>) => {
  const req: unknown = e.data;
  if (!isRenderRequest(req)) return;
  for (const old of enqueue(queue, req)) {
    reply({ id: old.id, ok: false, cancelled: true, message: 'Replaced by a newer request.' });
  }
  void drain();
});

async function drain() {
  if (running) return;
  running = true;
  try {
    for (let req = queue.shift(); req; req = queue.shift()) {
      reply({ id: req.id, started: true });
      await handle(req);
    }
  } finally {
    running = false;
  }
}

async function handle(req: RenderRequest) {
  try {
    const layout = buildLayout(req.resume);
    const rendered = req.format === 'pdf' ? await pdf.render(layout) : await renderDocx(layout);
    const bytes = rendered.slice(); // own buffer of exactly this length, so it can be transferred
    reply({ id: req.id, ok: true, bytes }, [bytes.buffer]);
  } catch (err) {
    reply({
      id: req.id,
      ok: false,
      message: err instanceof Error ? err.message : 'The document could not be created.',
    });
  }
}
