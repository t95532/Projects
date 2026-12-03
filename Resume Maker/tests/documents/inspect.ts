/**
 * Helpers that inspect REAL generated files (no mocks): pdf.js for PDFs, mammoth + raw XML for DOCX.
 */
import { unzipSync, strFromU8 } from 'fflate';
import mammoth from 'mammoth';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export type PdfTextItem = { str: string; x: number; y: number; width: number; fontSize: number; page: number };
export type PdfInspection = {
  pageCount: number;
  pageSize: { width: number; height: number };
  pages: { items: PdfTextItem[] }[];
  text: string;
  links: string[];
  title: string | undefined;
};

export async function inspectPdf(bytes: Uint8Array): Promise<PdfInspection> {
  // Copy: pdf.js transfers/detaches the buffer it is given.
  const task = getDocument({ data: bytes.slice(), enableXfa: false, useSystemFonts: false, verbosity: 0 });
  const doc = await task.promise;
  const pages: PdfInspection['pages'] = [];
  const links: string[] = [];
  let pageSize = { width: 0, height: 0 };
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    pageSize = { width: vp.width, height: vp.height };
    const tc = await page.getTextContent();
    const items: PdfTextItem[] = [];
    for (const it of tc.items) {
      if (!('str' in it) || it.str.trim() === '') continue;
      const [a, b, , , e, f] = it.transform.map(Number);
      items.push({ str: it.str, x: e ?? 0, y: f ?? 0, width: it.width, fontSize: Math.hypot(a ?? 0, b ?? 0), page: p });
    }
    pages.push({ items });
    for (const ann of await page.getAnnotations()) {
      if (ann.subtype === 'Link' && typeof ann.url === 'string') links.push(ann.url);
    }
  }
  const meta = await doc.getMetadata();
  const info = meta.info as { Title?: string };
  const text = pages.map((pg) => pg.items.map((i) => i.str).join(' ')).join('\n');
  await task.destroy();
  return { pageCount: pages.length, pageSize, pages, text, links, title: info.Title };
}

export type DocxInspection = { text: string; documentXml: string; stylesXml: string; relsXml: string; files: string[] };

export async function inspectDocx(bytes: Uint8Array): Promise<DocxInspection> {
  const files = unzipSync(bytes);
  const get = (name: string) => {
    const f = files[name];
    if (!f) throw new Error(`DOCX is missing part ${name}`);
    return strFromU8(f);
  };
  const { value: text } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
  return {
    text,
    documentXml: get('word/document.xml'),
    stylesXml: get('word/styles.xml'),
    relsXml: get('word/_rels/document.xml.rels'),
    files: Object.keys(files),
  };
}

/** Whitespace-insensitive containment (line wrapping inserts breaks in PDFs). */
export const squash = (s: string) => s.replace(/\s+/g, '');
