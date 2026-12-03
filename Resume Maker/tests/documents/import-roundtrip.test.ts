/**
 * Import round-trip on REAL files (Phase 6 M4): every template × fixture is rendered to a real PDF and a real
 * DOCX, read back by the importer, and compared with the resume it came from. This is the evidence for what
 * the importer claims to recover; anything it cannot place must still be kept as text, never dropped.
 */
import {
  importResumeFromLines,
  linesFromDocx,
  linesFromPdfItems,
  REVIEW_SECTION_TITLE,
  type ImportResult,
} from '@applymate/ats-engine';
import { buildLayout, TEMPLATES } from '@applymate/layout-engine';
import { renderDocx } from '@applymate/render-docx';
import { renderPdf } from '@applymate/render-pdf';
import { createNodePdfEngine } from '@applymate/render-pdf/node';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import type { ResumeDocument, Section } from '@applymate/resume-schema';
import { describe, expect, it } from 'vitest';
import { inspectPdf, squash } from './inspect.ts';

const engine = createNodePdfEngine();
// The edge-case fixture deliberately breaks things (hidden sections, a 120-character unbroken word); it is
// covered by the "nothing is lost" test only.
const FIXTURES = ['shortFresher', 'longSenior'] as const;

async function viaPdf(doc: ResumeDocument): Promise<ImportResult> {
  const p = await inspectPdf(await renderPdf(buildLayout(doc), engine));
  return importResumeFromLines(linesFromPdfItems(p.pages.map((pg) => pg.items)), { title: 'Imported' });
}
async function viaDocx(doc: ResumeDocument): Promise<ImportResult> {
  return importResumeFromLines(await linesFromDocx(await renderDocx(buildLayout(doc))), { title: 'Imported' });
}

const of = <K extends Section['kind']>(d: ResumeDocument, kind: K) =>
  d.sections.find((s): s is Extract<Section, { kind: K }> => s.kind === kind && s.visible);

/** All text the user wrote, as one squashed string, to check that nothing is lost. */
function allText(d: ResumeDocument): string {
  const parts: string[] = [];
  const walk = (v: unknown, key = '') => {
    if (typeof v === 'string') {
      if (!['id', 'kind', 'origin', 'templateId', 'href'].includes(key)) parts.push(v);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(d.basics);
  walk(d.sections.filter((s) => s.visible));
  return squash(parts.join(' ')).toLowerCase();
}

describe.each(Object.keys(TEMPLATES))('import from template %s', (templateId) => {
  describe.each(FIXTURES)('%s', (name) => {
    const original = { ...structuredClone(allFixtures[name]), templateId };

    it.each([
      ['PDF', viaPdf],
      ['DOCX', viaDocx],
    ] as const)('%s: contact details, sections and entries come back', async (_format, via) => {
      const { doc, report } = await via(original);
      expect(doc.basics.fullName).toBe(original.basics.fullName);
      expect(doc.basics.email).toBe(original.basics.email);
      expect(doc.basics.phone).toBe(original.basics.phone);
      expect(report.found).toEqual({ name: true, email: true, phone: true });

      const exp = of(original, 'experience');
      const gotExp = of(doc, 'experience');
      expect(gotExp?.items.length).toBe(exp?.items.length);
      expect(gotExp?.items.map((i) => [i.role, i.organization])).toEqual(
        exp?.items.map((i) => [i.role, i.organization]),
      );
      expect(gotExp?.items.map((i) => i.dates)).toEqual(exp?.items.map((i) => i.dates));
      expect(gotExp?.items.map((i) => i.bullets.length)).toEqual(exp?.items.map((i) => i.bullets.length));

      const edu = of(original, 'education');
      expect(of(doc, 'education')?.items.map((i) => [i.institution, i.qualification])).toEqual(
        edu?.items.map((i) => [i.institution, i.qualification]),
      );

      const skills = (d: ResumeDocument) => of(d, 'technicalSkills')?.groups.flatMap((g) => g.skills) ?? [];
      expect(skills(doc).toSorted()).toEqual(skills(original).toSorted());
      expect(doc.sections.some((s) => s.kind === 'custom' && s.title === REVIEW_SECTION_TITLE)).toBe(false);
    });
  });
});

describe('nothing is lost', () => {
  it.each(Object.keys(TEMPLATES))(
    '%s: every word of every fixture is somewhere in the import (PDF and DOCX)',
    async (templateId) => {
      for (const name of ['shortFresher', 'longSenior', 'edgeCases'] as const) {
        const original = { ...structuredClone(allFixtures[name]), templateId };
        const want = allText(original);
        for (const via of [viaPdf, viaDocx]) {
          const got = allText((await via(original)).doc);
          // Every visible text value of the original must be recoverable (formatting aside).
          const missing: string[] = [];
          const values: string[] = [];
          const walk = (v: unknown, key = '') => {
            if (
              typeof v === 'string' &&
              !['id', 'kind', 'origin', 'type', 'href', 'url', 'proficiency', 'employmentType'].includes(key)
            )
              values.push(v);
            else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
            else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
          };
          walk(original.sections.filter((s) => s.visible));
          for (const v of values) if (!got.includes(squash(v).toLowerCase())) missing.push(v);
          expect(missing, `${name} via ${via.name}`).toEqual([]);
          expect(want.length).toBeGreaterThan(0);
        }
      }
    },
  );
});
