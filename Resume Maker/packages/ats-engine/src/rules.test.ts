// @vitest-environment node
import { TEMPLATES } from '@applymate/layout-engine';
import { createResume, createSection, newId, type ResumeDocument, type Section } from '@applymate/resume-schema';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { describe, expect, it } from 'vitest';
import { formattingChecks, RECOGNISED_HEADINGS } from './rules.ts';

const ats = TEMPLATES['ats-standard']!;
const twoCol = TEMPLATES['professional-two-column']!;
const byId = (doc: ResumeDocument, t = ats) => Object.fromEntries(formattingChecks(doc, t).map((c) => [c.id, c]));

describe('ATS formatting checks', () => {
  it('a complete resume in an ATS template passes every check', () => {
    const checks = formattingChecks(structuredClone(allFixtures.longSenior), ats);
    expect(checks.filter((c) => c.status !== 'pass').map((c) => c.id)).toEqual([]);
  });

  it('every check explains why; every non-pass also says how to fix', () => {
    const checks = formattingChecks(createResume({ title: 'Empty' }), twoCol);
    for (const c of checks) {
      expect(c.why.length).toBeGreaterThan(20);
      expect(c.status === 'pass' || c.fix.length > 10).toBe(true);
    }
  });

  it('flags two-column templates as a risk and ATS templates as a pass', () => {
    const doc = structuredClone(allFixtures.shortFresher);
    expect(byId(doc, twoCol)['layout-columns']?.status).toBe('risk');
    expect(byId(doc, ats)['layout-columns']?.status).toBe('pass');
  });

  it('flags missing name and email as risks, missing phone as advice', () => {
    const doc = createResume({ title: 'x' });
    const c = byId(doc);
    expect(c['contact-name']?.status).toBe('risk');
    expect(c['contact-email']?.status).toBe('risk');
    expect(c['contact-phone']?.status).toBe('advice');
  });

  it('suggests core sections that are missing or empty', () => {
    const c = byId(createResume({ title: 'x' }));
    expect(c['sections-core']?.status).toBe('advice');
    expect(c['sections-core']?.fix).toMatch(/Education/);
  });

  it('points out unusual headings, including custom sections, and accepts standard ones', () => {
    const doc = structuredClone(allFixtures.shortFresher);
    const exp = doc.sections.find((s) => s.kind === 'experience')!;
    const renamed: Section = { ...exp, title: 'My Journey' };
    const base = createSection('custom', 'Hobbies');
    if (base.kind !== 'custom') throw new Error('expected a custom section');
    const custom: Section = { ...base, items: [{ id: newId(), title: 'Chess', bullets: [] }] };
    const withOdd = { ...doc, sections: doc.sections.map((s) => (s.id === exp.id ? renamed : s)).concat(custom) };
    expect(byId(withOdd)['headings-standard']).toMatchObject({ status: 'advice', where: ['My Journey', 'Hobbies'] });
    expect(byId(doc)['headings-standard']?.status).toBe('pass');
    expect(RECOGNISED_HEADINGS.experience).toContain('work experience');
  });

  it('flags jobs without dates', () => {
    const doc = structuredClone(allFixtures.shortFresher);
    const sections = doc.sections.map((s) =>
      s.kind === 'experience' ? { ...s, items: s.items.map((i) => ({ ...i, dates: {} })) } : s,
    );
    expect(byId({ ...doc, sections })['dates-present']?.status).toBe('advice');
  });

  it('flags emoji, and never inspects hidden sections', () => {
    const doc = structuredClone(allFixtures.shortFresher);
    expect(byId({ ...doc, basics: { ...doc.basics, headline: 'Developer 🚀' } })['characters-emoji']?.status).toBe(
      'advice',
    );
    const hidden = doc.sections.map((s) =>
      s.kind === 'summary' ? { ...s, visible: false, content: [{ type: 'text' as const, text: 'Hidden ✨' }] } : s,
    );
    expect(byId({ ...doc, sections: hidden })['characters-emoji']?.status).toBe('pass');
  });
});
