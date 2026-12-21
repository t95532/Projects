import type { ExperienceItem, ResumeDocument, RichText } from '@applymate/resume-schema';
import { extractSkills } from './skillMentions.ts';

export type ResumeCriteria = {
  revision: number;
  role: string;
  source: 'target role' | 'headline' | 'work experience' | 'project role' | 'skills';
  skills: string[];
};

function recency({ dates }: ExperienceItem) {
  const date = dates.end ?? dates.start;
  if (date === 'present') return Number.MAX_SAFE_INTEGER;
  return date ? date.year * 12 + (date.month ?? 0) : 0;
}
const plain = (content: RichText) =>
  content
    .filter((x) => x.type === 'text')
    .map((x) => x.text)
    .join(' ');

function headlineRole(headline: string) {
  const first = headline.split(/\s*(?:\||•|·|\n)\s*|\s+(?:at|@|with|–|—)\s+/i)[0]?.trim() ?? '';
  const role = first.replace(/^(?:aspiring|experienced|seeking|looking for)\s+/i, '').trim();
  const skills = extractSkills(role);
  if (skills.some((skill) => role.toLowerCase() === skill.toLowerCase())) return '';
  return /^(?:student|graduate|fresher|professional|open to work|job seeker|intern|unemployed|recent graduate)$/i.test(
    role,
  ) || role.includes('@')
    ? ''
    : role;
}

// Read only professional fields from visible sections. Leave names, contact
// details, organisations, locations and hidden content out of the search.
export function resumeCriteria(doc: ResumeDocument): ResumeCriteria {
  const entries: ExperienceItem[] = [];
  const projects: string[] = [];
  const explicit: string[] = [];
  const tech: string[] = [];
  const text = [doc.basics.headline ?? ''];
  for (const section of doc.sections) {
    if (!section.visible) continue;
    if (section.kind === 'technicalSkills') for (const group of section.groups) explicit.push(...group.skills);
    if (section.kind === 'summary') text.push(plain(section.content));
    if (section.kind === 'experience') entries.push(...section.items);
    if (section.kind === 'projects' || section.kind === 'experience') {
      for (const item of section.items) {
        if (section.kind === 'projects' && item.role?.trim()) projects.push(item.role.trim());
        tech.push(...(item.technologies ?? []));
        for (const bullet of item.bullets) text.push(plain(bullet.content));
      }
    }
  }
  const target = doc.targetRole?.trim();
  const headline = headlineRole(doc.basics.headline ?? '');
  const experience = entries
    .filter((item) => item.role.trim())
    .toSorted((a, b) => recency(b) - recency(a))[0]
    ?.role.trim();
  const role = target || headline || experience || projects[0] || '';
  const source = target
    ? 'target role'
    : headline
      ? 'headline'
      : experience
        ? 'work experience'
        : role
          ? 'project role'
          : 'skills';
  const seen = new Set<string>();
  const skills = [...explicit, ...tech, ...extractSkills(text.join(' '))]
    .map((s) => s.trim())
    .filter((s) => {
      const key = s.toLowerCase();
      if ((key.length < 2 && key !== 'c' && key !== 'r') || seen.has(key) || key.includes('@') || key.includes('://'))
        return false;
      seen.add(key);
      return true;
    })
    .slice(0, 40);
  return { role, source, skills, revision: doc.revision };
}
