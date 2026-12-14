/**
 * Offline boundary for a single reviewed employer snapshot. No network, browser,
 * storage or deployment access. The operator's review and link checks MUST come
 * from outside the feed. No provider or board is enabled by this module.
 */
import { z } from 'zod';

const token = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const text = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[^<>\p{Cc}\p{Cf}]+$/u);
const date = z.iso.datetime();
const scope = { provider: token, board: token };
const review = z.strictObject({
  ...scope,
  employer: text,
  evidenceRef: token,
  attribution: text,
  validFrom: date,
  validUntil: date,
  maxAgeSeconds: z.int().positive().max(86400),
  costInr: z.literal(0),
  requiresBilling: z.literal(false),
  read: z.literal(true),
  commercialDisplay: z.literal(true),
  cache: z.literal(true),
  redistribute: z.literal(true),
  verifyDestinations: z.literal(true),
  hosts: z.array(z.hostname()).min(1).max(8),
});

// Only the small set of fields approved for a first pilot can cross this boundary.
const record = z.strictObject({
  id: token,
  title: text,
  location: text,
  eligibility: z.enum(['IN', 'excluded', 'unknown']),
  listed: z.boolean(),
  open: z.boolean(),
  url: z.string().max(2048),
  publishedAt: date.optional(),
  updatedAt: date.optional(),
  expiresAt: date.optional(),
});
const snapshot = z.strictObject({
  ...scope,
  retrievedAt: date,
  complete: z.literal(true),
  records: z.array(record).max(1000),
});
const destination = z.strictObject({
  ...scope,
  id: token,
  url: z.string().max(2048),
  kind: z.enum(['application', 'posting']),
  verifiedAt: date,
  sameOpenRole: z.literal(true),
  publicRouteVerified: z.literal(true),
});

export type BoardReview = z.input<typeof review>;
export type DestinationCheck = z.input<typeof destination>;

function allowedLink(raw: string, hosts: string[]): URL | undefined {
  if (!raw.startsWith('https://') || /[\s\\]/u.test(raw)) return;
  try {
    const u = new URL(raw);
    if (u.username || u.password || u.port || u.pathname === '/' || u.hash) return;
    if (
      !hosts.includes(u.hostname) ||
      !/\.[a-z]{2,}$/.test(u.hostname) ||
      /\.(local|localhost|internal)$/.test(u.hostname)
    )
      return;
    return u;
  } catch {
    return;
  }
}

/** Emit an in-memory review artifact only. Invalid, partial or stale input fails closed. */
export function prepareCatalog(raw: string, permission: unknown, evidence: unknown, now: Date) {
  const validated = review.safeParse(permission);
  if (!validated.success) throw new Error('Invalid board permission');
  const policy = validated.data;
  const clock = now.getTime();
  const start = Date.parse(policy.validFrom);
  const end = Date.parse(policy.validUntil);
  if (!Number.isFinite(clock) || clock < start || clock >= end) throw new Error('Inactive permission');
  if (Buffer.byteLength(raw) > 2 * 1024 * 1024) throw new Error('Snapshot exceeds size limit');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SyntaxError('Invalid snapshot JSON');
  }
  const decoded = snapshot.safeParse(parsed);
  if (!decoded.success) throw new Error('Invalid snapshot');
  const source = decoded.data;
  if (source.provider !== policy.provider || source.board !== policy.board) throw new Error('Board mismatch');
  const retrieved = Date.parse(source.retrievedAt);
  const deadline = Math.min(end, retrieved + policy.maxAgeSeconds * 1000);
  if (retrieved < start || retrieved > clock || clock >= deadline) throw new Error('Snapshot outside permitted window');
  const checks = z.array(destination).max(1000).safeParse(evidence);
  if (!checks.success) throw new Error('Invalid destination evidence');
  const verified = new Map<string, DestinationCheck>();
  for (const check of checks.data) {
    const time = Date.parse(check.verifiedAt);
    if (
      check.provider !== policy.provider ||
      check.board !== policy.board ||
      time < retrieved ||
      time > clock ||
      verified.has(check.id)
    )
      throw new Error('Invalid destination evidence');
    verified.set(check.id, check);
  }

  const counts = { received: source.records.length, closed: 0, excluded: 0, unknown: 0, unverified: 0, duplicates: 0 };
  const seen = new Map<string, string>();
  const links = new Set<string>();
  const jobs = [];
  let validUntil = deadline;
  for (const item of source.records) {
    const fingerprint = JSON.stringify(item);
    const prior = seen.get(item.id);
    if (prior && prior !== fingerprint) throw new Error('Conflicting records for one ID');
    if (prior) {
      counts.duplicates++;
      continue;
    }
    seen.set(item.id, fingerprint);
    const expiry = item.expiresAt ? Date.parse(item.expiresAt) : deadline;
    if (!item.listed || !item.open || expiry <= clock) {
      counts.closed++;
      continue;
    }
    if (item.eligibility !== 'IN') {
      counts[item.eligibility]++;
      continue;
    }
    const link = allowedLink(item.url, policy.hosts);
    const check = verified.get(item.id);
    if (!link || !check || check.url !== item.url) {
      counts.unverified++;
      continue;
    }
    if (links.has(link.href)) {
      counts.duplicates++;
      continue;
    }
    links.add(link.href);
    validUntil = Math.min(validUntil, expiry);
    jobs.push({
      id: [source.provider, source.board, item.id].join(':'),
      company: policy.employer,
      title: item.title,
      location: item.location,
      source: policy.attribution,
      ...(item.publishedAt ? { posted: item.publishedAt } : {}),
      ...(item.updatedAt ? { updatedAt: item.updatedAt } : {}),
      posting: { url: link.href, kind: check.kind, verifiedAt: check.verifiedAt },
    });
  }
  return {
    counts,
    catalog: {
      schemaVersion: 1,
      provider: source.provider,
      board: source.board,
      retrievedAt: source.retrievedAt,
      generatedAt: now.toISOString(),
      validUntil: new Date(validUntil).toISOString(),
      jobs,
    },
  };
}
