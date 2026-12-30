// @vitest-environment node
/** Every template: builds for every fixture, ATS rules, and readable text colours (WCAG 1.4.3, 4.5:1). */
import { allFixtures, FIXTURE_NAMES } from '@applymate/resume-schema/fixtures';
import { describe, expect, it } from 'vitest';
import type { Block, Color, LayoutDocument } from './ir.ts';
import { buildLayout, TEMPLATES, tint } from './templates.ts';

function luminance(hex: string): number {
  const ch = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5);
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].toSorted((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
};

/** Style ids used by blocks in a flow. */
function stylesUsed(blocks: Block[], out = new Set<string>()): Set<string> {
  for (const b of blocks) {
    if (b.type === 'group') stylesUsed(b.blocks, out);
    else out.add(b.style);
  }
  return out;
}

function textColours(layout: LayoutDocument): { style: string; color: Color; background: Color }[] {
  const out: { style: string; color: Color; background: Color }[] = [];
  const add = (blocks: Block[], background: Color) => {
    for (const id of stylesUsed(blocks)) {
      const s = layout.styles[id];
      if (s?.color) out.push({ style: id, color: s.color, background });
    }
  };
  add(layout.body, '#FFFFFF');
  if (layout.sidebar) add(layout.sidebar.blocks, layout.sidebar.background ?? '#FFFFFF');
  return out;
}

const templates = Object.values(TEMPLATES);

describe('template catalogue', () => {
  it('has unique ids and names, a description for each, and at least 3 ATS-safe and 10 designed templates', () => {
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    expect(new Set(templates.map((t) => t.name)).size).toBe(templates.length);
    for (const t of templates) {
      expect(typeof t.name === 'string' && t.name.length > 2).toBe(true);
      expect(typeof t.description === 'string' && t.description.length > 20).toBe(true);
    }
    expect(templates.filter((t) => t.category === 'ats').length).toBeGreaterThanOrEqual(3);
    expect(templates.filter((t) => t.category === 'professional').length).toBeGreaterThanOrEqual(10);
  });

  it('tint() mixes a colour with white', () => {
    expect(tint('#000000', 0.9)).toBe('#E6E6E6');
    expect(tint('#1D4E5F', 0)).toBe('#1D4E5F');
  });
});

describe.each(templates.map((t) => [t.id, t] as const))('%s', (_id, template) => {
  it.each(FIXTURE_NAMES)('builds for %s', (name) => {
    const layout = buildLayout(structuredClone(allFixtures[name]), template.id);
    expect(layout.body.length).toBeGreaterThan(0);
    // Body text uses Carlito, which covers characters users need (e.g. ₹); Caladea does not.
    expect(layout.fonts.body.pdf).toBe('Carlito');
    // ATS-safe templates are a single flow: no sidebar, no second column.
    expect(template.category === 'ats' && layout.sidebar !== undefined).toBe(false);
    expect(template.columns === 2).toBe(layout.sidebar !== undefined);
  });

  it('all text colours are readable on their background with the default accent (≥ 4.5:1)', () => {
    const layout = buildLayout(structuredClone(allFixtures.longSenior), template.id);
    const failures = textColours(layout)
      .map((c) => ({ ...c, ratio: Math.round(contrast(c.color, c.background) * 100) / 100 }))
      .filter((c) => c.ratio < 4.5);
    expect(failures).toEqual([]);
  });
});

describe('names and headings the serif font cannot draw', () => {
  const serif = templates.filter(
    (t) => buildLayout(structuredClone(allFixtures.shortFresher), t.id).fonts.heading.pdf === 'Caladea',
  );

  it.each(serif.map((t) => [t.id]))('%s uses the main font for them, and keeps the serif font otherwise', (id) => {
    const heading = (change: (doc: typeof allFixtures.shortFresher) => void) => {
      const doc = structuredClone(allFixtures.shortFresher);
      change(doc);
      return buildLayout(doc, id).fonts.heading.pdf;
    };
    expect(heading((d) => (d.basics.fullName = 'Анна Иванова'))).toBe('Carlito');
    // Every section, so also the sidebar's headings.
    for (const i of allFixtures.shortFresher.sections.keys())
      expect(heading((d) => (d.sections[i]!.title = 'Работа ₹'))).toBe('Carlito');
    expect(heading((d) => (d.basics.fullName = 'Žofia O’Brien-Müller'))).toBe('Caladea');
    expect(heading((d) => (d.basics.headline = 'Saved ₹4.2 crore'))).toBe('Caladea'); // drawn in the main font
    expect(heading((d) => (d.basics.fullName = 'नमस्ते'))).toBe('Caladea'); // neither font has it: the editor warns
  });
});
