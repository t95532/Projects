// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { collect, normalize } from '../../../scripts/job-discovery/himalayas.ts';
import { available, DAY, matches, snapshot, asJob } from './openings.ts';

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
  expect(asJob(j).posting?.url).toBe(source.applicationLink);
  expect(j.excerpt).toBe('SQL and Python');
  expect(matches(j, '  EXAMPLE sql analyst ', 'India remote', 'Fresher')).toBe(true);
  expect(matches(j, 'analysis', 'London', '')).toBe(false);
  expect(matches(j, '', 'India', 'Senior')).toBe(false);
  expect(matches(j, 'sales', '', '')).toBe(false);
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
  const data = snapshot.parse({ version: 1, updated: now, partial: true, jobs: [job, normalize(source, now)] });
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
