/**
 * Content quality checks (RESUME_DATA_MODEL.md §4). Unlike the storage schema, these describe
 * problems the user should fix. Severity:
 *   error   — the exported document would be broken/misleading; blocks export
 *   warning — quality issue; never blocks
 * Messages never include the user's text.
 */
import type { Bullet, DateRange, PartialDate, ResumeDocument, Section } from './types.ts';

export type CheckSeverity = 'error' | 'warning';
export type CheckIssue = {
  severity: CheckSeverity;
  code: string;
  message: string;
  /** Path into the document, e.g. ['basics','email'] or ['sections', sectionId, 'items', itemId]. */
  path: string[];
};

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/** True for absolute http(s) and mailto URLs. Renderers only emit links for which this is true. */
export function isSafeHref(href: string): boolean {
  try {
    return SAFE_PROTOCOLS.has(new URL(href).protocol);
  } catch {
    return false;
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9+()\-.\s]{6,25}$/;
/** Guidance accepts either contact method, even if the other still needs correction. */
export function hasContactMethod({ email, phone }: ResumeDocument['basics']): boolean {
  return Boolean((email && EMAIL.test(email)) || (phone && PHONE.test(phone) && phone.replace(/\D/g, '').length >= 6));
}
const LONG_BULLET = 250;

const dateValue = (d: PartialDate) => d.year * 12 + (d.month ?? 1);

function checkRange(r: DateRange | undefined, path: string[], out: CheckIssue[]) {
  if (!r?.start || !r.end || r.end === 'present') return;
  if (dateValue(r.end) < dateValue(r.start)) {
    out.push({ severity: 'warning', code: 'date-order', message: 'End date is before the start date.', path });
  }
}

function checkUrl(url: string | undefined, path: string[], out: CheckIssue[]) {
  if (url && !isSafeHref(url)) {
    out.push({
      severity: 'error',
      code: 'unsafe-url',
      message: 'Links must start with https://, http:// or mailto:.',
      path,
    });
  }
}

function checkSection(s: Section, out: CheckIssue[]) {
  const p = ['sections', s.id];
  const bulletsOf = (bullets: Bullet[], itemPath: string[]) => {
    for (const b of bullets) {
      const len = b.content.reduce((n, i) => n + i.text.length, 0);
      if (len > LONG_BULLET) {
        out.push({
          severity: 'warning',
          code: 'long-bullet',
          message: `Bullet is longer than ${LONG_BULLET} characters; consider shortening for readability.`,
          path: [...itemPath, 'bullets', b.id],
        });
      }
      for (const inline of b.content) {
        if (inline.type === 'link') checkUrl(inline.href, [...itemPath, 'bullets', b.id], out);
      }
    }
  };
  switch (s.kind) {
    case 'experience':
      for (const it of s.items) {
        checkRange(it.dates, [...p, 'items', it.id, 'dates'], out);
        bulletsOf(it.bullets, [...p, 'items', it.id]);
      }
      break;
    case 'education':
      for (const it of s.items) {
        checkRange(it.dates, [...p, 'items', it.id, 'dates'], out);
        bulletsOf(it.bullets, [...p, 'items', it.id]);
      }
      break;
    case 'projects':
      for (const it of s.items) {
        checkRange(it.dates, [...p, 'items', it.id, 'dates'], out);
        checkUrl(it.url, [...p, 'items', it.id, 'url'], out);
        bulletsOf(it.bullets, [...p, 'items', it.id]);
      }
      break;
    case 'volunteer':
    case 'custom':
      for (const it of s.items) {
        checkRange(it.dates, [...p, 'items', it.id, 'dates'], out);
        bulletsOf(it.bullets, [...p, 'items', it.id]);
      }
      break;
    case 'certifications':
      for (const it of s.items) checkUrl(it.url, [...p, 'items', it.id, 'url'], out);
      break;
    case 'publications':
      for (const it of s.items) checkUrl(it.url, [...p, 'items', it.id, 'url'], out);
      break;
    default:
      break;
  }
  if (s.kind === 'custom' && s.title.trim() === '') {
    out.push({
      severity: 'error',
      code: 'custom-title',
      message: 'Custom sections need a heading.',
      path: [...p, 'title'],
    });
  }
}

export function checkResume(doc: ResumeDocument): CheckIssue[] {
  const out: CheckIssue[] = [];
  const b = doc.basics;
  if (b.fullName.trim() === '') {
    out.push({
      severity: 'error',
      code: 'name-required',
      message: 'Enter your full name.',
      path: ['basics', 'fullName'],
    });
  }
  if (!b.email && !b.phone) {
    out.push({
      severity: 'warning',
      code: 'no-contact',
      message: 'Add an email address or phone number so employers can contact you.',
      path: ['basics'],
    });
  }
  if (b.email && !EMAIL.test(b.email)) {
    out.push({
      severity: 'error',
      code: 'email-format',
      message: 'Enter an email like name@example.com.',
      path: ['basics', 'email'],
    });
  }
  if (b.phone && !PHONE.test(b.phone)) {
    out.push({
      severity: 'error',
      code: 'phone-format',
      message: 'Use digits, spaces and + ( ) - . only (6–25 characters).',
      path: ['basics', 'phone'],
    });
  }
  for (const l of b.links) checkUrl(l.url, ['basics', 'links', l.id], out);
  for (const s of doc.sections) if (s.visible) checkSection(s, out);
  return out;
}

export const hasBlockingIssues = (issues: CheckIssue[]) => issues.some((i) => i.severity === 'error');
