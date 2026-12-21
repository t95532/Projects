import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { SKILLS } from '../../../../packages/ats-engine/src/skills.ts';
import { snapshot, type Opening } from '../../src/features/jobs/openings.ts';

// Public search API, section 113 of https://himalayas.app/terms.
// Fixed India queries only. No resume, visitor data, secret or user query enters the build.
const endpoint = 'https://himalayas.app/jobs/api/search?country=IN&exclude_worldwide=true&ai_training=hide';
// One fixed set for everyone, including non-technical roles. A time-ordered page
// alone can miss every opening for a role even when the provider has many.
const roleQueries = [
  'data scientist',
  'software engineer',
  'data analyst',
  'sales',
  'machine learning',
  'customer support',
  'marketing',
  'data engineer',
  'finance',
  'human resources',
  'frontend developer',
  'product manager',
  'quality assurance',
  'business analyst',
  'backend developer',
  'devops',
  'designer',
  'operations',
  'cybersecurity',
  'healthcare',
  'network engineer',
  'java developer',
  'python developer',
  'project manager',
  'financial analyst',
  'php developer',
];
const searches = [
  '&sort=recent&page=1',
  '&sort=recent&q=data+scientist',
  '&sort=recent&seniority=Entry-level',
  ...roleQueries.map((q) => '&sort=relevant&' + new URLSearchParams({ q }).toString()),
  '&sort=recent&page=2',
];

// Only dictionary labels leave the build. Never publish upstream HTML, links
// from a description, or arbitrary user-supplied keywords as skill names.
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
function extractSkills(description: string) {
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

const row = z.object({
  title: z.string(),
  companyName: z.string(),
  locationRestrictions: z.array(z.string()),
  applicationLink: z.string(),
  guid: z.string(),
  pubDate: z.int(),
  expiryDate: z.int(),
  seniority: z.array(z.string()).nullish(),
  categories: z.array(z.string()).nullish(),
  employmentType: z.string().nullish(),
  excerpt: z.string().nullish(),
  description: z.string().nullish(),
});
const page = z.object({ jobs: z.array(z.unknown()).max(20) });
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
export function normalize(value: unknown, now: number): Opening | undefined {
  const parsed = row.safeParse(value);
  if (!parsed.success) return;
  const j = parsed.data;
  if (
    !j.locationRestrictions.includes('India') ||
    j.expiryDate * 1000 <= now ||
    j.pubDate * 1000 > now ||
    j.applicationLink.split('?')[0] !== j.guid
  )
    return;
  const result = snapshot.shape.jobs.element.safeParse({
    name: clean(j.companyName),
    title: clean(j.title),
    link: j.applicationLink,
    posted: j.pubDate * 1000,
    expires: j.expiryDate * 1000,
    levels: j.seniority ?? [],
    type: j.employmentType ?? undefined,
    tags: (j.categories ?? []).slice(0, 12).map((v) => v.replaceAll('-', ' ')),
    skills: extractSkills(j.description ?? ''),
    excerpt: clean(j.excerpt ?? '').slice(0, 420),
  });
  return result.success ? result.data : undefined;
}

async function readPage(query: string, signal: AbortSignal) {
  const response = await fetch(endpoint + query, {
    signal,
    redirect: 'error',
    credentials: 'omit',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok || !response.body || !response.headers.get('content-type')?.startsWith('application/json')) {
    await response.body?.cancel();
    throw new Error('Unavailable job source');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let data = '';
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 2000000) throw new Error('Job page too large');
      data += decoder.decode(chunk.value, { stream: true });
    }
  } finally {
    await reader.cancel();
  }
  return page.parse(JSON.parse(data + decoder.decode())).jobs;
}
export async function collect() {
  const updated = Date.now();
  const jobs = new Map<string, Opening>();
  const deadline = AbortSignal.timeout(90000);
  let pages = 0;
  for (const query of searches) {
    try {
      const values = await readPage(query, AbortSignal.any([deadline, AbortSignal.timeout(12000)]));
      pages++;
      for (const value of values) {
        const j = normalize(value, updated);
        if (j) jobs.set(j.link.split('?')[0] ?? j.link, j);
      }
    } catch {
      // Stop on any failure, including throttling. Never retry a blocked request in the same build.
      break;
    }
  }
  return snapshot.parse({
    version: 2,
    updated,
    partial: pages !== searches.length,
    jobs: [...jobs.values()].toSorted((a, b) => b.posted - a.posted),
  });
}
export async function publishOpenings(outDir: string) {
  const data = await collect();
  if (!data.jobs.length) throw new Error('No valid India openings. Keep the previous Pages deployment.');
  // Tabs still controlled by the previous service worker accept only the old
  // 200-row schema. Keep those clients working across the update.
  const legacy = { ...data, version: 1, jobs: data.jobs.slice(0, 200).map(({ skills: _skills, ...job }) => job) };
  await writeFile(join(outDir, 'jobs', 'openings.json'), JSON.stringify(legacy));
  await writeFile(join(outDir, 'jobs', 'openings-v2.json'), JSON.stringify(data));
  process.stdout.write(
    'India openings from Himalayas: ' + data.jobs.length + (data.partial ? ' (partial)' : '') + '\n',
  );
}
