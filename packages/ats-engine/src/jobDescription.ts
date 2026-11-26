/**
 * Job description analyzer (Phase 6 M2, TD-012 dimension 3). Deterministic: no AI, no invented content.
 *
 *  - Finds skills from the curated list (skills.ts) in the job ad, and whether the ad lists them as required,
 *    preferred or just mentions them (from headings such as "Requirements" or "Nice to have").
 *  - Finds the same skills in the resume and says where (skills list, experience, projects, summary...).
 *  - Reports gaps. It never suggests claiming a skill: the advice is to show it only if the user has it.
 *  - Limits are stated: only skills on the list are recognised.
 */
import { sectionTitle, type ResumeDocument, type Section } from '@applymate/resume-schema';
import { SKILLS, type SkillCategory, type SkillEntry } from './skills.ts';

export type Importance = 'required' | 'preferred' | 'mentioned';
export type SkillMatch = {
  skill: string;
  category: SkillCategory;
  importance: Importance;
  /** Times the ad mentions it. */
  mentions: number;
  /** Where the resume shows it (section titles); empty if missing. */
  foundIn: string[];
};
export type JobAnalysis = {
  skills: SkillMatch[];
  /** e.g. "3+ years", as written in the ad. */
  experienceRequirements: string[];
  counts: { matched: number; missingRequired: number; missingOther: number };
};

const escape = (x: string) => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** A pattern that finds an alias as a whole term, including terms with symbols (C++, C#, .NET, Node.js). */
function aliasPattern(alias: string): RegExp {
  return new RegExp(`(?<![A-Za-z0-9+#.])${escape(alias)}(?![A-Za-z0-9+#]|\\.[A-Za-z0-9])`, 'gi');
}

/**
 * Aliases matched case-sensitively: short ones ("TS", "ML", "Node", "Java") and tool names that are also
 * ordinary English words ("swift response", "spring season", "express interest", "a spark").
 */
const CASE_SENSITIVE = new Set([
  'Swift',
  'Spark',
  'Rust',
  'Express',
  'Spring',
  'Node',
  'Sales',
  'Accounting',
  'Snowflake',
  'Redux',
]);
const caseSensitive = (a: string) => a.length <= 4 || CASE_SENSITIVE.has(a);

const PATTERNS: { entry: SkillEntry; patterns: RegExp[] }[] = SKILLS.map((entry) => ({
  entry,
  patterns: entry.aliases.map((a) => (caseSensitive(a) ? new RegExp(aliasPattern(a).source, 'g') : aliasPattern(a))),
}));

const mentionsAnySkill = (line: string) => PATTERNS.some(({ patterns }) => countMentions(line, patterns) > 0);

function countMentions(text: string, patterns: RegExp[]): number {
  let n = 0;
  for (const p of patterns) n += text.match(p)?.length ?? 0;
  return n;
}

const REQUIRED_HEADING =
  /\b(requirements?|required|must[- ]haves?|qualifications?|what (you'?ll|we) need|what we('re| are) looking for|who you are|essential|minimum|basic qualifications|skills required|key skills)\b/i;
const PREFERRED_HEADING =
  /\b(nice[- ]to[- ]haves?|preferred|bonus|desirable|good to have|plus|additional|advantage)\b/i;
/** Sections about the employer's offer, not the job's requirements: skipped entirely. */
const EXCLUDED_HEADING = /\b(benefits|perks|what we offer|why join us|compensation|how to apply|equal opportunity)\b/i;
const NEUTRAL_HEADING =
  /\b(responsibilities|what you('ll| will) do|about (us|the role|the company)|benefits|perks|role|overview|summary|the job|duties)\b/i;

/** A heading line: short, often ending with ":" and without sentence punctuation. */
const looksLikeHeading = (line: string) =>
  line.length <= 60 && !/[.!?]$/.test(line.trim()) && line.trim().split(/\s+/).length <= 7;

/** Splits the ad into blocks with the importance implied by their heading. */
function blocksOf(jobText: string): { importance: Importance; text: string }[] {
  const blocks: { importance: Importance; text: string }[] = [];
  let current: Importance | 'excluded' = 'mentioned';
  let buffer: string[] = [];
  const flush = () => {
    if (buffer.length && current !== 'excluded') blocks.push({ importance: current, text: buffer.join('\n') });
    buffer = [];
  };
  for (const raw of jobText.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    // A line that names a skill is content ("Strong SQL skills required"), never a heading.
    if (looksLikeHeading(line) && !mentionsAnySkill(line)) {
      const next = EXCLUDED_HEADING.test(line)
        ? 'excluded'
        : PREFERRED_HEADING.test(line)
          ? 'preferred'
          : REQUIRED_HEADING.test(line)
            ? 'required'
            : NEUTRAL_HEADING.test(line)
              ? 'mentioned'
              : null;
      if (next) {
        flush();
        current = next;
        continue;
      }
    }
    // Inline cues within a line ("Experience with X is a plus").
    buffer.push(line);
  }
  flush();
  return blocks;
}

function inlineImportance(line: string): Importance | null {
  if (/\b(nice to have|is a plus|a plus|preferred|bonus|desirable|good to have)\b/i.test(line)) return 'preferred';
  if (/\b(must|required|mandatory|essential|strong (knowledge|experience))\b/i.test(line)) return 'required';
  return null;
}

/** All user-written text in a section (ids, kinds, origins and link targets left out). */
function plain(s: Section): string {
  const parts: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === 'string') parts.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) if (k !== 'id' && k !== 'kind' && k !== 'origin' && k !== 'href') walk(x);
    }
  };
  walk(s);
  return parts.join('\n');
}

