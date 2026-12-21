import { SKILLS } from '../../../../../packages/ats-engine/src/skills.ts';

// Use the same dictionary for listings and locally selected resumes. Return
// labels only, never the source text, markup, or links.
const skillPatterns = SKILLS.filter((entry) => entry.category !== 'soft').map((entry) => ({
  name: entry.name,
  patterns: entry.aliases.map((alias) => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(
      '(?:^|[^a-zA-Z0-9+#.])' + escaped + '(?![a-zA-Z0-9+#]|\\.[a-zA-Z0-9])',
      alias.length <= 3 ||
        ['Excel', 'Spring', 'Swift', 'Express', 'Node', 'Spark', 'Rust', 'Intercom', 'Outlook'].includes(alias)
        ? ''
        : 'i',
    );
  }),
}));
export function extractSkills(description: string) {
  const text = description
    .slice(0, 40000)
    .replace(/<[^<>]{1,500}>/g, ' ')
    .replace(/&(?:nbsp|amp|quot|#39);/g, ' ')
    .replace(/\s+/g, ' ');
  return skillPatterns
    .filter((entry) => entry.patterns.some((pattern) => pattern.test(text)))
    .map((entry) => entry.name)
    .slice(0, 30);
}
