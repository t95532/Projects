import { createResume } from '@applymate/resume-schema';
import { expect, it } from 'vitest';
import { emptyFilters, searchOpenings } from './jobSearch.ts';
import type { Opening } from './openings.ts';
import { resumeCriteria } from './resumeSearch.ts';

function opening(title: string, skills: string[]): Opening {
  return {
    title,
    skills,
    name: 'Example',
    posted: 1,
    expires: 2,
    link: 'https://himalayas.app/companies/example/jobs/example',
    levels: ['Mid-level'],
    tags: [],
    excerpt: 'Remote in Hyderabad',
  };
}

it('uses the target, headline, current or latest experience, then a visible project role', () => {
  const doc = createResume({ title: 'Sample' });
  const work = doc.sections.find((s) => s.kind === 'experience')!;
  const projects = doc.sections.find((s) => s.kind === 'projects')!;
  projects.items.push({ id: 'project', name: 'Sample', role: 'Data Analyst', technologies: ['SQL'], bullets: [] });
  expect(resumeCriteria(doc)).toMatchObject({ role: 'Data Analyst', source: 'project role', skills: ['SQL'] });
  const position = { organization: 'Example', bullets: [] };
  work.items.push(
    { ...position, id: 'past', role: 'Intern', dates: { end: { year: 2023 } } },
    { ...position, id: 'recent', role: 'Data Engineer', dates: { end: { year: 2025 } } },
  );
  expect(resumeCriteria(doc).role).toBe('Data Engineer');
  work.items.push({
    ...position,
    id: 'current',
    role: 'Data Scientist',
    dates: { end: 'present' },
    technologies: ['Python'],
  });
  doc.basics.headline = 'Fresher';
  expect(resumeCriteria(doc)).toMatchObject({
    role: 'Data Scientist',
    source: 'work experience',
    skills: ['Python', 'SQL'],
  });
  doc.basics.headline = 'Machine Learning Engineer | Python and SQL';
  expect(resumeCriteria(doc)).toMatchObject({ role: 'Machine Learning Engineer', source: 'headline' });
  doc.targetRole = '  Product Manager ';
  expect(resumeCriteria(doc)).toMatchObject({ role: 'Product Manager', source: 'target role' });
});

it('ignores contact, resume name, employer and hidden sections and deduplicates technical skills', () => {
  const doc = createResume({ title: 'Data Scientist' });
  doc.basics.fullName = 'Python';
  doc.basics.email = 'java@example.com';
  const work = doc.sections.find((s) => s.kind === 'experience')!;
  work.items.push({ id: 'past', organization: 'SQL', role: '', dates: {}, bullets: [] });
  const group = doc.sections.find((s) => s.kind === 'technicalSkills')!;
  group.groups.push({ id: 'skill', skills: ['SQL', 'sql', ' Power BI '] });
  group.visible = false;
  expect(resumeCriteria(doc)).toMatchObject({ role: '', skills: [] });
  group.visible = true;
  const summary = doc.sections.find((s) => s.kind === 'summary')!;
  summary.content = [{ type: 'text', text: 'I used Python and SQL.' }];
  expect(resumeCriteria(doc)).toMatchObject({ role: '', source: 'skills', skills: ['SQL', 'Power BI', 'Python'] });
});

it('prefers shared skills within the requested title and excludes unrelated roles with those same skills', () => {
  const jobs = [
    opening('Data Scientist', ['Java']),
    opening('Senior Data Scientist', ['SQL', 'Python']),
    opening('Recruiter', ['SQL', 'Python']),
  ];
  const filters = { ...emptyFilters, role: 'Data Scientist' };
  expect(searchOpenings(jobs, filters)[0]?.title).toBe('Data Scientist');
  const result = searchOpenings(jobs, { ...filters, resumeSkills: ['Python', 'sql', 'SQL'] });
  expect(result.map((j) => j.title)).toEqual(['Senior Data Scientist', 'Data Scientist']);
  expect(result[0]?.sharedSkills).toEqual(['Python', 'sql']);
  expect(result[1]?.sharedSkills).toBeUndefined();
});

it('matches skills alone as whole terms, keeps other filters and never expands an empty resume to every listing', () => {
  const jobs = [
    opening('Developer', ['JavaScript', 'NoSQL']),
    opening('Analyst', ['SQL']),
    opening('Data Engineer', ['SQL', 'Python']),
  ];
  const filters = { ...emptyFilters, resumeSkills: ['SQL', 'Python', 'Java'] };
  expect(searchOpenings(jobs, filters).map((j) => j.title)).toEqual(['Data Engineer', 'Analyst']);
  expect(searchOpenings(jobs, { ...filters, location: 'London' })).toEqual([]);
  expect(searchOpenings(jobs, { ...filters, level: 'Senior' })).toEqual([]);
  expect(searchOpenings(jobs, { ...filters, resumeSkills: [] })).toEqual([]);
  expect(searchOpenings(jobs, emptyFilters)).toHaveLength(3);
});

it('does not infer a resume role from a skill or surface a company-name match as a job title', () => {
  const doc = createResume({ title: 'Sample' });
  doc.basics.headline = 'Python | SQL';
  expect(resumeCriteria(doc)).toMatchObject({ role: '', source: 'skills', skills: ['Python', 'SQL'] });
  const jobs = [
    { ...opening('Sales Partner', []), name: 'Sample Recruiters' },
    { ...opening('Painter', []), excerpt: 'Contact the recruiter for details.' },
    opening('Technical Recruiter', []),
  ];
  const filters = { ...emptyFilters, role: 'Recruiter', resumeSkills: ['Python'] };
  expect(searchOpenings(jobs, filters).map((job) => job.title)).toEqual(['Technical Recruiter']);
  expect(searchOpenings(jobs, { ...emptyFilters, role: 'Sample Recruiters' })[0]?.title).toBe('Sales Partner');
});
it('only matches single-letter languages against explicit posting skills', () => {
  const jobs = [opening('Statistician', ['R']), { ...opening('Engineer', []), excerpt: 'R & D' }];
  expect(searchOpenings(jobs, { ...emptyFilters, resumeSkills: ['R'] }).map((job) => job.title)).toEqual([
    'Statistician',
  ]);
});
