/**
 * Turning an uploaded PDF or DOCX into lines of text for the resume importer (Phase 6 M4).
 *
 *  - PDF: the caller extracts text items with pdf.js (browser or Node); `linesFromPdfItems` rebuilds lines in
 *    content order. Items far apart on one line (a date pushed to the right edge) stay separate "parts".
 *  - DOCX: read directly here. The file is a zip; `word/document.xml` is inflated with the platform's
 *    DecompressionStream (no extra library) and each paragraph becomes a line. Tabs separate parts; list
 *    numbering marks bullets; Word heading styles mark headings.
 *
 * Nothing here uploads anything: it runs on the user's device.
 */

export type ImportLine = {
  /** Text pieces of one visual line, left to right. */
  parts: string[];
  /** Font size in points, when known. */
  size?: number;
  /** Left edge, when known (PDF). */
  x?: number;
  page?: number;
  /** Set by the source when it knows (DOCX list paragraph); otherwise detected from a bullet glyph. */
  bullet?: boolean;
  /** Set by the source when it knows (DOCX heading style). */
  heading?: boolean;
  /** DOCX "Title" style: the document's title, usually the person's name. */
  title?: boolean;
};

export type PdfTextItemLike = { str: string; x: number; y: number; width: number; fontSize: number };

export class ImportFileError extends Error {
  constructor(
    readonly code: 'not-docx' | 'damaged' | 'too-large' | 'unsupported-compression',
    message: string,
  ) {
    super(message);
    this.name = 'ImportFileError';
  }
}

// ── PDF columns ───────────────────────────────────────────────────────

const DATE_LIKE = /\b(19|20)\d{2}\b|\b(present|current)\b/i;
const PLACE_LIKE = /^[\p{L} .'-]{2,25},\s*[\p{L} .'-]{2,25}$/u;
const LABEL_LIKE =
  /^(e-?mail|phone|tel(ephone)?|mobile|address|location|website|nationality|date of birth|mother tongues?|other languages?)\s*:?$/i;
const chars = (items: PdfTextItemLike[]) => items.reduce((n, it) => n + it.str.trim().length, 0);

/**
 * Two-column pages (a sidebar beside the main text): some tools write the text row by row across both columns,
 * which mixes a skill with a job title on one line. When a page has a clear column gap, each column is read on its
 * own: text across both columns above them first (a name banner), then the left column, the right column, and text
 * across both below them. A narrow column of dates, places or labels beside the text (dates on the right, a
 * Europass label column) is one layout, not two columns, and is left as it is.
 */
function orderColumns(items: PdfTextItemLike[]): PdfTextItemLike[] {
  const text = items.filter((it) => it.str.trim() !== '');
  if (text.length < 12) return items;
  const pageRight = Math.max(...text.map((it) => it.x + it.width));
  const total = chars(text);
  const starts = new Map<number, number>();
  for (const it of text) {
    const k = Math.round(it.x / 4) * 4;
    starts.set(k, (starts.get(k) ?? 0) + 1);
  }
  let best: { left: PdfTextItemLike[]; right: PdfTextItemLike[]; share: number } | undefined;
  for (const [c, n] of starts) {
    // A sidebar may be on either side: the gap can be anywhere between 15% and 85% of the text's width.
    if (n < 4 || c < pageRight * 0.15 || c > pageRight * 0.85) continue;
    const left = text.filter((it) => it.x < c - 4 && it.x + it.width <= c + 1);
    const right = text.filter((it) => it.x >= c - 4);
    if (text.length - left.length - right.length > text.length * 0.1) continue; // too much text crosses the gap
    const [l, r] = [chars(left), chars(right)];
    const share = Math.min(l, r) / total;
    if (share < 0.2) continue;
    const smaller = l < r ? left : right;
    const prose = smaller.filter((it) => {
      const s = it.str.trim();
      return !DATE_LIKE.test(s) && !PLACE_LIKE.test(s) && !LABEL_LIKE.test(s);
    });
    if (chars(prose) < chars(smaller) * 0.6) continue;
    if (!best || share > best.share) best = { left, right, share };
  }
  if (!best) return items;
  const inColumns = new Set([...best.left, ...best.right]);
  const across = text.filter((it) => !inColumns.has(it));
  const columnsTop = Math.max(...[...inColumns].map((it) => it.y));
  return [
    ...across.filter((it) => it.y > columnsTop),
    ...best.left,
    ...best.right,
    ...across.filter((it) => it.y <= columnsTop),
  ];
}

