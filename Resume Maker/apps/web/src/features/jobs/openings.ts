import { z } from 'zod';
import type { Job } from './JobResults.tsx';

// This route can load before the resume schemas configure Zod. Never probe dynamic code under our CSP.
z.config({ jitless: true });

// Keep the permitted host, route and query independent of upstream values.
const destination =
  /^https:\/\/himalayas\.app\/companies\/[a-z0-9][a-z0-9-]*\/jobs\/[a-z0-9][a-z0-9-]*(?:\?utm_source=api)?$/;
const label = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[^<>\p{Cc}\p{Cf}]+$/u);
const opening = z.strictObject({
  name: label,
  title: label,
  link: z.string().max(650).regex(destination),
  posted: z.int().positive(),
  expires: z.int().positive(),
  levels: z.array(label).max(8),
  tags: z.array(label).max(12),
  type: label.optional(),
  excerpt: z
    .string()
    .max(420)
    .regex(/^[^<>\p{Cc}\p{Cf}]*$/u),
});
export type Opening = z.infer<typeof opening>;
export const snapshot = z.strictObject({
  version: z.literal(1),
  updated: z.int().positive(),
  partial: z.boolean(),
  jobs: z.array(opening).max(200),
});
export type Snapshot = z.infer<typeof snapshot>;
export const DAY = 86400000;

export function available(data: Snapshot, now: number) {
  const age = now - data.updated;
  if (age < -300000 || age >= 7 * DAY) return [];
  return data.jobs.filter((j) => j.expires > now && j.posted <= now);
}

const includes = (query: string, text: string) =>
  query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => text.toLowerCase().includes(word));
export function matches(j: Opening, role: string, location: string, level: string) {
  return (
    includes(role, [j.title, j.name, ...j.tags, j.excerpt].join(' ')) &&
    includes(location, 'Remote India ' + j.title + ' ' + j.excerpt) &&
    (!level ||
      (level === 'Fresher' ? j.levels.includes('Entry-level') || j.type === 'Intern' : j.levels.includes(level)))
  );
}
export function asJob(j: Opening): Job {
  return {
    id: j.link,
    title: j.title,
    company: j.name,
    location: 'India',
    workplace: 'Remote',
    ...(j.type ? { employment: j.type } : {}),
    ...(j.levels.length ? { experience: j.levels.join(' / ') } : {}),
    posted: new Date(j.posted).toISOString().slice(0, 10),
    description: j.excerpt,
    source: 'Himalayas',
    posting: { url: j.link, approvedHost: 'himalayas.app' },
  };
}
