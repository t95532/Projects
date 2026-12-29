import { describe, expect, it } from 'vitest';
import { allFixtures, FIXTURE_NAMES } from '../fixtures/index.ts';
import { checkResume, hasBlockingIssues, isSafeHref } from './checks.ts';
import { cloneWithNewIds, createResume, createSection, newId } from './factory.ts';
import { assertValidResume, DocumentValidationError, parseResumeDocument } from './migrate.ts';
import { ResumeDocumentSchema } from './schema.ts';
import type { ResumeDocument } from './types.ts';
import { SECTION_KINDS } from './types.ts';

const valid = (): ResumeDocument => structuredClone(allFixtures.shortFresher);
const ids = (d: unknown): string[] => JSON.stringify(d).match(/"id":"[^"]+"/g) ?? [];
const codes = (d: ResumeDocument) => checkResume(d).map((i) => `${i.severity}:${i.code}`);

describe('schema: valid documents', () => {
  it.each(FIXTURE_NAMES)('fixture %s parses', (name) => {
    expect(parseResumeDocument(allFixtures[name])).toMatchObject({ ok: true });
  });

  it('createResume produces a valid, empty draft (blank name is allowed for drafts)', () => {
    const doc = createResume({ title: 'My resume', now: new Date('2026-11-22T10:00:00Z') });
    expect(parseResumeDocument(doc).ok).toBe(true);
    expect(doc.basics.fullName).toBe('');
    expect(doc.revision).toBe(1);
    expect(doc.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it.each(SECTION_KINDS)('createSection(%s) is valid inside a document', (kind) => {
    const doc = { ...valid(), sections: [createSection(kind)] };
    expect(parseResumeDocument(doc).ok).toBe(true);
  });

  it('cloneWithNewIds gives every nested record a new id and resets revision', () => {
    const src = allFixtures.longSenior;
    const copy = cloneWithNewIds(src, 'Copy', new Date('2026-11-22T10:00:00Z'));
    expect(parseResumeDocument(copy).ok).toBe(true);
    const before = new Set(ids(src));
    expect(ids(copy).filter((x) => before.has(x))).toEqual([]);
    expect(copy.revision).toBe(1);
    expect(copy.title).toBe('Copy');
    expect(src.title).not.toBe('Copy'); // source untouched
  });
});

describe('schema: rejections', () => {
  /** Each case builds an invalid raw record from a valid document (no type assertions needed). */
  const cases: [string, (d: ResumeDocument) => unknown, RegExp][] = [
    ['unknown top-level field', (d) => ({ ...d, tracking: 'x' }), /Unrecognized key/],
    ['unknown nested field', (d) => ({ ...d, basics: { ...d.basics, ssn: '123' } }), /basics: Unrecognized key/],
    [
      'control character in text',
      (d) => ({ ...d, basics: { ...d.basics, fullName: 'A\u0007B' } }),
      /basics\.fullName: Contains control characters/,
    ],
    ['name too long', (d) => ({ ...d, basics: { ...d.basics, fullName: 'x'.repeat(101) } }), /basics\.fullName/],
    ['invalid timestamp', (d) => ({ ...d, createdAt: 'not-a-date' }), /createdAt/],
    ['bad enum', (d) => ({ ...d, settings: { ...d.settings, pageSize: 'A3' } }), /settings\.pageSize/],
    ['font scale out of range', (d) => ({ ...d, settings: { ...d.settings, fontScale: 2 } }), /settings\.fontScale/],
    ['bad accent colour', (d) => ({ ...d, settings: { ...d.settings, accentColor: 'red' } }), /settings\.accentColor/],
    [
      'unknown section kind',
      (d) => ({ ...d, sections: [...d.sections, { id: 'x', kind: 'hobbies', visible: true }] }),
      /sections\.\d/,
    ],
    ['revision 0', (d) => ({ ...d, revision: 0 }), /revision/],
  ];

  it.each(cases)('rejects %s', (_label, mutate, expected) => {
    const r = parseResumeDocument(mutate(valid()));
    expect(r).toMatchObject({
      ok: false,
      reason: 'invalid',
      issues: expect.arrayContaining([expect.stringMatching(expected)]),
    });
  });

  it('rejects month 13 and year 1800 in dates', () => {
    const doc = valid();
    const exp = doc.sections.find((s) => s.kind === 'experience');
    if (exp?.kind !== 'experience' || !exp.items[0]) throw new Error('fixture changed');
    exp.items[0].dates = { start: { year: 1800, month: 13 } };
    const r = parseResumeDocument(doc);
    expect(r).toMatchObject({ ok: false, issues: [expect.stringMatching(/year/), expect.stringMatching(/month/)] });
  });

  it('issues never contain the stored values (privacy)', () => {
    const secret = 'SECRET-PERSONAL-VALUE';
    const d = valid();
    const raw = {
      ...d,
      basics: { ...d.basics, fullName: `${secret}\u0001` },
      settings: { ...d.settings, pageSize: secret },
    };
    const r = parseResumeDocument(raw);
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain(secret);
  });

  it('assertValidResume throws a DocumentValidationError with path-only issues', () => {
    const doc = { ...valid(), revision: -1 };
    expect(() => assertValidResume(doc)).toThrow(DocumentValidationError);
  });
});

describe('migrations and versions', () => {
  it('flags data from a newer app version (must not be overwritten)', () => {
    const r = parseResumeDocument({ ...valid(), schemaVersion: 2 });
    expect(r).toMatchObject({ ok: false, reason: 'newer-version' });
  });

  it.each([
    ['missing schemaVersion', { title: 'x' }],
    ['non-integer schemaVersion', { schemaVersion: 1.5 }],
    ['not an object', 'hello'],
    ['array', []],
    ['null', null],
  ])('treats %s as invalid', (_label, raw) => {
    expect(parseResumeDocument(raw)).toMatchObject({ ok: false, reason: 'invalid' });
  });

  it('current-version documents are reported as not migrated', () => {
    const r = parseResumeDocument(valid());
    expect(r).toMatchObject({ ok: true, migrated: false });
  });
});

describe('content checks', () => {
  it.each(FIXTURE_NAMES)('fixture %s has no blocking errors', (name) => {
    expect(hasBlockingIssues(checkResume(allFixtures[name]))).toBe(false);
  });

  it('a new blank resume needs a name before export', () => {
    expect(codes(createResume({ title: 't' }))).toEqual(
      expect.arrayContaining(['error:name-required', 'warning:no-contact']),
    );
  });

  it('flags malformed email and phone', () => {
    const d = valid();
    d.basics.email = 'asha@';
    d.basics.phone = 'call me';
    expect(codes(d)).toEqual(expect.arrayContaining(['error:email-format', 'error:phone-format']));
  });

  it('flags unsafe links in contact links, projects and bullets', () => {
    const d = valid();
    d.basics.links = [{ id: newId(), label: 'x', url: 'javascript:alert(1)' }];
    const proj = d.sections.find((s) => s.kind === 'projects');
    if (proj?.kind !== 'projects' || !proj.items[0]) throw new Error('fixture changed');
    proj.items[0].url = 'ftp://example.com';
    proj.items[0].bullets.push({
      id: newId(),
      origin: 'user',
      content: [{ type: 'link', text: 'x', href: 'data:text/html,hi' }],
    });
    expect(codes(d).filter((c) => c === 'error:unsafe-url')).toHaveLength(3);
  });

  it('warns on end-before-start dates and very long bullets', () => {
    const d = valid();
    const exp = d.sections.find((s) => s.kind === 'experience');
    if (exp?.kind !== 'experience' || !exp.items[0]) throw new Error('fixture changed');
    exp.items[0].dates = { start: { year: 2024, month: 5 }, end: { year: 2023, month: 1 } };
    exp.items[0].bullets.push({ id: newId(), origin: 'user', content: [{ type: 'text', text: 'x'.repeat(300) }] });
    expect(codes(d)).toEqual(expect.arrayContaining(['warning:date-order', 'warning:long-bullet']));
  });

  it('ignores hidden sections', () => {
    const d = valid();
    const exp = d.sections.find((s) => s.kind === 'experience');
    if (exp?.kind !== 'experience' || !exp.items[0]) throw new Error('fixture changed');
    exp.items[0].dates = { start: { year: 2024 }, end: { year: 2020 } };
    exp.visible = false;
    expect(codes(d)).not.toContain('warning:date-order');
  });

  it('warns once per section when the PDF cannot show the characters, and points at the field', () => {
    const d = valid();
    d.basics.fullName = 'Asha नमस्ते';
    d.basics.headline = 'डेटा विश्लेषक';
    const exp = d.sections.find((s) => s.kind === 'experience');
    if (exp?.kind !== 'experience' || !exp.items[0]) throw new Error('fixture changed');
    const bullet = { id: newId(), origin: 'user' as const, content: [{ type: 'text' as const, text: 'Shipped ✓ 🚀' }] };
    exp.items[0].bullets.push(bullet);
    const found = checkResume(d).filter((i) => i.code === 'pdf-characters');
    expect(found.map((i) => i.path)).toEqual([
      ['basics', 'fullName'],
      ['sections', exp.id, 'items', exp.items[0].id, 'bullets', bullet.id],
    ]);
    expect(hasBlockingIssues(found)).toBe(false);
    exp.visible = false;
    expect(codes(d).filter((c) => c === 'warning:pdf-characters')).toHaveLength(1);
  });

  it('accepts the scripts and symbols the PDF font has', () => {
    const d = valid();
    d.basics.fullName = 'Žofia O’Brien-Łukasz';
    d.basics.headline = 'Привет · Ελλάδα · Nguyễn · ₹4.2 crore – “50%” → • €';
    expect(codes(d)).not.toContain('warning:pdf-characters');
  });

  it.each(FIXTURE_NAMES)('fixture %s uses only characters the PDF can show', (name) => {
    expect(checkResume(allFixtures[name]).map((i) => i.code)).not.toContain('pdf-characters');
  });

  it('messages never contain user text', () => {
    const d = valid();
    d.basics.email = 'SECRET@nowhere';
    expect(JSON.stringify(checkResume(d))).not.toContain('SECRET');
  });
});

describe('isSafeHref', () => {
  it.each([
    ['https://example.com/a?b=c', true],
    ['http://example.com', true],
    ['mailto:asha@example.com', true],
    ['javascript:alert(1)', false],
    ['JAVASCRIPT:alert(1)', false],
    ['data:text/html,hi', false],
    ['vbscript:x', false],
    ['/relative/path', false],
    ['example.com', false],
    ['', false],
  ])('%s â†’ %s', (href, expected) => expect(isSafeHref(href)).toBe(expected));
});

describe('schema object is strict for every section kind', () => {
  it('rejects an extra field inside a section', () => {
    const d = valid();
    Object.assign(d.sections[0]!, { extra: true });
    expect(ResumeDocumentSchema.safeParse(d).success).toBe(false);
  });
});
