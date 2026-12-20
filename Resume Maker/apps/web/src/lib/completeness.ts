import { hasContactMethod, type ResumeDocument, type Section } from '@applymate/resume-schema';

export type GuidanceTarget =
  | { kind: 'basic'; field: 'fullName' | 'email' | 'phone' }
  | { kind: 'section'; id: string; hidden: boolean; field?: string[] }
  | { kind: 'add' };

function hasBackground(section: Section) {
  switch (section.kind) {
    case 'experience':
    case 'volunteer':
      return section.items.some((item) => item.role.trim() && item.organization.trim());
    case 'education':
      return section.items.some((item) => item.qualification.trim() && item.institution.trim());
    case 'projects':
      return section.items.some((item) => item.name.trim());
    default:
      return false;
  }
}
function hasSkills(section: Section) {
  return (
    (section.kind === 'technicalSkills' || section.kind === 'softSkills') &&
    section.groups.some((group) => group.skills.some((skill) => skill.trim()))
  );
}

function sectionTarget(section: Section | undefined): GuidanceTarget {
  if (!section) return { kind: 'add' };
  const target = { kind: 'section', id: section.id, hidden: !section.visible } as const;
  if (section.kind === 'technicalSkills' || section.kind === 'softSkills') {
    const group = section.groups[0];
    return group ? { ...target, field: ['items', group.id, 'skills'] } : target;
  }
  if (section.kind === 'education') {
    const item = section.items[0];
    return item
      ? { ...target, field: ['items', item.id, item.qualification.trim() ? 'institution' : 'qualification'] }
      : target;
  }
  if (section.kind === 'projects') {
    const item = section.items[0];
    return item ? { ...target, field: ['items', item.id, 'name'] } : target;
  }
  if (section.kind === 'experience' || section.kind === 'volunteer') {
    const item = section.items[0];
    return item ? { ...target, field: ['items', item.id, item.role.trim() ? 'organization' : 'role'] } : target;
  }
  return target;
}

export function completeness(doc: ResumeDocument) {
  const { basics, sections } = doc;
  const visible = sections.filter((s) => s.visible);
  const skills = sections.filter((s) => s.kind === 'technicalSkills' || s.kind === 'softSkills');
  const background = sections.filter((s) => ['education', 'projects', 'experience', 'volunteer'].includes(s.kind));
  const checks: { label: string; done: boolean; hint: string; target: GuidanceTarget }[] = [
    {
      label: 'Name',
      done: Boolean(basics.fullName.trim()),
      hint: 'Enter your full name.',
      target: { kind: 'basic', field: 'fullName' },
    },
    {
      label: 'Contact',
      done: hasContactMethod(basics),
      hint: 'Provide a valid email or a phone number with at least six digits.',
      target: { kind: 'basic', field: basics.phone && !basics.email ? 'phone' : 'email' },
    },
    {
      label: 'Skills',
      done: visible.some(hasSkills),
      hint: 'List at least one technical or soft skill you can demonstrate.',
      target: sectionTarget(skills.find((s) => s.visible) ?? skills[0]),
    },
    {
      label: 'Background',
      done: visible.some(hasBackground),
      hint: 'Add a qualification and institution, a named project, or a role and organisation in work or volunteering.',
      target: sectionTarget(
        background.find((s) => s.visible && 'items' in s && s.items.length > 0) ??
          background.find((s) => s.visible && s.kind === 'education') ??
          background.find((s) => s.visible) ??
          background[0],
      ),
    },
  ];
  const done = checks.filter((check) => check.done).length;
  return { checks, done, percent: Math.round((100 * done) / checks.length) };
}
