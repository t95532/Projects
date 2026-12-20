import { describe, it, expect } from 'vitest';
import { createResume, newId, type Section } from '@applymate/resume-schema';
import { completeness } from './completeness.ts';

const draft = () => createResume({ title: 'Draft' });
describe('Resume completeness', () => {
  it('ignores default sections, whitespace, and malformed contact details', () => {
    const doc = draft();
    doc.basics = { fullName: '  ', email: 'incomplete@', phone: '------', links: [] };
    expect(completeness(doc).percent).toBe(0);
    doc.basics.phone = '+91 98765 43210';
    expect(completeness(doc).percent).toBe(25);
  });
  it('allows a graduate to reach 100% and excludes hidden content', () => {
    const doc = draft();
    doc.basics = { fullName: 'Meera', email: 'meera@example.com', links: [] };
    doc.sections = [
      { kind: 'softSkills', visible: true, id: newId(), groups: [{ id: newId(), skills: ['Communication'] }] },
      {
        kind: 'education',
        id: newId(),
        visible: true,
        items: [{ id: newId(), qualification: 'BSc', institution: 'City College', dates: {}, bullets: [] }],
      },
    ];
    expect(completeness(doc).percent).toBe(100);
    doc.sections[0]!.visible = false;
    expect(completeness(doc).percent).toBe(75);
    expect(completeness(doc).checks[2]?.target).toMatchObject({ hidden: true });
  });
  it('awards background once and handles removed sections', () => {
    const doc = draft();
    doc.sections = [];
    expect(completeness(doc).checks[3]?.target.kind).toBe('add');
    const project: Section = {
      kind: 'projects',
      visible: true,
      id: newId(),
      items: [{ id: newId(), name: 'Portfolio', bullets: [] }],
    };
    doc.sections = [
      project,
      {
        kind: 'volunteer',
        id: newId(),
        visible: true,
        items: [{ id: newId(), role: 'Tutor', organization: 'Club', dates: {}, bullets: [] }],
      },
    ];
    expect(completeness(doc).percent).toBe(25);
    project.items[0]!.name = ' ';
    expect(completeness(doc).percent).toBe(25);
    doc.sections = [project];
    expect(completeness(doc).percent).toBe(0);
  });
  it('requires both role and employer, and rejects blank skill groups', () => {
    const doc = draft();
    const work = { id: newId(), role: 'Developer', organization: '', dates: {}, bullets: [] };
    doc.sections = [
      { kind: 'experience', id: newId(), visible: true, items: [work] },
      { kind: 'technicalSkills', id: newId(), visible: true, groups: [{ id: newId(), skills: [' '] }] },
    ];
    expect(completeness(doc).percent).toBe(0);
    work.organization = 'Sample Co';
    expect(completeness(doc).percent).toBe(25);
  });
});
