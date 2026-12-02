/**
 * Regression (Phase 8 M1): a short contact item was broken in the middle at the end of the contact row
 * ("github.com/aarav-" / "example") in single-column templates. Short items now stay whole; the line breaks at
 * a separator instead. Checked on the real PDF of every template.
 */
import { buildLayout, TEMPLATES } from '@applymate/layout-engine';
import { renderPdf } from '@applymate/render-pdf';
import { createNodePdfEngine } from '@applymate/render-pdf/node';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { describe, expect, it } from 'vitest';
import { inspectPdf } from './inspect.ts';

const engine = createNodePdfEngine();

describe.each(Object.keys(TEMPLATES))('%s', (templateId) => {
  it('every short contact item appears whole on one line of the PDF', async () => {
    const doc = { ...structuredClone(allFixtures.shortFresher), templateId };
    const pdf = await inspectPdf(await renderPdf(buildLayout(doc), engine));
    // Lines of page 1 in content order (a new line starts when the baseline moves).
    const lines: string[] = [];
    let y: number | undefined;
    for (const item of pdf.pages[0]?.items ?? []) {
      if (y === undefined || Math.abs(item.y - y) > 2) lines.push(item.str.trim());
      else lines[lines.length - 1] = `${lines.at(-1) ?? ''} ${item.str.trim()}`;
      y = item.y;
    }
    // A split item ends one line with its first part and starts the next line with the rest.
    const splits: string[] = [];
    for (const item of ['aarav.mehta@example.com', 'linkedin.com/in/aarav-mehta-example', 'github.com/aarav-example']) {
      for (let k = 3; k < item.length - 2; k++) {
        lines.forEach((line, i) => {
          const next = lines[i + 1];
          if (next !== undefined && line.endsWith(item.slice(0, k)) && next.startsWith(item.slice(k))) {
            splits.push(`${item}: "${item.slice(0, k)}" / "${item.slice(k)}"`);
          }
        });
      }
    }
    expect(splits).toEqual([]);
  });
});
