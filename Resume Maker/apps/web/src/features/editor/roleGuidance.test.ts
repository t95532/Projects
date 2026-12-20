// @vitest-environment node
import {
  createResume,
  newId,
  ResumeDocumentSchema,
  type ResumeDocument,
  type SectionOf,
} from '@applymate/resume-schema';
import { it, expect } from 'vitest';
import {
  removeSuggestedSkill,
  skillOptions,
  guideFor,
  general,
  guides,
  addSuggestedSkill,
  writingHint,
  skillDestination,
} from './roleGuidance.ts';

const ids = { section: newId(), group: newId() };
const base = createResume({ title: 'Example' });
const empty = { ...base, sections: base.sections.filter((s) => s.kind !== 'technicalSkills') };
function withSkills(attributes: Partial<SectionOf<'technicalSkills'>>): ResumeDocument {
  return {
    ...empty,
    sections: [
      ...empty.sections,
      { kind: 'technicalSkills', id: ids.section, visible: true, groups: [], ...attributes },
    ],
  };
}
it('normalises role titles, prefers specialist matches and handles unknown titles', () => {
  expect(guideFor('  Sr. DATA-SCIENTIST ').skills.slice(0, 5)).toEqual([
    'Python',
    'SQL',
    'Machine Learning',
    'Pandas',
    'Power BI',
  ]);
  expect(guideFor('React Native Developer').skills).toContain('Swift');
  expect(guideFor('Java Developer').skills).toContain('Spring Boot');
  expect(guideFor('Business Analyst').skills).toContain('UAT');
  expect(guideFor('Qatar historian')).toBe(general);
  expect(guideFor(undefined)).toBe(general);
  for (const guide of guides) {
    expect(new Set(guide.skills).size).toBe(guide.skills.length);
    expect(guide.skills.every((s) => s.trim() && s.length <= 80)).toBe(true);
  }
});
it('adds a missing section on selection, preserving the source and preventing duplicates', () => {
  const next = addSuggestedSkill(empty, 'Machine Learning', '', ids);
  expect(ResumeDocumentSchema.safeParse(next).success).toBe(true);
  expect(next.sections).toHaveLength(empty.sections.length + 1);
  expect(addSuggestedSkill(next, ' MACHINE   learning ', '', ids)).toBe(next);
  expect(addSuggestedSkill(next, '  ', '', ids)).toBe(next);
});
it('preserves title, existing groups and their order', () => {
  const first = { id: newId(), name: 'Tools', skills: ['Excel'] };
  const target = { id: newId(), name: 'Languages', skills: ['SQL'] };
  const doc = withSkills({ title: 'My tools', groups: [first, target] });
  const next = addSuggestedSkill(doc, 'Python', target.id, ids);
  expect(skillDestination(next, target.id).section).toMatchObject({
    title: 'My tools',
    groups: [first, { ...target, skills: ['SQL', 'Python'] }],
  });
  expect(target.skills).toEqual(['SQL']);
  expect(ResumeDocumentSchema.safeParse(next).success).toBe(true);
});
it('leaves hidden sections, full groups and full sections untouched', () => {
  const hidden = withSkills({ visible: false });
  expect(addSuggestedSkill(hidden, 'SQL', '', ids)).toBe(hidden);
  const full = withSkills({ groups: [{ id: ids.group, skills: Array.from({ length: 100 }, (_, i) => String(i)) }] });
  expect(addSuggestedSkill(full, 'SQL', ids.group, ids)).toBe(full);
  const many = withSkills({ groups: Array.from({ length: 30 }, () => ({ id: newId(), skills: [] })) });
  expect(addSuggestedSkill(many, 'SQL', '', ids)).toBe(many);
});
it('adapts tips to the stage and writing without inventing numbers', () => {
  expect(writingHint('', 'Fresher')).toContain('internship');
  expect(writingHint('', 'Experienced')).toContain('scope');
  expect(writingHint('', 'Career change')).toContain('previous work');
  expect(writingHint('Saved time.\nWorked on dashboards', 'General')).toContain('precise verb');
  expect(writingHint('Built a dashboard', 'General')).toContain('verify');
});
it('removes only the requested group entry, including from a full group', () => {
  const g1 = { id: newId(), name: 'Tools', skills: ['SQL', 'Python'] };
  const g2 = { id: newId(), name: 'Languages', skills: ['python', ...Array.from({ length: 99 }, (_, i) => String(i))] };
  const doc = withSkills({ groups: [g1, g2] });
  const next = removeSuggestedSkill(doc, ' PYTHON ', g2.id);
  expect(skillDestination(next, g2.id).section?.groups).toEqual([g1, { ...g2, skills: g2.skills.slice(1) }]);
  expect(g2.skills).toHaveLength(100);
  expect(ResumeDocumentSchema.safeParse(next).success).toBe(true);
  expect(removeSuggestedSkill(next, 'Python', g2.id)).toBe(next);
  const hidden = withSkills({ visible: false, groups: [g1] });
  expect(removeSuggestedSkill(hidden, 'SQL', g1.id)).toBe(hidden);
});
it('avoids generic filler and allows search beyond the selected role', () => {
  expect(skillOptions(general, '', [], [])).toEqual([]);
  const guide = guideFor('Data scientist');
  expect(skillOptions(guide, '', ['Python', 'Django'], ['python', 'Scala'])).toEqual([
    ...guide.skills,
    'Scala',
    'Django',
  ]);
  expect(skillOptions(guide, 'figm', [], [])).toEqual(['Figma']);
});
