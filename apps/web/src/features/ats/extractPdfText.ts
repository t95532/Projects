/**
 * Reads the text of a generated PDF the way a parser would (content order, page by page), with pdf.js.
 * Same method as the document tests (tests/documents/inspect.ts), so the app reports what was tested.
 */
import type * as PdfJsModule from 'pdfjs-dist';

let pdfjs: Promise<typeof PdfJsModule> | undefined;
/** pdf.js with its worker, loaded once on first use. */
export function loadPdfJs() {
  return load();
}
function load() {
  pdfjs ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([m, w]) => {
    m.GlobalWorkerOptions.workerSrc = w.default;
    return m;
  });
  return pdfjs;
}

export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const lib = await load();
  const task = lib.getDocument({ data: bytes.slice(), enableXfa: false, verbosity: 0 });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const content = await (await doc.getPage(n)).getTextContent();
      pages.push(content.items.flatMap((it) => ('str' in it && it.str.trim() !== '' ? [it.str] : [])).join(' '));
    }
    return pages.join('\n');
  } finally {
    await task.destroy();
  }
}
