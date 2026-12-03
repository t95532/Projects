/**
 * Phase 5: the settings dimension of the document matrix. Every template × the long fixture × the extreme
 * settings a user can choose (smallest text + A4 + narrow margins; largest text + US Letter + wide margins),
 * rendered to REAL PDF and DOCX files and re-read. Complements export.test.ts (default settings, all fixtures).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import type { ResumeSettings } from '@applymate/resume-schema';
import {
  blocksToPlainText,
  buildLayout,
  PAGE_SIZES_PT,
  TEMPLATES,
  type LayoutDocument,
} from '@applymate/layout-engine';
import { renderPdf } from '@applymate/render-pdf';
import { createNodePdfEngine } from '@applymate/render-pdf/node';
import { renderDocx } from '@applymate/render-docx';
import { inspectDocx, inspectPdf, squash, type PdfTextItem } from './inspect.ts';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '__output__', 'variants');
mkdirSync(OUT, { recursive: true });
const engine = createNodePdfEngine();

const VARIANTS: { name: string; settings: Partial<ResumeSettings> }[] = [
  { name: 'small-a4-narrow', settings: { fontScale: 0.9, pageSize: 'A4', margins: 'narrow' } },
  { name: 'large-letter-wide', settings: { fontScale: 1.1, pageSize: 'Letter', margins: 'wide' } },
];

/** Twips per page dimension in DOCX (1 pt = 20 twips). */
const DOCX_PAGE: Record<'A4' | 'Letter', string> = {
  A4: '<w:pgSz w:w="11906" w:h="16838"',
  Letter: '<w:pgSz w:w="12240" w:h="15840"',
};

const expectedLines = (layout: LayoutDocument) =>
  [...blocksToPlainText(layout.body), ...(layout.sidebar ? blocksToPlainText(layout.sidebar.blocks) : [])].filter(
    (l) => l.trim().length > 0,
  );

const boxOf = (i: PdfTextItem) => ({
  x1: i.x,
  x2: i.x + i.width,
  y1: i.y - 0.22 * i.fontSize,
  y2: i.y + 0.78 * i.fontSize,
});

for (const template of Object.values(TEMPLATES)) {
  for (const variant of VARIANTS) {
    describe(`${template.id} × longSenior × ${variant.name}`, async () => {
      const base = allFixtures.longSenior;
      const resume = { ...base, settings: { ...base.settings, ...variant.settings } };
      const layout = buildLayout(resume, template.id);
      const pdf = await renderPdf(layout, engine);
      const docx = await renderDocx(layout);
      writeFileSync(join(OUT, `${template.id}__${variant.name}.pdf`), pdf);
      writeFileSync(join(OUT, `${template.id}__${variant.name}.docx`), docx);
      const p = await inspectPdf(pdf);
      const d = await inspectDocx(docx);
      const size = resume.settings.pageSize;
      const m = layout.page.margins;

      it('PDF: page size follows the setting; 2–6 pages, none blank', () => {
        expect(p.pageSize.width).toBeCloseTo(PAGE_SIZES_PT[size].widthPt, 0);
        expect(p.pageSize.height).toBeCloseTo(PAGE_SIZES_PT[size].heightPt, 0);
        expect(p.pageCount).toBeGreaterThanOrEqual(2);
        expect(p.pageCount).toBeLessThanOrEqual(6);
        for (const pg of p.pages) expect(pg.items.length).toBeGreaterThan(0);
      });

      it('PDF and DOCX: every line of content is present', () => {
        const pdfText = squash(p.text);
        const docxText = squash(d.text);
        const lines = expectedLines(layout);
        expect(lines.filter((l) => !pdfText.includes(squash(l)))).toEqual([]);
        expect(lines.filter((l) => !docxText.includes(squash(l)))).toEqual([]);
      });

      it('PDF: nothing outside the margins and no overlapping text', () => {
        const tol = 1;
        const items = p.pages.flatMap((pg) => pg.items);
        const outside = items.filter((i) => {
          const b = boxOf(i);
          return (
            b.x1 < m.left - tol ||
            b.x2 > p.pageSize.width - m.right + tol ||
            b.y1 < m.bottom - tol ||
            b.y2 > p.pageSize.height - m.top + tol
          );
        });
        expect(outside.map((i) => `p${i.page} "${i.str}"`)).toEqual([]);
        const overlaps: string[] = [];
        for (const pg of p.pages) {
          const boxes = pg.items.map((i) => ({ i, b: boxOf(i) }));
          for (let a = 0; a < boxes.length; a++) {
            for (let c = a + 1; c < boxes.length; c++) {
              const A = boxes[a]!.b;
              const C = boxes[c]!.b;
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

      it('DOCX: page size and margins follow the settings', () => {
        expect(d.documentXml).toContain(DOCX_PAGE[size]);
        expect(d.documentXml).toContain(`w:top="${Math.round(m.top * 20)}"`);
      });
    });
  }
}
