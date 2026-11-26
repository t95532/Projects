/**
 * Phase 6: extraction round-trip on REAL exported files. Every template × fixture is rendered to PDF, the text
 * is extracted with pdf.js (as a parser would), and analysed. ATS-safe templates must come out complete and in
 * order; for two-column templates the test records what actually happens instead of assuming it.
 */
import { analyzeExtraction } from '@applymate/ats-engine';
import { blocksToPlainText, buildLayout, TEMPLATES } from '@applymate/layout-engine';
import { renderPdf } from '@applymate/render-pdf';
import { createNodePdfEngine } from '@applymate/render-pdf/node';
import { allFixtures, FIXTURE_NAMES } from '@applymate/resume-schema/fixtures';
import { describe, expect, it } from 'vitest';
import { inspectPdf } from './inspect.ts';

const engine = createNodePdfEngine();

describe.each(Object.values(TEMPLATES).map((t) => [t.id, t] as const))('%s', (_id, template) => {
  it.each(FIXTURE_NAMES)('%s: text, headings and contact details are readable from the PDF', async (name) => {
    const doc = structuredClone(allFixtures[name]);
    const layout = buildLayout(doc, template.id);
    const p = await inspectPdf(await renderPdf(layout, engine));
    const report = analyzeExtraction(doc, layout, p.text);
    const m = Object.fromEntries(report.measures.map((x) => [x.id, x]));
    expect(m['text-recovered']).toMatchObject({ status: 'good', examples: [] });
    expect(m['headings-found']?.status).toBe('good');
    expect(m['contact-found']?.status).toBe('good');
    // Single-column templates must keep the order exactly; for two-column ones any result is reported honestly.
    expect(template.columns === 2 || m['reading-order']?.status === 'good').toBe(true);
  });
});

describe('analysis detects real problems (not just reporting "good")', () => {
  it('missing text and wrong order are reported with examples', async () => {
    const doc = structuredClone(allFixtures.shortFresher);
    const layout = buildLayout(doc, 'ats-standard');
    // Simulate a parser that mixed up the order, lost a line and garbled the email: second half of the
    // content first, one line dropped, email removed.
    const lines = blocksToPlainText(layout.body).filter((l) => l.trim() !== '');
    const half = Math.floor(lines.length / 2);
    const damaged = [...lines.slice(half), ...lines.slice(1, half)].join('\n').replace(doc.basics.email ?? '', '');
    const m = Object.fromEntries(analyzeExtraction(doc, layout, damaged).measures.map((x) => [x.id, x]));
    expect(m['reading-order']?.status).not.toBe('good');
    expect(m['reading-order']?.examples.length).toBeGreaterThan(0);
    expect(m['contact-found']?.status).toBe('problem');
    expect(m['text-recovered']?.status).not.toBe('good');
  });
});
