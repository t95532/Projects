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
  /**
   * How much of the ad the skills list covers. `lines` are the ad's requirement lines (under headings such as
   * "Requirements", or with cues such as "is a plus"; every line if the ad has no such headings);
   * `unrecognised` are those that name no skill on the list, as written, for the user to check themselves.
   * Lines that only state experience ("3+ years of experience") are left out: they are shown separately.
   */
  coverage: { lines: number; recognised: number; unrecognised: string[] };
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
  'Excel', // "excel at"
  'Outlook', // "a positive outlook"
  'Intercom', // "the office intercom"
]);
const caseSensitive = (a: string) => a.length <= 4 || CASE_SENSITIVE.has(a);

const PATTERNS: { entry: SkillEntry; patterns: RegExp[] }[] = SKILLS.map((entry) => ({
  entry,
  patterns: entry.aliases.map((a) => (caseSensitive(a) ? new RegExp(aliasPattern(a).source, 'g') : aliasPattern(a))),
}));

type SkillPatterns = (typeof PATTERNS)[number];
/** The skills named anywhere in the text: a quick first pass, so later steps check only these (about 860 names). */
const skillsIn = (text: string): SkillPatterns[] =>
  PATTERNS.filter(({ patterns }) => patterns.some((p) => text.search(p) >= 0));
const mentionsAny = (line: string, present: readonly SkillPatterns[]) =>
  present.some(({ patterns }) => patterns.some((p) => line.search(p) >= 0));

/** Places in the text that name the skill. Names that overlap ("Communication" in "communication skills") count once. */
function countMentions(text: string, patterns: RegExp[]): number {
  const spans = patterns
    .flatMap((p) => [...text.matchAll(p)].map((m) => [m.index, m.index + m[0].length] as const))
    .toSorted((x, y) => x[0] - y[0] || y[1] - x[1]);
  let n = 0;
  let end = -1;
  for (const [from, to] of spans) {
    if (from >= end) n++;
    end = Math.max(end, to);
  }
  return n;
}

