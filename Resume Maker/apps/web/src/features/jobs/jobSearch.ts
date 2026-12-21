import type { Job } from './JobResults.tsx';
import { asJob, type Opening } from './openings.ts';

export type Filters = { role: string; location: string; level: string; description: string; resumeSkills?: string[] };
export const emptyFilters: Filters = { role: '', location: '', level: '', description: '' };

// Match whole tokens. Keep punctuation that distinguishes C++, C# and .NET.
// Canonicalize both sides so short job titles and longer prose use the same vocabulary.
function words(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\bai[ /&-]+ml\b/g, 'machine learning')
    .replace(/\bcyber security\b/g, 'cybersecurity')
    .replace(/\bgcp\b/g, 'google cloud')
    .replace(/\bgen ?ai\b/g, 'generative ai')
    .replace(/\.net\b/g, ' dotnet ')
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ')
    .replace(/\bfront end\b/g, 'frontend')
    .replace(/\bback end\b/g, 'backend')
    .replace(/\bfull stack\b/g, 'fullstack')
    .replace(/\bpowerbi\b/g, 'power bi')
    .replace(/\b(?:react|node|vue) ?js\b/g, (m) => m.replace(/ ?js$/, ''))
    .replace(/\bjs\b/g, 'javascript')
    .replace(/\bml\b/g, 'machine learning')
    .replace(/\bai\b/g, 'artificial intelligence')
    .replace(/\bnlp\b/g, 'natural language processing')
    .replace(/\bqa\b/g, 'quality assurance')
    .replace(/\bhr\b/g, 'human resources')
    .replace(/\b(?:sde|swe)\b/g, 'software engineer')
    .replace(/\b(engineer|analyst|scientist|manager|designer|developer|specialist|accountant|recruiter)s\b/g, '$1')
    .replace(/\bsr\b/g, 'senior')
    .replace(/\bjr\b/g, 'junior')
    .trim();
}
const phrase = (text: string, part: string) => part.length > 0 && (' ' + text + ' ').includes(' ' + part + ' ');
const ignored = new Set(
  'a an and or as at by for from in into on of to the is are with we our you your will have has this that must can able who looking seeking hiring work working strong proven relevant knowledge experience experienced skills skill years year yrs minimum required preferred good excellent using including ability team join role job responsibilities requirements description position candidate company opportunity remote india full time'.split(
    ' ',
  ),
);
const generic = new Set(
  'senior junior staff lead principal entry level associate intern specialist manager developer engineer analyst director assistant consultant head'.split(
    ' ',
  ),
);
function keywords(text: string) {
  return [...new Set(text.split(' ').filter((term) => term && !ignored.has(term) && !/^[0-9+]+$/.test(term)))].slice(
    0,
    128,
  );
}