/** Text of each visible resume section, with its title, for "where in the resume". */
function resumeSources(doc: ResumeDocument): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  const b = doc.basics;
  if (b.headline) out.push({ where: 'Headline', text: b.headline });
  for (const s of doc.sections) if (s.visible) out.push({ where: sectionTitle(s), text: plain(s) });
  return out;
}

const RANK: Record<Importance, number> = { required: 0, preferred: 1, mentioned: 2 };

export function analyzeJobDescription(jobText: string, doc: ResumeDocument): JobAnalysis {
  const blocks = blocksOf(jobText);
  const sources = resumeSources(doc);
  const skills: SkillMatch[] = [];

  for (const { entry, patterns } of PATTERNS) {
    let mentions = 0;
    let importance: Importance | null = null;
    for (const block of blocks) {
      for (const line of block.text.split('\n')) {
        const n = countMentions(line, patterns);
        if (n === 0) continue;
        mentions += n;
        const level = inlineImportance(line) ?? block.importance;
        if (importance === null || RANK[level] < RANK[importance]) importance = level;
      }
    }
    if (mentions === 0 || importance === null) continue;
    const foundIn = sources.filter((src) => countMentions(src.text, patterns) > 0).map((src) => src.where);
    skills.push({ skill: entry.name, category: entry.category, importance, mentions, foundIn: [...new Set(foundIn)] });
  }

  skills.sort(
    (a, b) => RANK[a.importance] - RANK[b.importance] || b.mentions - a.mentions || a.skill.localeCompare(b.skill),
  );
  const experienceRequirements = [
    ...new Set(
      [
        ...jobText.matchAll(
          /\b(\d{1,2}\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?(?:years?|yrs?))\b(?:\s+of)?(?:\s+\w+){0,4}\s+experience/gi,
        ),
      ].map((m) => m[0].replace(/\s+/g, ' ').trim()),
    ),
  ];
  return {
    skills,
    experienceRequirements,
    counts: {
      matched: skills.filter((x) => x.foundIn.length > 0).length,
      missingRequired: skills.filter((x) => x.foundIn.length === 0 && x.importance === 'required').length,
      missingOther: skills.filter((x) => x.foundIn.length === 0 && x.importance !== 'required').length,
    },
  };
}