/** Headings that look like requirements but describe the work ("Essential functions" in US ads). */
const DUTIES_HEADING = /\b(essential (functions|duties)|key (tasks|duties))\b/i;
/** Naukri-style "Desired candidate profile" lists requirements, though "desired" usually means preferred. */
const PROFILE_HEADING = /\b(desired (candidate )?profile|candidate profile|ideal candidate)\b/i;
const REQUIRED_HEADING =
  /\b(requirements?|required|must[- ]haves?|qualifications?|eligibility|what (you'?ll|you will|we) need|what you need|what we('re| are) looking for|what you('ll| will)? bring|who you are|about you|you have|your profile|essential|minimum|basic qualifications|skills|experience)\b/i;
const PREFERRED_HEADING =
  /\b(nice[- ]to[- ]haves?|preferred|bonus( points)?|desirable|desired|good[- ]to[- ]haves?|pluses|extra credit|advantageous|optional)\b/i;
/** Sections about the employer's offer, not the job's requirements: skipped entirely. */
const EXCLUDED_HEADING =
  /\b(benefits|perks|(what )?we offer|in return|what you('ll| will) (get|have)|why join us|compensation|salary|how to apply|equal opportunity|about (us|the company))\b/i;
const NEUTRAL_HEADING =
  /\b(responsibilities|what you('ll| will) (do|own|be doing)|you will|day[- ]to[- ]day|about (the role|the job)|role|overview|summary|the job|duties|tasks|job purpose|purpose)\b/i;

/** A heading line: short, often ending with ":", without sentence punctuation, and not a bullet point. */
const looksLikeHeading = (line: string) =>
  !/^[-–•*·▪●○◦]/.test(line) &&
  line.length <= 60 &&
  !/[.!?;]$/.test(line.trim()) &&
  line.trim().split(/\s+/).length <= 7;

function headingImportance(line: string): Importance | 'excluded' | null {
  if (EXCLUDED_HEADING.test(line)) return 'excluded';
  if (DUTIES_HEADING.test(line)) return 'mentioned';
  if (PROFILE_HEADING.test(line)) return 'required';
  if (PREFERRED_HEADING.test(line)) return 'preferred';
  if (REQUIRED_HEADING.test(line)) return 'required';
  if (NEUTRAL_HEADING.test(line)) return 'mentioned';
  return null;
}

type Block = { importance: Importance; lines: string[]; fromHeading: boolean };

/** Splits the ad into blocks with the importance implied by their heading. */
function blocksOf(jobText: string, present: readonly SkillPatterns[]): Block[] {
  const blocks: Block[] = [];
  let current: Importance | 'excluded' = 'mentioned';
  let fromHeading = false;
  let buffer: string[] = [];
  const flush = () => {
    if (buffer.length && current !== 'excluded') blocks.push({ importance: current, lines: buffer, fromHeading });
    buffer = [];
  };
  for (const raw of jobText.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    // A line that names a skill is content ("Strong SQL skills required"), never a heading.
    if (looksLikeHeading(line) && !mentionsAny(line, present)) {
      const next = headingImportance(line);
      if (next) {
        flush();
        current = next;
        fromHeading = true;
        continue;
      }
    }
    buffer.push(line);
  }
  flush();
  return blocks;
}

const PREFERRED_CUE =
  /\b(nice[- ]to[- ]haves?|good[- ]to[- ]haves?|a (big |strong |definite )?plus|preferred|preferably|preferable|bonus|desirable|desired|ideally|(an|added) advantage|advantageous|beneficial|optional|not essential|not required)\b/i;
const REQUIRED_CUE = /\b(must|required|requirements?|mandatory|essential|compulsory|strong (knowledge|experience))\b/i;

function inlineImportance(text: string): Importance | null {
  if (PREFERRED_CUE.test(text)) return 'preferred';
  if (REQUIRED_CUE.test(text)) return 'required';
  return null;
}

/** "Required:", "Preferred:", "Nice to have:" … at the start of a part of a line: applies until the next label. */
const LABEL =
  /\b(required|requirements|must[- ]haves?|must have|mandatory|essential|preferred|nice[- ]to[- ]haves?|good[- ]to[- ]haves?|desired|desirable|bonus|optional|plus)\s*:/gi;

/**
 * The parts of one line, each with the importance its own words give, if any. One line often mixes levels:
 * "Required: SQL and Excel. Preferred: Python", "Python, Excel (Tableau is a plus)",
 * "4-6 years in content marketing, ideally in D2C".
 */
function clausesOf(line: string, present: readonly SkillPatterns[]): { text: string; cue: Importance | null }[] {
  // 1. Labels split the line; each label's level holds until the next one.
  const labelled: { text: string; label: Importance | null }[] = [];
  let last = 0;
  let label: Importance | null = null;
  for (const m of line.matchAll(LABEL)) {
    if (m.index > last) labelled.push({ text: line.slice(last, m.index), label });
    label = inlineImportance(m[1] ?? '') ?? (/plus/i.test(m[1] ?? '') ? 'preferred' : null);
    last = m.index + m[0].length;
  }
  labelled.push({ text: line.slice(last), label });

  const out: { text: string; cue: Importance | null }[] = [];
  for (const part of labelled) {
    // 2. Sentences, semicolons, and ", ideally …" / ", preferably …" asides are separate parts.
    for (const sentence of part.text.split(/;|\.\s+(?=[A-Z])|,\s*(?=(?:ideally|preferably)\b)/i)) {
      // 3. A bracketed aside with its own cue ("(Tableau is a plus)") is a part of its own; a bracket that is only
      //    a cue ("(mandatory)") applies to the words before it.
      let host = sentence;
      let hostCue: Importance | null = null;
      for (const b of sentence.matchAll(/\(([^()]*)\)/g)) {
        const inner = b[1] ?? '';
        const cue = inlineImportance(inner);
        if (!cue) continue;
        if (mentionsAny(inner, present)) out.push({ text: inner, cue });
        else hostCue ??= cue;
        host = host.replace(b[0], ' ');
      }
      if (host.trim()) out.push({ text: host, cue: inlineImportance(host) ?? hostCue ?? part.label });
    }
  }
  return out;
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

/** "2+ years of experience", "3 years' experience", "1 year of acute care experience", "3-5 yrs relevant experience". */
const EXPERIENCE =
  /\b\d{1,2}\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)(?:['’]|\b)(?:\s+of)?(?:\s+[\w/&-]+){0,4}?\s+experience\b/gi;
/** "3+ years in procurement or purchasing", "1+ year in a customer support role": up to the end of the phrase. */
const YEARS_IN =
  /\b\d{1,2}\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)\s+in\s+[\w/&-]+(?:[ \t]+[\w/&-]+){0,5}/gi;

function experienceIn(text: string): string[] {
  const found = [...text.matchAll(EXPERIENCE), ...text.matchAll(YEARS_IN)]
    .toSorted((a, b) => a.index - b.index)
    .map((m) => m[0].replace(/\s+/g, ' ').trim());
  return [...new Set(found)];
}

export function analyzeJobDescription(jobText: string, doc: ResumeDocument): JobAnalysis {
  const present = skillsIn(jobText);
  const blocks = blocksOf(jobText, present);
  const sources = resumeSources(doc);
  const hasRequirementHeadings = blocks.some((b) => b.fromHeading && b.importance !== 'mentioned');

  // Every part of every line, with the importance that applies to it.
  const parts: { text: string; importance: Importance; line: number }[] = [];
  const lines: { text: string; isRequirement: boolean }[] = [];
  for (const block of blocks) {
    for (const line of block.lines) {
      const clauses = clausesOf(line, present);
      const index = lines.length;
      lines.push({
        text: line,
        isRequirement:
          !hasRequirementHeadings || block.importance !== 'mentioned' || clauses.some((c) => c.cue !== null),
      });
      for (const c of clauses) parts.push({ text: c.text, importance: c.cue ?? block.importance, line: index });
    }
  }

  const skills: SkillMatch[] = [];
  const linesWithSkill = new Set<number>();
  for (const { entry, patterns } of present) {
    let mentions = 0;
    let importance: Importance | null = null;
    for (const part of parts) {
      const n = countMentions(part.text, patterns);
      if (n === 0) continue;
      mentions += n;
      linesWithSkill.add(part.line);
      if (importance === null || RANK[part.importance] < RANK[importance]) importance = part.importance;
    }
    if (mentions === 0 || importance === null) continue;
    const foundIn = sources.filter((src) => countMentions(src.text, patterns) > 0).map((src) => src.where);
    skills.push({ skill: entry.name, category: entry.category, importance, mentions, foundIn: [...new Set(foundIn)] });
  }

  skills.sort(
    (a, b) => RANK[a.importance] - RANK[b.importance] || b.mentions - a.mentions || a.skill.localeCompare(b.skill),
  );

  // Requirement lines, without those that only state experience (shown on their own).
  const onlyExperience = (text: string) => {
    let rest = text;
    for (const x of experienceIn(text)) rest = rest.replace(x, ' ');
    return (
      rest !== text &&
      rest
        .replace(/[^A-Za-z]+/g, ' ')
        .trim()
        .split(/\s+/).length <= 4
    );
  };
  const requirementLines = lines
    .map((l, i) => ({ ...l, i }))
    .filter((l) => l.isRequirement && !onlyExperience(l.text) && /[A-Za-z]{2}/.test(l.text));
  const unrecognised = requirementLines
    .filter((l) => !linesWithSkill.has(l.i))
    .map((l) => l.text.replace(/^[-–•*·▪●○◦]\s*/, ''));

  return {
    skills,
    experienceRequirements: experienceIn(jobText),
    counts: {
      matched: skills.filter((x) => x.foundIn.length > 0).length,
      missingRequired: skills.filter((x) => x.foundIn.length === 0 && x.importance === 'required').length,
      missingOther: skills.filter((x) => x.foundIn.length === 0 && x.importance !== 'required').length,
    },
    coverage: {
      lines: requirementLines.length,
      recognised: requirementLines.length - unrecognised.length,
      unrecognised,
    },
  };
}
