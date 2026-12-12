/**
 * Phase 1.6 export spike — document test matrix.
 * Every template × fixture is rendered to REAL PDF and DOCX files, written to __output__/,
 * then re-read and verified. Nothing here is mocked.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { allFixtures, FIXTURE_NAMES, type FixtureName } from '@applymate/resume-schema/fixtures';
import { blocksToPlainText, buildLayout, TEMPLATES, type LayoutDocument } from '@applymate/layout-engine';
import { renderPdf } from '@applymate/render-pdf';
import { createNodePdfEngine } from '@applymate/render-pdf/node';
import { renderDocx } from '@applymate/render-docx';
import { inspectDocx, inspectPdf, squash, type PdfTextItem } from './inspect.ts';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '__output__');
mkdirSync(OUT, { recursive: true });
const engine = createNodePdfEngine();

/** Expected page counts per fixture (inclusive range). */
const PAGES: Record<FixtureName, [number, number]> = {
  shortFresher: [1, 1],
  longSenior: [2, 5],
  edgeCases: [1, 1],
};

type ReportRow = {
  file: string;
  template: string;
  fixture: string;
  pdfPages: number;
  pdfMs: number;
  docxMs: number;
  pdfBytes: number;
  docxBytes: number;
};
const report: ReportRow[] = [];
afterAll(() => writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2)));

function expectedLines(layout: LayoutDocument): string[] {
  return [
    ...blocksToPlainText(layout.body),
    ...(layout.sidebar ? blocksToPlainText(layout.sidebar.blocks) : []),
  ].filter((l) => l.trim().length > 0);
}

const boxOf = (i: PdfTextItem) => ({
  x1: i.x,
  x2: i.x + i.width,
  y1: i.y - 0.22 * i.fontSize,
  y2: i.y + 0.78 * i.fontSize,
});