// Only use adjacent professions when the query actually names a role.
// Sharing a word such as “data” or “engineer” alone is never enough.
const families = [
  [
    'data scientist',
    'data science',
    'machine learning scientist',
    'machine learning engineer',
    'applied scientist',
    'artificial intelligence engineer',
    'predictive modeling',
  ],
  [
    'data analyst',
    'data analytics',
    'business intelligence',
    'bi analyst',
    'reporting analyst',
    'analytics engineer',
    'power bi',
  ],
  ['data engineer', 'analytics engineer', 'etl developer', 'big data engineer'],
  ['network engineer', 'network administrator', 'network infrastructure engineer', 'network support engineer'],
  ['project manager', 'project management', 'project coordinator', 'program manager', 'scrum master'],
  ['business analyst', 'business analysis', 'business systems analyst'],
  [
    'software engineer',
    'software developer',
    'application developer',
    'fullstack developer',
    'backend developer',
    'frontend developer',
  ],
  ['frontend engineer', 'frontend developer', 'web developer', 'react developer'],
  ['devops', 'site reliability', 'sre', 'cloud engineer', 'platform engineer'],
  ['quality assurance', 'test engineer', 'software tester', 'sdet'],
  ['customer service', 'customer support', 'customer success', 'technical support'],
  ['human resources', 'recruiter', 'recruitment', 'talent acquisition'],
  ['financial analyst', 'finance analyst', 'financial planning', 'fp a'],
  ['ux designer', 'ui designer', 'product designer', 'user experience'],
  ['product manager', 'product management', 'product owner'],
  ['business development', 'sales executive', 'account executive', 'sales representative'],
];
function plan(role: string, description: string) {
  const input = words(role);
  const context = words(description);
  const pasted = input.split(' ').length > 6 || !input;
  const text = pasted ? (input + ' ' + context).trim() : input;
  const terms = keywords(text);
  const core = terms.filter((t) => !generic.has(t));
  const related = families.filter((group) => group.some((title) => phrase(text, title))).flat();
  const named = related.filter((t) => phrase(text, t)).toSorted((a, b) => text.indexOf(a) - text.indexOf(b))[0];
  return { text, terms, core, related, named, pasted, context: (input + ' ' + context).trim() };
}
type Query = ReturnType<typeof plan>;
function score(j: Opening, q: Query, resumeRole: boolean) {
  const title = words(j.title);
  const company = words(j.name);
  const tags = j.tags.map(words);
  const skills = (j.skills ?? []).filter((skill) => phrase(q.context, words(skill)));
  const labels = [title, company, ...tags];
  const coreText = labels.join(' ');
  const all = new Set((coreText + ' ' + words((j.skills ?? []).join(' ') + ' ' + j.excerpt)).split(' '));
  const hits = q.terms.filter((t) => all.has(t));
  const keyHits = q.core.filter((t) => all.has(t));
  const inTitle = keyHits.filter((t) => phrase(title, t));
  const related = q.related.some((t) => phrase(title, t));
  const whole = q.terms.length > 0 && hits.length === q.terms.length;
  const titleWords = keywords(title);
  const namedTitle = q.pasted && titleWords.length >= 2 && phrase(q.text, title);
  const titlePair = q.named && phrase(title, q.named);
  const tagged = tags.some((tag) => phrase(tag, q.text));
  const namedEmployer = q.core.some((t) => phrase(company, t));
  // A multi-word title must have stronger evidence than stray words in an excerpt.
  // A user can also combine an employer, a skill and a role in one field.
  const knownRole = q.terms.length >= 2 && q.terms.some((t) => generic.has(t) || t === 'scientist');
  // A full role always wins over a tag, a skill or an adjacent profession.
  let reason: string;
  let tier: number;
  if (title === q.text || phrase(title, q.text) || namedTitle || (titlePair && q.pasted)) {
    tier = title === q.text ? 7 : 6;
    reason = 'Title match';
  } else if (!resumeRole && phrase(company, q.text)) {
    tier = 6;
    reason = 'Company match';
  } else if (titlePair || (whole && q.terms.every((t) => phrase(title, t)))) {
    tier = 5;
    reason = 'Title keywords';
  } else if (related || (tagged && q.terms.length > 1)) {
    tier = 4;
    reason = related ? 'Related role' : 'Category match';
  } else if (resumeRole && !q.pasted) {
    // An employer name or a passing reference in a description (e.g.
    // “contact the recruiter”) is not evidence of a role on a resume.
    return;
  } else if (whole && (!knownRole || namedEmployer || skills.length > 0 || phrase(words(j.excerpt), q.text))) {
    tier = 3;
    reason = skills.length ? 'Skill match' : 'Keyword match';
  } else if (
    q.pasted &&
    !q.named &&
    inTitle.length &&
    (keyHits.length >= 2 || (titleWords.length === 1 && title.length >= 5))
  ) {
    tier = 2;
    reason = 'Related keywords';
  } else if (skills.length >= 2 && (q.pasted || (!q.related.length && keyHits.length >= 2))) {
    tier = 1;
    reason = 'Related skills';
  } else return;
  const explanation = skills.length ? reason + ' · ' + skills.slice(0, 3).join(', ') : reason;
  const points =
    tier * 100 + Math.min(90, skills.length * 8 + inTitle.length * 4 + keyHits.length + (titlePair ? 20 : 0));
  return { points, reason: explanation, titleMatch: reason === 'Title match' };
}

export function searchOpenings(jobs: Opening[], filters: Filters): Job[] {
  const location = words(filters.location).split(' ').filter(Boolean);
  const requested = filters.role.trim() || filters.description.trim();
  const savedSkills = new Map<string, string>();
  for (const skill of filters.resumeSkills ?? []) {
    const token = words(skill);
    if ((token.length > 1 || token === 'r' || token === 'c') && !savedSkills.has(token)) savedSkills.set(token, skill);
  }
  const q = plan(filters.role, filters.description);
  const resumeRole = filters.resumeSkills !== undefined && filters.role.trim().length > 0;
  const result: { job: Job; points: number }[] = [];
  for (const j of jobs) {
    if (
      filters.level &&
      !(filters.level === 'Fresher'
        ? j.levels.includes('Entry-level') || j.type === 'Intern'
        : j.levels.includes(filters.level))
    )
      continue;
    if (location.length) {
      const place = words('Remote India ' + j.title + ' ' + j.excerpt);
      if (!location.every((t) => phrase(place, t))) continue;
    }
    if (!requested && !filters.resumeSkills) {
      result.push({ job: asJob(j), points: 0 });
      continue;
    }
    const match = q.text ? score(j, q, resumeRole) : undefined;
    // Keep title and description searches focused. A shared skill by itself
    // must not introduce unrelated roles when the user requested a title.
    if (requested && !match) continue;
    const shared: string[] = [];
    if (savedSkills.size) {
      const evidence = [j.title, ...j.tags, ...(j.skills ?? []), j.excerpt].map(words);
      for (const [token, label] of savedSkills) {
        const found =
          token.length === 1
            ? j.skills?.some((skill) => words(skill) === token)
            : evidence.some((part) => phrase(part, token));
        if (found) shared.push(label);
      }
    }
    if (!match && !shared.length) continue;
    const job = asJob(j);
    if (match) {
      job.matchReason = match.reason;
      job.titleMatch = match.titleMatch;
    } else job.matchReason = 'Skill match';
    if (shared.length) job.sharedSkills = shared;
    // Prefer overlapping skills among title matches while keeping a direct
    // title ahead of roles that share just a provider category.
    const base = match?.titleMatch && savedSkills.size ? 700 : (match?.points ?? 0);
    result.push({ job, points: base + Math.min(90, shared.length * 2) + (match?.points ?? 0) / 1000 });
  }
  // Input is already newest first. Stable sort preserves freshness within each score.
  return result.toSorted((a, b) => b.points - a.points).map((row) => row.job);
}
