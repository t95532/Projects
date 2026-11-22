// @vitest-environment node
import { createResume, ResumeDocumentSchema } from '@applymate/resume-schema';
import { describe, expect, it } from 'vitest';
import {
  cleanText,
  formatList,
  hasFormatting,
  insertAfter,
  moveById,
  optional,
  parseList,
  parsePartialDate,
  plainToRich,
  removeById,
  richToPlain,
} from './docOps.ts';
import { COALESCE_MS, HISTORY_LIMIT, historyReducer, initHistory, redoLabel, undoLabel } from './history.ts';
import { createIssueTracker, describeLocation, displayKey, indexIssues } from './issues.ts';

const change = (v: number) => ({ type: 'change', recipe: () => v, label: `set ${v}`, at: 0 }) as const;

describe('history', () => {
  it('records changes and undoes/redoes them in order', () => {
    let h = initHistory(0);
    h = historyReducer(h, change(1));
    h = historyReducer(h, change(2));
    expect(h.present).toBe(2);
    expect(undoLabel(h)).toBe('set 2');
    h = historyReducer(h, { type: 'undo' });
    expect(h.present).toBe(1);
    expect(redoLabel(h)).toBe('set 2');
    h = historyReducer(h, { type: 'undo' });
    expect(h.present).toBe(0);
    expect(undoLabel(h)).toBeUndefined();
    h = historyReducer(h, { type: 'undo' }); // nothing to undo: unchanged
    expect(h.present).toBe(0);
    h = historyReducer(h, { type: 'redo' });
    h = historyReducer(h, { type: 'redo' });
    expect(h.present).toBe(2);
    expect(redoLabel(h)).toBeUndefined();
  });

  it('a new change clears the redo stack', () => {
    let h = historyReducer(historyReducer(initHistory(0), change(1)), change(2));
    h = historyReducer(h, { type: 'undo' });
    h = historyReducer(h, change(3));
    expect(h.future).toHaveLength(0);
    expect(h.present).toBe(3);
  });

  it('coalesces typing in one field within the time window into one undo step', () => {
    let h = initHistory('');
    h = historyReducer(h, { type: 'change', recipe: () => 'a', label: 'Edit name', key: 'name', at: 1000 });
    h = historyReducer(h, { type: 'change', recipe: () => 'ab', label: 'Edit name', key: 'name', at: 1300 });
    h = historyReducer(h, { type: 'change', recipe: () => 'abc', label: 'Edit name', key: 'name', at: 1700 });
    expect(h.past).toHaveLength(1);
    h = historyReducer(h, { type: 'undo' });
    expect(h.present).toBe('');
  });

  it('does not coalesce across fields, after a pause, or for un-keyed changes', () => {
    let h = initHistory('');
    h = historyReducer(h, { type: 'change', recipe: () => 'a', label: 'x', key: 'name', at: 0 });
    h = historyReducer(h, { type: 'change', recipe: () => 'b', label: 'x', key: 'email', at: 10 });
    h = historyReducer(h, { type: 'change', recipe: () => 'c', label: 'x', key: 'email', at: 10 + COALESCE_MS });
    h = historyReducer(h, { type: 'change', recipe: () => 'd', label: 'x', at: 20 + COALESCE_MS });
    expect(h.past).toHaveLength(4);
  });

  it('ignores changes that return the same value, caps the history and resets', () => {
    const same = initHistory(5);
    expect(historyReducer(same, { type: 'change', recipe: (v) => v, label: 'noop', at: 0 })).toBe(same);
    let h = initHistory(0);
    for (let i = 1; i <= HISTORY_LIMIT + 20; i++) h = historyReducer(h, change(i));
    expect(h.past).toHaveLength(HISTORY_LIMIT);
    h = historyReducer(h, { type: 'reset', value: 99 });
    expect(h).toEqual(initHistory(99));
  });
});