/** Lines in content order. A new line starts when the baseline moves or the text jumps back to the left. */
export function linesFromPdfItems(pages: PdfTextItemLike[][]): ImportLine[] {
  const out: ImportLine[] = [];
  pages.map(orderColumns).forEach((items, pageIndex) => {
    let line: ImportLine | undefined;
    let baseline = 0;
    let lastEnd = 0;
    for (const it of items) {
      const str = it.str.replace(/\s+/g, ' ');
      if (str.trim() === '') continue;
      const tolerance = Math.max(2, it.fontSize * 0.35);
      const sameLine = line !== undefined && Math.abs(it.y - baseline) <= tolerance && it.x >= lastEnd - 1;
      if (line && sameLine) {
        const gap = it.x - lastEnd;
        const parts = line.parts;
        // Close together: the same phrase split into several items (a bold word, a link). Far apart: a new part.
        if (gap < it.fontSize * 1.2 && parts.length > 0) {
          const prev = parts.at(-1) ?? '';
          parts[parts.length - 1] = gap > it.fontSize * 0.15 && !prev.endsWith(' ') ? `${prev} ${str}` : prev + str;
        } else {
          parts.push(str);
        }
        line.size = Math.max(line.size ?? 0, it.fontSize);
      } else {
        line = { parts: [str], size: it.fontSize, x: it.x, page: pageIndex + 1 };
        out.push(line);
        baseline = it.y;
      }
      lastEnd = it.x + it.width;
    }
  });
  for (const l of out) l.parts = l.parts.map((p) => p.replace(/\s+/g, ' ').trim()).filter((p) => p !== '');
  return out.filter((l) => l.parts.length > 0);
}

// ── DOCX ──────────────────────────────────────────────────────────────

const MAX_XML_BYTES = 20 * 1024 * 1024;

const tooLarge = () => new ImportFileError('too-large', 'The document text is too large to import.');

/**
 * Decompresses one zip entry, counting bytes as they arrive. The size a zip declares is not trusted (a "zip bomb"
 * can declare a few KB and expand to gigabytes), so decompression stops as soon as the limit is passed.
 */
export async function inflateRaw(data: Uint8Array, expected: number, max = MAX_XML_BYTES): Promise<Uint8Array> {
  if (expected > max) throw tooLarge();
  const reader = new Blob([new Uint8Array(data)])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
    .getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    let next: Awaited<ReturnType<typeof reader.read>>;
    try {
      next = await reader.read();
    } catch {
      throw new ImportFileError('damaged', 'The Word document looks damaged.');
    }
    if (next.done) break;
    total += next.value.byteLength;
    if (total > max) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(next.value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

/** Reads one file out of a zip archive (enough of the format for DOCX). */
export async function readZipEntry(bytes: Uint8Array, name: string): Promise<Uint8Array | null> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 22 || dv.getUint32(0, true) !== 0x04034b50) {
    throw new ImportFileError('not-docx', 'This file is not a Word document (.docx).');
  }
  let eocd = -1;
  for (let i = bytes.byteLength - 22; i >= Math.max(0, bytes.byteLength - 65_557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new ImportFileError('damaged', 'The Word document looks damaged.');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (p + 46 > bytes.byteLength || dv.getUint32(p, true) !== 0x02014b50) {
      throw new ImportFileError('damaged', 'The Word document looks damaged.');
    }
    const method = dv.getUint16(p + 10, true);
    const compressed = dv.getUint32(p + 20, true);
    const size = dv.getUint32(p + 24, true);
    const nameLength = dv.getUint16(p + 28, true);
    const extraLength = dv.getUint16(p + 30, true);
    const commentLength = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const entryName = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength));
    if (entryName === name) {
      if (local + 30 > bytes.byteLength) throw new ImportFileError('damaged', 'The Word document looks damaged.');
      const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      const data = bytes.subarray(start, start + compressed);
      if (method === 0) return data;
      if (method === 8) return inflateRaw(data, size);
      throw new ImportFileError('unsupported-compression', 'This Word document uses compression that cannot be read.');
    }
    p += 46 + nameLength + extraLength + commentLength;
  }
  return null;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decodeXml = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e.startsWith('#x') || e.startsWith('#X')) return String.fromCodePoint(Number.parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(Number.parseInt(e.slice(1), 10));
    return ENTITIES[e] ?? m;
  });

type DocxStyle = { name: string; basedOn?: string; size?: number };

