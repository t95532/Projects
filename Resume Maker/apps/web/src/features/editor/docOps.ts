/**
 * Pure, immutable helpers used by the editor. Every value the editor writes passes through these, so
 * the document always satisfies the storage schema (length limits, no control characters) and autosave
 * never fails validation because of user input.
 */
import {
  DEFAULT_SECTION_TITLES,
  type PartialDate,
  type RichText,
  type Section,
  type SectionKind,
  type SectionOf,
} from '@applymate/resume-schema';

// ── Text ────────────────────────────────────────────────────────────
// oxlint-disable-next-line eslint/no-control-regex -- intentional: strips characters the schema rejects
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Removes characters the schema rejects and enforces the length limit. Single-line values also turn
 * line breaks and tabs into spaces (they can arrive by paste).
 */
export function cleanText(value: string, max: number, multiline = false): string {
  let v = value.replace(CONTROL_CHARS, '');
  v = multiline ? v.replace(/\r\n?/g, '\n') : v.replace(/[\r\n\t]+/g, ' ');
  return v.slice(0, max);
}

/** Optional fields are removed (undefined) rather than stored as blank strings. */
export const optional = (v: string): string | undefined => (v.trim() === '' ? undefined : v);

// ── Rich text (the editor edits plain text; formatting is preserved until the text is changed) ──
export const richToPlain = (content: RichText | undefined): string => (content ?? []).map((i) => i.text).join('');
export const plainToRich = (text: string): RichText => (text === '' ? [] : [{ type: 'text', text }]);
export const hasFormatting = (content: RichText | undefined): boolean =>
  (content ?? []).some((i) => i.type === 'link' || i.bold === true || i.italic === true);

// ── Lists (skills, technologies) ────────────────────────────────────
export const LIST_ITEM_MAX = 80;
export const parseList = (text: string): string[] =>
  text
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter((s) => s !== '');
export const formatList = (items: readonly string[]): string => items.join(', ');

// ── Arrays of records with ids ──────────────────────────────────────
type WithId = { id: string };

export function replaceById<T extends WithId>(items: T[], id: string, fn: (item: T) => T): T[] {
  return items.map((i) => (i.id === id ? fn(i) : i));
}

export const removeById = <T extends WithId>(items: T[], id: string): T[] => items.filter((i) => i.id !== id);

/** Moves the item by `delta` positions. Returns the same array when the move is not possible. */
export function moveById<T extends WithId>(items: T[], id: string, delta: number): T[] {
  const from = items.findIndex((i) => i.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return items;
  copy.splice(to, 0, moved);
  return copy;
}

/** Inserts `item` after the item with `afterId` (or at the end if not found). */
export function insertAfter<T extends WithId>(items: T[], afterId: string, item: T): T[] {
  const i = items.findIndex((x) => x.id === afterId);
  if (i < 0) return [...items, item];
  return [...items.slice(0, i + 1), item, ...items.slice(i + 1)];
}

// ── Sections ────────────────────────────────────────────────────────
export const isKind = <K extends SectionKind>(s: Section, kind: K): s is SectionOf<K> => s.kind === kind;

/** Lifts an edit of one section kind into an edit of any section (other kinds are returned unchanged). */
export const forKind =
  <K extends SectionKind>(kind: K, fn: (s: SectionOf<K>) => SectionOf<K>) =>
  (s: Section): Section =>
    isKind(s, kind) ? fn(s) : s;

export const sectionTitle = (s: Section): string => s.title?.trim() || DEFAULT_SECTION_TITLES[s.kind];

// ── Dates ───────────────────────────────────────────────────────────
export const YEAR_MIN = 1900;
export const YEAR_MAX = 2100;

/** Parses the year/month inputs. `undefined` = empty; `null` = incomplete or invalid (not committed). */
export function parsePartialDate(yearText: string, monthText: string): PartialDate | undefined | null {
  const y = yearText.trim();
  if (y === '') return monthText === '' ? undefined : null;
  if (!/^\d{4}$/.test(y)) return null;
  const year = Number(y);
  if (year < YEAR_MIN || year > YEAR_MAX) return null;
  const month = monthText === '' ? undefined : Number(monthText);
  return month === undefined ? { year } : { year, month };
}