for (const template of Object.values(TEMPLATES)) {
  for (const fixtureName of FIXTURE_NAMES) {
    const fixture = allFixtures[fixtureName];
    describe(`${template.id} × ${fixtureName}`, async () => {
      const layout = buildLayout(fixture, template.id);
      const base = `${template.id}__${fixtureName}`;

      // Warm render (font parsing), then a timed render — the timed one is what users feel on re-render. The times
      // go into report.json only: speed budgets are checked in performance.test.ts, where they are measured reliably
      // (a single timed run here failed on a busy machine, Phase 9 M4).
      await renderPdf(layout, engine);
      let started = performance.now();
      const pdf = await renderPdf(layout, engine);
      const pdfMs = performance.now() - started;
      started = performance.now();
      const docx = await renderDocx(layout);
      const docxMs = performance.now() - started;
      writeFileSync(join(OUT, `${base}.pdf`), pdf);
      writeFileSync(join(OUT, `${base}.docx`), docx);

      const p = await inspectPdf(pdf);
      const d = await inspectDocx(docx);
      report.push({
        file: base,
        template: template.id,
        fixture: fixtureName,
        pdfPages: p.pageCount,
        pdfMs: Math.round(pdfMs),
        docxMs: Math.round(docxMs),
        pdfBytes: pdf.byteLength,
        docxBytes: docx.byteLength,
      });

      const m = layout.page.margins;

      // ── PDF ────────────────────────────────────────────────────────
      it('PDF: A4 page size', () => {
        expect(p.pageSize.width).toBeCloseTo(595.28, 0);
        expect(p.pageSize.height).toBeCloseTo(841.89, 0);
      });

      it('PDF: page count within expected range, no blank pages', () => {
        const [min, max] = PAGES[fixtureName];
        expect(p.pageCount).toBeGreaterThanOrEqual(min);
        expect(p.pageCount).toBeLessThanOrEqual(max);
        p.pages.forEach((pg, i) => expect(pg.items.length, `page ${i + 1} is blank`).toBeGreaterThan(0));
      });

      it('PDF: every line of content is present as selectable text', () => {
        const hay = squash(p.text);
        const missing = expectedLines(layout).filter((l) => !hay.includes(squash(l)));
        expect(missing).toEqual([]);
      });

      it('PDF: no bullet is split across two pages', () => {
        const bullets: string[] = [];
        const walk = (blocks: LayoutDocument['body']) => {
          for (const bl of blocks) {
            if (bl.type === 'bulletList') bullets.push(...bl.items.map((r) => r.map((x) => x.text).join('')));
            if (bl.type === 'group') walk(bl.blocks);
          }
        };
        walk(layout.body);
        if (layout.sidebar) walk(layout.sidebar.blocks);
        const pageTexts = p.pages.map((pg) => squash(pg.items.map((i) => i.str).join('')));
        const split = bullets.filter((b) => !pageTexts.some((t) => t.includes(squash(b))));
        expect(split).toEqual([]);
      });

      it('PDF: no text outside the page margins (no clipping)', () => {
        const tol = 1;
        const outside = p.pages
          .flatMap((pg) => pg.items)
          .filter((i) => {
            const b = boxOf(i);
            return (
              b.x1 < m.left - tol ||
              b.x2 > p.pageSize.width - m.right + tol ||
              b.y1 < m.bottom - tol ||
              b.y2 > p.pageSize.height - m.top + tol
            );
          });
        expect(
          outside.map(
            (i) => `p${i.page} "${i.str}" x=${i.x.toFixed(1)}..${(i.x + i.width).toFixed(1)} y=${i.y.toFixed(1)}`,
          ),
        ).toEqual([]);
      });

      it('PDF: no overlapping text', () => {
        const overlaps: string[] = [];
        for (const pg of p.pages) {
          const boxes = pg.items.map((i) => ({ i, b: boxOf(i) }));
          for (let a = 0; a < boxes.length; a++) {
            for (let c = a + 1; c < boxes.length; c++) {
              const A = boxes[a]!.b,
                C = boxes[c]!.b;
              const w = Math.min(A.x2, C.x2) - Math.max(A.x1, C.x1);
              const h = Math.min(A.y2, C.y2) - Math.max(A.y1, C.y1);
              if (w <= 0.5 || h <= 0) continue;
              const smaller = Math.min((A.x2 - A.x1) * (A.y2 - A.y1), (C.x2 - C.x1) * (C.y2 - C.y1));
              if ((w * h) / smaller > 0.3)
                overlaps.push(`p${boxes[a]!.i.page} "${boxes[a]!.i.str}" ⟂ "${boxes[c]!.i.str}"`);
            }
          }
        }
        expect(overlaps).toEqual([]);
      });

      it('PDF: hyperlinks are real link annotations', () => {
        const expected = [
          ...(fixture.basics.email ? [`mailto:${fixture.basics.email}`] : []),
          ...fixture.basics.links.map((l) => l.url),
        ];
        for (const url of expected) expect(p.links).toContain(url);
      });

      it('PDF: fonts are embedded and metadata set', () => {
        const raw = Buffer.from(pdf).toString('latin1');
        expect(raw).toContain('/FontFile2');
        expect(raw).not.toMatch(/\/BaseFont\s*\/Helvetica/);
        expect(p.title).toBe(`${fixture.basics.fullName} – Resume`);
      });

      // ── DOCX ───────────────────────────────────────────────────────
      it('DOCX: is a valid package with the required parts', () => {
        for (const part of ['[Content_Types].xml', 'word/document.xml', 'word/styles.xml', 'word/numbering.xml'])
          expect(d.files).toContain(part);
      });

      it('DOCX: every line of content is present as editable text', () => {
        const hay = squash(d.text);
        const missing = expectedLines(layout).filter((l) => !hay.includes(squash(l)));
        expect(missing).toEqual([]);
      });

      it('DOCX: page size, margins, real bullets, keep-with-next, hyperlinks', () => {
        expect(d.documentXml).toMatch(/<w:pgSz w:w="11906" w:h="16838"/);
        expect(d.documentXml).toContain(`w:top="${Math.round(m.top * 20)}"`);
        expect(d.documentXml).toContain('<w:numPr>');
        expect(d.documentXml).toContain('<w:keepNext');
        expect(d.documentXml).not.toContain('<w:drawing'); // no images/text boxes
        for (const l of fixture.basics.links) expect(d.relsXml).toContain(l.url.replace(/&/g, '&amp;'));
      });

      it('DOCX: headings use named styles based on Word headings (navigable, editable)', () => {
        expect(d.stylesXml).toMatch(
          /<w:style w:type="paragraph" w:styleId="AMName"[\s\S]*?<w:basedOn w:val="Heading1"\/>/,
        );
        expect(d.stylesXml).toMatch(/w:styleId="AMSectionHeading"[\s\S]*?<w:basedOn w:val="Heading2"\/>/);
      });

      it('DOCX: ATS template contains no tables; two-column uses exactly one layout table', () => {
        const tables = (d.documentXml.match(/<w:tbl>/g) ?? []).length;
        expect(tables).toBe(template.columns === 1 ? 0 : 1);
      });

      // ── Both ───────────────────────────────────────────────────────
      it('hidden sections are not rendered in either format', () => {
        expect(p.text).not.toContain('HIDDEN SUMMARY');
        expect(d.text).not.toContain('HIDDEN SUMMARY');
      });

      it.runIf(fixtureName === 'edgeCases')('empty sections produce no heading in either format', () => {
        expect(p.text.toUpperCase()).not.toContain('CERTIFICATIONS');
        expect(d.text.toUpperCase()).not.toContain('CERTIFICATIONS');
      });
    });
  }
}

describe('reading order (ATS template)', () => {
  it('section headings appear in the PDF in the same order as the data', async () => {
    const resume = allFixtures.longSenior;
    const layout = buildLayout(resume, 'ats-standard');
    const p = await inspectPdf(await renderPdf(layout, engine));
    const headings = [
      'PROFESSIONAL SUMMARY',
      'WORK EXPERIENCE',
      'EDUCATION',
      'TECHNICAL SKILLS',
      'SOFT SKILLS',
      'CERTIFICATIONS',
      'ACHIEVEMENTS',
      'PUBLICATIONS',
      'VOLUNTEER EXPERIENCE',
      'LANGUAGES',
    ];
    const flat = squash(p.text);
    const idx = headings.map((h) => flat.indexOf(squash(h)));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect(idx.toSorted((a, b) => a - b)).toEqual(idx);
  });
});