/** Paragraph styles from word/styles.xml: display name, parent style and font size (half-points → points). */
export function stylesFromXml(xml: string): Map<string, DocxStyle> {
  const map = new Map<string, DocxStyle>();
  for (const m of xml.matchAll(/<w:style\b[^>]*w:styleId="([^"]+)"[^>]*>([\s\S]*?)<\/w:style>/g)) {
    const [, id = '', inner = ''] = m;
    const sz = inner.match(/<w:rPr>[\s\S]*?<w:sz w:val="(\d+)"/)?.[1];
    const basedOn = inner.match(/<w:basedOn w:val="([^"]+)"/)?.[1];
    map.set(id, {
      name: decodeXml(inner.match(/<w:name w:val="([^"]+)"/)?.[1] ?? id),
      ...(basedOn ? { basedOn } : {}),
      ...(sz ? { size: Number(sz) / 2 } : {}),
    });
  }
  return map;
}

/** The style and its parents, nearest first (cycles cut off). */
function styleChain(id: string, styles: Map<string, DocxStyle>): DocxStyle[] {
  const chain: DocxStyle[] = [];
  let cur = id ? styles.get(id) : undefined;
  while (cur && chain.length < 10 && !chain.includes(cur)) {
    chain.push(cur);
    cur = cur.basedOn ? styles.get(cur.basedOn) : undefined;
  }
  return chain;
}

/**
 * Paragraphs of word/document.xml (or a header or footer part) as lines (tables are read row by row, cell by cell).
 * Text boxes: Word saves each one twice (the current drawing and an older fallback copy), so the fallback copy is
 * skipped; the box's paragraphs sit inside another paragraph, so they are lifted out and read in place.
 */
export function linesFromDocumentXml(xml: string, styles = new Map<string, DocxStyle>()): ImportLine[] {
  const body = (xml.match(/<w:body[\s>][\s\S]*<\/w:body>/)?.[0] ?? xml)
    .replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '')
    .replace(/<w:txbxContent>([\s\S]*?)<\/w:txbxContent>/g, '</w:p>$1<w:p>');
  const lines: ImportLine[] = [];
  for (const p of body.matchAll(/<w:p[\s>][\s\S]*?<\/w:p>/g)) {
    const para = p[0];
    const styleId = para.match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? '';
    const chain = styleChain(styleId, styles);
    const style = [styleId, ...chain.map((s) => s.name.replace(/\s+/g, ''))].join(' ');
    const parts: string[] = [''];
    for (const token of para.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g)) {
      if (token[1] !== undefined) parts[parts.length - 1] += decodeXml(token[1]);
      else parts.push('');
    }
    const clean = parts.map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x !== '');
    if (clean.length === 0) continue;
    const runSize = para.match(/<w:r>\s*<w:rPr>[\s\S]*?<w:sz w:val="(\d+)"/)?.[1];
    const size = runSize ? Number(runSize) / 2 : chain.find((s) => s.size)?.size;
    lines.push({
      parts: clean,
      ...(size ? { size } : {}),
      ...(/<w:numPr>/.test(para) || /\bList(Bullet|Paragraph|Number)/i.test(style) ? { bullet: true } : {}),
      ...(/heading/i.test(style) ? { heading: true } : {}),
      ...(/(^|\s)Title(\s|$)/i.test(style) ? { title: true } : {}),
    });
  }
  return lines;
}

/**
 * All the text of a Word file: the page header and footer first (templates put the name and contact details
 * there), then the body. Identical header or footer parts (first page and other pages) are read once.
 */
export async function linesFromDocx(bytes: Uint8Array): Promise<ImportLine[]> {
  const xml = await readZipEntry(bytes, 'word/document.xml');
  if (!xml) throw new ImportFileError('not-docx', 'This file is not a Word document (.docx).');
  const stylesXml = await readZipEntry(bytes, 'word/styles.xml');
  const styles = stylesXml ? stylesFromXml(new TextDecoder().decode(stylesXml)) : undefined;
  const part = async (prefix: 'header' | 'footer') => {
    const seen = new Set<string>();
    const lines: ImportLine[] = [];
    for (let n = 1; n <= 3; n++) {
      const raw = await readZipEntry(bytes, `word/${prefix}${n}.xml`);
      if (!raw) continue;
      const found = linesFromDocumentXml(new TextDecoder().decode(raw), styles);
      const key = found.map((l) => l.parts.join(' ')).join('\n');
      if (key && !seen.has(key)) {
        seen.add(key);
        lines.push(...found);
      }
    }
    return lines;
  };
  const body = linesFromDocumentXml(new TextDecoder().decode(xml), styles);
  const pageNumber = (l: ImportLine) => /^(page\s*)?\d+(\s*(of|\/)\s*\d+)?$/i.test(l.parts.join(' ').trim());
  return [...(await part('header')), ...(await part('footer')).filter((l) => !pageNumber(l)), ...body];
}
