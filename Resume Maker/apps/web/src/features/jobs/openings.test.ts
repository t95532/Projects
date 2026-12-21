// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { collect, normalize } from '../../../scripts/job-discovery/himalayas.ts';
import { available, DAY, snapshot, asJob } from './openings.ts';

import { emptyFilters, searchOpenings } from './jobSearch.ts';

const now = 1800000000000;
const guid = 'https://himalayas.app/companies/example/jobs/data-analyst';
const source = {
  title: 'Data analyst',
  companyName: 'Example',
  locationRestrictions: ['India'],
  guid,
  applicationLink: guid + '?utm_source=api',
  pubDate: now / 1000 - 100,
  expiryDate: now / 1000 + 120,
  seniority: ['Entry-level'],
  categories: ['Data-Analysis'],
  employmentType: 'Full Time',
  excerpt: '  SQL  and  Python  ',
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it('retains the source link and filters India listings locally', () => {
  const j = normalize(source, now)!;
  const matches = (role: string, location: string, level: string) =>
    searchOpenings([j], { ...emptyFilters, role, location, level }).length === 1;
  expect(asJob(j).posting?.url).toBe(source.applicationLink);
  expect(j.excerpt).toBe('SQL and Python');
  expect(matches('  EXAMPLE sql analyst ', 'India remote', 'Fresher')).toBe(true);
  expect(matches('analysis', 'London', '')).toBe(false);
  expect(matches('', 'India', 'Senior')).toBe(false);
  expect(matches('sales', '', '')).toBe(false);
});
it('rejects expired, non-India, future, markup and mismatched records', () => {
  for (const patch of [
    { locationRestrictions: [] },
    { locationRestrictions: ['Indonesia'] },
    { expiryDate: now / 1000 },
    { pubDate: now / 1000 + 1 },
    { companyName: '<b>text</b>' },
    { title: '' },
    { guid: guid + '-other' },
  ])
    expect(normalize({ ...source, ...patch }, now)).toBeUndefined();
});
it('accepts only fixed provider routes and the permitted attribution', () => {
  for (const url of [
    guid.replace('.app/', '.app.fake/'),
    guid.replace('https:', 'http:'),
    guid + '?to=https://fake.example',
    guid + '/../jobs/another',
    guid + '#foo',
    guid + '%00',
    guid.replace('/jobs/', '/other/'),
  ]) {
    expect(normalize({ ...source, guid: url.split('?')[0], applicationLink: url }, now)).toBeUndefined();
  }
});
it('rechecks expiry and the overall age when a page stays open', () => {
  const job = normalize({ ...source, expiryDate: now / 1000 + (10 * DAY) / 1000 }, now)!;
  const data = snapshot.parse({ version: 2, updated: now, partial: true, jobs: [job, normalize(source, now)] });
  expect(available(data, now)).toHaveLength(2);
  expect(available(data, now + 120000)).toHaveLength(1);
  expect(available(data, now + 7 * DAY)).toHaveLength(0);
  expect(available(data, now - DAY)).toHaveLength(0);
});
it('deduplicates the posting and stops at the first rate limit', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  const read = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ jobs: [source, { ...source, applicationLink: guid }, {}] }))
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  vi.stubGlobal('fetch', read);
  const data = await collect();
  expect(read).toHaveBeenCalledTimes(2);
  expect(data.partial).toBe(true);
  expect(data.jobs).toHaveLength(1);
});

function exampleRole(title: string, skills: string[] = [], tags: string[] = []) {
  return {
    ...normalize(source, now)!,
    title,
    skills,
    tags,
    excerpt: '',
    link: guid + '-' + title.toLowerCase().replaceAll(' ', '-'),
  };
}
const dataRoles = [
  exampleRole('Machine Learning Engineer', ['Python', 'SQL']),
  { ...exampleRole('Water Quality Scientist'), excerpt: 'Gather environmental data and samples.' },
  exampleRole('Senior Data Scientist', ['SQL', 'Python', 'Machine Learning']),
  exampleRole('Data Scientist', ['Python']),
  exampleRole('Sales Manager'),
];
it('ranks real titles before nearby roles and rejects accidental word overlap', () => {
  const results = searchOpenings(dataRoles, { ...emptyFilters, role: 'Data Scientist' });
  expect(results.map((j) => j.title)).toEqual(['Data Scientist', 'Senior Data Scientist', 'Machine Learning Engineer']);
  expect(results[2]?.matchReason).toBe('Related role');
  expect(searchOpenings(dataRoles, { ...emptyFilters, role: 'Data Science' })[0]?.title).toContain('Data Scientist');
});
it('ranks a pasted posting by the role and skills even with extra words', () => {
  const text =
    'Hiring a data scientist with 3 years of experience in Python, SQL, and machine learning. Build forecasts.';
  for (const filters of [{ description: text }, { role: text }, { role: 'Data Scientist', description: text }]) {
    const results = searchOpenings(dataRoles, { ...emptyFilters, ...filters });
    expect(results[0]?.title).toContain('Data Scientist');
    expect(results[0]?.matchReason).toContain('Python');
    expect(results.some((j) => j.title.includes('Sales'))).toBe(false);
    expect(results.some((j) => j.title.includes('Water'))).toBe(false);
  }
});
it('recognizes common role names and matches whole technical terms', () => {
  const roles = [
    exampleRole('Frontend Developer', ['JavaScript']),
    exampleRole('Backend Developer', ['Java']),
    exampleRole('Machine Learning Engineer'),
    exampleRole('Data Engineer', ['NoSQL']),
  ];
  for (const [role, title] of [
    ['java', 'Backend Developer'],
    ['ML Engineer', 'Machine Learning Engineer'],
    ['front-end developer', 'Frontend Developer'],
  ] as const) {
    expect(searchOpenings(roles, { ...emptyFilters, role })[0]?.title).toBe(title);
  }
  expect(searchOpenings(roles, { ...emptyFilters, role: 'Java' })).toHaveLength(1);
  expect(searchOpenings(roles, { ...emptyFilters, role: 'SQL' })).toHaveLength(0);
  expect(searchOpenings(roles, { ...emptyFilters, role: 'Unknown role xyz' })).toHaveLength(0);
});
it('keeps explicit filters even when related jobs would match', () => {
  for (const filter of [{ level: 'Senior' }, { location: 'Hyderabad' }]) {
    expect(searchOpenings(dataRoles, { ...emptyFilters, role: 'data scientist', ...filter })).toHaveLength(0);
  }
  expect(
    searchOpenings(dataRoles, { ...emptyFilters, role: 'ML engineer', level: 'Fresher', location: 'India' })[0]?.title,
  ).toBe('Machine Learning Engineer');
});
it('extracts known skill labels from the full posting without exposing the markup or original text', () => {
  const row = normalize(
    { ...source, excerpt: '', description: '<p>Private example JD. Work with <b>Python</b>, Power BI and SQL.</p>' },
    now,
  )!;
  expect(row.skills).toEqual(expect.arrayContaining(['SQL', 'Power BI', 'Python']));
  expect(JSON.stringify(row)).not.toContain('Private example');
  expect(
    searchOpenings([row], {
      ...emptyFilters,
      description: 'Join our new team to deliver reports with SQL, Power BI and Python.',
    }),
  ).toHaveLength(1);
});
