/**
 * Performance targets N3 (export) and N4 (import), PRODUCT_REQUIREMENTS.md §5, measured on real files.
 * Median of several runs after a warm-up, on whatever machine runs the suite (the dev machine is an i3-1215U
 * with 8 GB RAM, the low end of "mid-range laptop").
 */
import { importResumeFromLines, linesFromPdfItems } from '@applymate/ats-engine';
import { buildLayout } from '@applymate/layout-engine';
import { renderDocx } from '@applymate/render-docx';
import { renderPdf } from '@applymate/render-pdf';
import { createNodePdfEngine } from '@applymate/render-pdf/node';
import type { ResumeDocument } from '@applymate/resume-schema';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { describe, expect, it } from 'vitest';
import { inspectPdf } from './inspect.ts';

const engine = createNodePdfEngine();

async function median(runs: number, f: () => Promise<unknown>): Promise<number> {
  await f(); // warm-up: fonts, code paths
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const t = performance.now();
    await f();
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)] ?? Number.NaN;
}

/** The long fixture with its work history doubled: five or more pages. */
function fivePager(): ResumeDocument {
  const doc = structuredClone(allFixtures.longSenior);
  for (const s of doc.sections) {
    if (s.kind === 'experience')
      s.items = [...s.items, ...structuredClone(s.items).map((x) => ({ ...x, id: `${x.id}-2` }))];
  }
  return { ...doc, templateId: 'ats-standard' };
}

describe('performance (N3, N4)', () => {
  it('N3: PDF under 2 s and DOCX under 1 s for a resume of three or more pages', async () => {
    const doc = { ...structuredClone(allFixtures.longSenior), templateId: 'ats-standard' };
    const layout = buildLayout(doc);
    const pages = (await inspectPdf(await renderPdf(layout, engine))).pageCount;
    const pdfMs = await median(5, () => renderPdf(buildLayout(doc), engine));
    const docxMs = await median(5, () => renderDocx(buildLayout(doc)));
    console.log(`N3: ${pages} pages; PDF median ${pdfMs.toFixed(0)} ms; DOCX median ${docxMs.toFixed(0)} ms`);
    expect(pages).toBeGreaterThanOrEqual(3);
    expect(pdfMs).toBeLessThan(2000);
    expect(docxMs).toBeLessThan(1000);
  });

  it('N4: a five-page PDF is read and imported under 3 s', async () => {
    const bytes = await renderPdf(buildLayout(fivePager()), engine);
    const pages = (await inspectPdf(bytes)).pageCount;
    const importMs = await median(3, async () => {
      const pdf = await inspectPdf(bytes);
      return importResumeFromLines(linesFromPdfItems(pdf.pages.map((p) => p.items)), { title: 'Imported' });
    });
    console.log(`N4: ${pages} pages; read + import median ${importMs.toFixed(0)} ms`);
    expect(pages).toBeGreaterThanOrEqual(5);
    expect(importMs).toBeLessThan(3000);
  });
});
