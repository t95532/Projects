import { expect, it, vi } from 'vitest';
import {
  prepareCatalog,
  type BoardReview,
  type DestinationCheck,
} from '../../apps/web/scripts/job-discovery/catalog.ts';

// Synthetic fixtures only. The reserved .example host has no real listings.
const board = { provider: 'synthetic', board: 'fixture' };
const grant: BoardReview = {
  ...board,
  employer: 'Synthetic employer',
  evidenceRef: 'test-only',
  attribution: 'Synthetic source',
  validFrom: '2026-01-01T00:00:00Z',
  validUntil: '2026-01-03T00:00:00Z',
  maxAgeSeconds: 3600,
  costInr: 0,
  requiresBilling: false,
  read: true,
  commercialDisplay: true,
  cache: true,
  redistribute: true,
  verifyDestinations: true,
  hosts: ['jobs.example'],
};
const now = new Date('2026-01-02T12:30:00Z');
const row = {
  id: '123',
  title: 'Synthetic role',
  location: 'Pune',
  eligibility: 'IN',
  listed: true,
  open: true,
  url: 'https://jobs.example/posting?job=123',
};
const check: DestinationCheck = {
  ...board,
  id: row.id,
  url: row.url,
  kind: 'posting',
  sameOpenRole: true,
  publicRouteVerified: true,
  verifiedAt: '2026-01-02T12:25:00Z',
};
const snapshot = { ...board, complete: true, retrievedAt: '2026-01-02T12:00:00Z', records: [row] };
const raw = JSON.stringify(snapshot);

it.each([
  'read',
  'commercialDisplay',
  'cache',
  'redistribute',
  'verifyDestinations',
  'evidenceRef',
  'costInr',
  'requiresBilling',
])('rejects missing permission evidence for %s', (field) => {
  expect(() => prepareCatalog(raw, { ...grant, [field]: undefined }, [check], now)).toThrow('Invalid board permission');
});

it.each([
  { costInr: 1 },
  { requiresBilling: true },
  { board: 'wrong' },
  { redistribute: false },
  { validUntil: now.toISOString() },
  { validFrom: '2026-01-02T12:01:00Z' },
])('blocks unauthorized snapshots %o', (change) => {
  expect(() => prepareCatalog(raw, { ...grant, ...change }, [check], now)).toThrow(
    /permission|Board mismatch|permitted window/,
  );
});

it.each([
  { complete: false },
  { retrievedAt: '2026-01-02T11:30:00Z' },
  { retrievedAt: '2026-01-02T13:00:00Z' },
  { records: [{ ...row, title: '<img onerror=bad>' }] },
  { records: [{ ...row, approvedHost: 'bad.example' }] },
  { records: [row, { ...row, open: false }] },
  { records: Array.from({ length: 1001 }, () => row) },
])('rejects an unsafe or incomplete snapshot %#', (change) => {
  expect(() => prepareCatalog(JSON.stringify({ ...snapshot, ...change }), grant, [check], now)).toThrow(
    /snapshot|Snapshot|Conflicting records/,
  );
});

it('bounds UTF-8 bytes before parsing and rejects malformed content', () => {
  expect(() => prepareCatalog('₹'.repeat(800000), grant, [], now)).toThrow('size limit');
  expect(() => prepareCatalog('<html>', grant, [], now)).toThrow(SyntaxError);
});

it.each([
  'http://jobs.example/post',
  'https://jobs.example/',
  'https://jobs.example.evil.example/post',
  'https://jobs.example:8080/post',
  'https://user@jobs.example/post',
  'https://127.0.0.1/job',
  'https://[::1]/job',
  'https://jobs.example/post#x',
  'javascript:alert(1)',
  'https://jobs.example\\post',
])('rejects %s even with a matching check', (url) => {
  const result = prepareCatalog(
    JSON.stringify({ ...snapshot, records: [{ ...row, url }] }),
    grant,
    [{ ...check, url }],
    now,
  );
  expect(result.catalog.jobs).toEqual([]);
  expect(result.counts.unverified).toBe(1);
});

it('binds destination evidence to the exact ID, URL, board and latest collection', () => {
  for (const evidence of [[], [{ ...check, id: 'other' }], [{ ...check, url: row.url + '4' }]]) {
    expect(prepareCatalog(raw, grant, evidence, now).catalog.jobs).toEqual([]);
  }
  for (const change of [
    { board: 'other' },
    { sameOpenRole: false },
    { publicRouteVerified: false },
    { verifiedAt: grant.validFrom },
    { verifiedAt: grant.validUntil },
  ]) {
    expect(() => prepareCatalog(raw, grant, [{ ...check, ...change }], now)).toThrow('Invalid destination evidence');
  }
});

it('keeps missing fields absent, separates timestamps and distinguishes a form from a detail link without requests', () => {
  const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unexpected network'));
  try {
    const expiry = '2026-01-02T12:45:00Z';
    const input = JSON.stringify({
      ...snapshot,
      records: [{ ...row, expiresAt: expiry, updatedAt: snapshot.retrievedAt }],
    });
    const { catalog } = prepareCatalog(input, grant, [check], now);
    expect(catalog.validUntil).toBe('2026-01-02T12:45:00.000Z');
    expect(catalog.jobs[0]).toEqual({
      id: 'synthetic:fixture:123',
      company: grant.employer,
      title: row.title,
      location: row.location,
      updatedAt: snapshot.retrievedAt,
      source: grant.attribution,
      posting: { url: row.url, kind: 'posting', verifiedAt: check.verifiedAt },
    });
    expect(prepareCatalog(input, grant, [{ ...check, kind: 'application' }], now).catalog.jobs[0]?.posting.kind).toBe(
      'application',
    );
    expect(JSON.stringify(catalog)).not.toContain(grant.evidenceRef);
    expect(network).not.toHaveBeenCalled();
  } finally {
    network.mockRestore();
  }
});

it('counts unlisted, closed, expired, ineligible, ambiguous remote and duplicate rows independently', () => {
  const records = [
    row,
    row,
    { ...row, id: 'b' },
    { ...row, id: 'c', listed: false },
    { ...row, id: 'd', open: false },
    { ...row, id: 'e', expiresAt: now.toISOString() },
    { ...row, id: 'f', eligibility: 'excluded' },
    { ...row, id: 'g', location: 'Remote', eligibility: 'unknown' },
  ];
  const result = prepareCatalog(JSON.stringify({ ...snapshot, records }), grant, [check, { ...check, id: 'b' }], now);
  expect(result.counts).toEqual({ received: 8, closed: 3, duplicates: 2, excluded: 1, unknown: 1, unverified: 0 });
  expect(result.catalog.jobs).toHaveLength(1);
});