describe('document helpers', () => {
  it('cleanText removes control characters, flattens single-line input and enforces the limit', () => {
    expect(cleanText('a\u0000b\u0007c\u007F', 100)).toBe('abc');
    expect(cleanText('line1\r\nline2\tx', 100)).toBe('line1 line2 x');
    expect(cleanText('p1\r\np2\rp3', 100, true)).toBe('p1\np2\np3');
    expect(cleanText('abcdef', 3)).toBe('abc');
  });

  it('optional() drops blank values', () => {
    expect(optional('')).toBeUndefined();
    expect(optional('   ')).toBeUndefined();
    expect(optional(' x ')).toBe(' x ');
  });

  it('converts rich text to plain text and back, and detects formatting', () => {
    expect(plainToRich('')).toEqual([]);
    expect(plainToRich('Hi')).toEqual([{ type: 'text', text: 'Hi' }]);
    const rich = [
      { type: 'text' as const, text: 'Built ', bold: true },
      { type: 'link' as const, text: 'site', href: 'https://example.com' },
    ];
    expect(richToPlain(rich)).toBe('Built site');
    expect(hasFormatting(rich)).toBe(true);
    expect(hasFormatting(plainToRich('plain'))).toBe(false);
  });

  it('parses and formats comma-separated lists', () => {
    expect(parseList(' Python, SQL ,, Power BI,\nExcel ')).toEqual(['Python', 'SQL', 'Power BI', 'Excel']);
    expect(formatList(['a', 'b'])).toBe('a, b');
  });

  it('moves, removes and inserts by id without mutating the input', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const frozen = Object.freeze([...items]);
    expect(moveById([...frozen], 'a', 1).map((i) => i.id)).toEqual(['b', 'a', 'c']);
    expect(moveById([...frozen], 'c', -2).map((i) => i.id)).toEqual(['c', 'a', 'b']);
    const edge = [...frozen];
    expect(moveById(edge, 'a', -1)).toBe(edge); // impossible move: same array
    expect(removeById([...frozen], 'b').map((i) => i.id)).toEqual(['a', 'c']);
    expect(insertAfter([...frozen], 'a', { id: 'x' }).map((i) => i.id)).toEqual(['a', 'x', 'b', 'c']);
    expect(insertAfter([...frozen], 'zz', { id: 'x' }).map((i) => i.id)).toEqual(['a', 'b', 'c', 'x']);
  });

  it('parses partial dates: empty, incomplete and valid', () => {
    expect(parsePartialDate('', '')).toBeUndefined();
    expect(parsePartialDate('', '3')).toBeNull(); // month without year
    expect(parsePartialDate('20', '')).toBeNull();
    expect(parsePartialDate('1899', '')).toBeNull();
    expect(parsePartialDate('2101', '')).toBeNull();
    expect(parsePartialDate('2024', '')).toEqual({ year: 2024 });
    expect(parsePartialDate('2024', '3')).toEqual({ year: 2024, month: 3 });
  });
});

describe('issue index', () => {
  const doc = createResume({ title: 'Test', now: new Date('2026-01-01T00:00:00Z') });

  it('indexes checks by field and attaches "no contact" to the email field', () => {
    const tracker = createIssueTracker();
    const first = tracker(doc);
    expect(first.index.get('basics.fullName')?.[0]?.code).toBe('name-required');
    expect(first.index.get('basics.email')?.[0]?.code).toBe('no-contact');
    expect(displayKey({ severity: 'warning', code: 'no-contact', message: '', path: ['basics'] })).toBe('basics.email');
  });

  it('returns the same result object while the issues are unchanged', () => {
    const tracker = createIssueTracker();
    const a = tracker(doc);
    const b = tracker({ ...doc, title: 'Renamed' });
    expect(b).toBe(a);
    const c = tracker({ ...doc, basics: { ...doc.basics, fullName: 'Asha Rao' } });
    expect(c).not.toBe(a);
    expect(c.index.has('basics.fullName')).toBe(false);
    expect(indexIssues(c.issues).size).toBe(c.index.size);
  });

  it('describes where an issue is', () => {
    const exp = doc.sections.find((s) => s.kind === 'experience');
    expect(exp).toBeDefined();
    expect(describeLocation(doc, ['basics', 'email'])).toBe('Personal details');
    expect(describeLocation(doc, ['sections', exp!.id, 'title'])).toBe('Work Experience');
    expect(describeLocation(doc, ['sections', 'missing'])).toBe('Resume');
  });

  it('factory documents used by the editor are valid', () => {
    expect(ResumeDocumentSchema.safeParse(doc).success).toBe(true);
  });
});
