/**
 * Field-by-field scoring of an imported resume against its answer key (Phase 9 milestone 2). Strict on purpose: a
 * value counts only if it is in the right field (a job title in the employer field is wrong, even though the text
 * is there). Separate from that, "text kept" checks that nothing the person wrote was lost.
 */
import type { ResumeDocument, Section } from '@applymate/resume-schema';
import type { Person, YearMonth } from './people.ts';

export type Tally = { ok: number; total: number };
export type Score = Record<string, Tally>;

export const METRICS = [
  'name',
  'email',
  'phone',
  'city',
  'jobs found',
  'job title',
  'employer',
  'start date',
  'end date',
  'bullets',
  'education found',
  'institution',
  'qualification',
  'education year',
  'skills',
  'certifications',
  'languages',
  'text kept',
] as const;
export type Metric = (typeof METRICS)[number];

const norm = (s: string | undefined) =>
  (s ?? '')
    .toLowerCase()
    .replace(/[‐-―]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/[\s.,;:|·•-]+$/, '')
    .trim();

const of = <K extends Section['kind']>(d: ResumeDocument, kind: K) =>
  d.sections.filter((s): s is Extract<Section, { kind: K }> => s.kind === kind);

const sameDate = (got: YearMonth | 'present' | undefined, want: YearMonth | 'present') => {
  if (want === 'present') return got === 'present';
  if (got === undefined || got === 'present') return false;
  return got.year === want.year && (want.month === undefined || got.month === want.month);
};

/** Every piece of text in the document, for "nothing lost". */
function allText(d: ResumeDocument): string {
  const parts: string[] = [];
  const walk = (v: unknown, key = '') => {
    if (typeof v === 'string') {
      if (!['id', 'kind', 'origin', 'templateId', 'type'].includes(key)) parts.push(v);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(d.basics);
  walk(d.sections);
  return norm(parts.join(' '));
}

export function scoreImport(d: ResumeDocument, x: Person): Score {
  const s: Score = {};
  const add = (m: Metric, ok: boolean) => {
    const t = (s[m] ??= { ok: 0, total: 0 });
    t.total++;
    if (ok) t.ok++;
  };

  add('name', norm(d.basics.fullName) === norm(x.name));
  add('email', norm(d.basics.email) === norm(x.email));
  add('phone', norm(d.basics.phone) === norm(x.phone));
  add('city', norm(d.basics.location?.city) === norm(x.city));

  const jobs = of(d, 'experience').flatMap((sec) => sec.items);
  for (const want of x.jobs) {
    const fit = (j: (typeof jobs)[number]) =>
      Number(norm(j.role) === norm(want.role)) + Number(norm(j.organization) === norm(want.org));
    const best = jobs.toSorted((a, b) => fit(b) - fit(a))[0];
    const found = best !== undefined && fit(best) > 0;
    add('jobs found', found);
    add('job title', found && norm(best.role) === norm(want.role));
    add('employer', found && norm(best.organization) === norm(want.org));
    add('start date', found && sameDate(best.dates.start, want.start));
    add('end date', found && sameDate(best.dates.end, want.end));
    add('bullets', found && best.bullets.length === want.bullets.length);
  }

  const schools = of(d, 'education').flatMap((sec) => sec.items);
  for (const want of x.education) {
    const fit = (e: (typeof schools)[number]) =>
      Number(norm(e.institution) === norm(want.institution)) +
      Number(norm(`${e.qualification} ${e.field ?? ''}`).includes(norm(want.qualification)));
    const best = schools.toSorted((a, b) => fit(b) - fit(a))[0];
    const found = best !== undefined && fit(best) > 0;
    add('education found', found);
    add('institution', found && norm(best.institution) === norm(want.institution));
    add('qualification', found && norm(best.qualification).startsWith(norm(want.qualification)));
    const end = best?.dates.end;
    add('education year', found && end !== undefined && end !== 'present' && end.year === want.end.year);
  }

  const skills = new Set(
    [...of(d, 'technicalSkills'), ...of(d, 'softSkills')].flatMap((sec) =>
      sec.groups.flatMap((g) => g.skills.map(norm)),
    ),
  );
  for (const k of x.skills) add('skills', skills.has(norm(k)));

  const certs = new Set(of(d, 'certifications').flatMap((sec) => sec.items.map((c) => norm(c.name))));
  for (const c of x.certifications ?? []) add('certifications', certs.has(norm(c)));

  const langs = new Set(of(d, 'languages').flatMap((sec) => sec.items.map((l) => norm(l.language))));
  for (const l of x.languages ?? []) add('languages', langs.has(norm(l)));

  const text = allText(d);
  const written = [
    x.name,
    x.email,
    ...x.jobs.flatMap((j) => [j.role, j.org, ...j.bullets]),
    ...x.education.map((e) => e.institution),
    ...x.skills,
  ];
  for (const w of written) add('text kept', text.includes(norm(w)));
  return s;
}
