/**
 * Section partials shared by all templates. Templates choose style ids and arrangement;
 * the mapping from resume data to blocks lives here exactly once.
 */
import type { Basics, Bullet, DateFormat, DateRange, RichText, Section } from '@applymate/resume-schema';
import {
  formatDateRange,
  formatPartialDate,
  isSafeHref,
  sectionHasContent,
  sectionTitle,
} from '@applymate/resume-schema';
import type { Block, Run } from './ir.ts';

/**
 * Link props only for safe targets (http, https, mailto). Anything else — `javascript:`, relative or
 * malformed URLs — is rendered as plain text, never as a clickable link (SECURITY.md).
 */
const linkTo = (href: string | undefined): Pick<Run, 'link'> => (href && isSafeHref(href) ? { link: href } : {});

export type PartialStyles = {
  entryTitle: string;
  entryMeta: string;
  body: string;
  bullet: string;
};

export type PartialContext = { dateFormat: DateFormat; styles: PartialStyles };

export function richTextToRuns(rt: RichText): Run[] {
  return rt
    .filter((i) => i.text.length > 0)
    .map((i): Run =>
      i.type === 'link'
        ? { text: i.text, ...linkTo(i.href) }
        : { text: i.text, ...(i.bold ? { bold: true } : {}), ...(i.italic ? { italic: true } : {}) },
    );
}

const plain = (text: string, extra: Omit<Run, 'text'> = {}): Run => ({ text, ...extra });

/** "https://www.linkedin.com/in/x" → "linkedin.com/in/x" (readable, still ATS-parseable). */
export function displayUrl(url: string): string {
  return url
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
}

export function locationText(loc: Basics['location']): string {
  if (!loc) return '';
  return [loc.city, loc.region, loc.country].filter(Boolean).join(', ');
}

/** Contact items as individual run groups; templates join them inline or stack them. */
export function contactItems(basics: Basics): Run[][] {
  const items: Run[][] = [];
  if (basics.email) items.push([plain(basics.email, linkTo(`mailto:${basics.email}`))]);
  if (basics.phone) items.push([plain(basics.phone)]);
  const loc = locationText(basics.location);
  if (loc) items.push([plain(loc)]);
  for (const l of basics.links) items.push([plain(displayUrl(l.url), linkTo(l.url))]);
  return items;
}

/** Contact items up to this length are kept on one line in an inline contact row; longer ones may wrap. */
export const KEEP_WHOLE_MAX_CHARS = 40;

/**
 * Joins items into one wrapping line (the single-column contact row). Short items are never broken in the middle
 * ("github.com/aarav-" / "example"); the line breaks at the separators instead. Items too long to fit a line
 * keep normal wrapping so they cannot run off the page.
 */
export function joinInline(groups: Run[][], separator: string): Run[] {
  const out: Run[] = [];
  groups.forEach((g, i) => {
    if (i > 0) out.push(plain(separator));
    const short = g.reduce((n, r) => n + r.text.length, 0) <= KEEP_WHOLE_MAX_CHARS;
    out.push(...(short ? g.map((r) => ({ ...r, noBreak: true })) : g));
  });
  return out;
}

function bulletsToItems(bullets: Bullet[]): Run[][] {
  return bullets.map((b) => richTextToRuns(b.content)).filter((r) => r.length > 0);
}

/**
 * An entry: title line, optional meta line, bullets.
 * Header + first bullet are kept together so a heading never ends a page alone.
 */
function entry(
  ctx: PartialContext,
  titleLeft: Run[],
  titleRight: string,
  metaLeft: string,
  metaRight: string,
  bullets: Run[][],
  extraParagraphs: Run[][] = [],
): Block[] {
  const s = ctx.styles;
  const head: Block[] = [
    { type: 'splitLine', style: s.entryTitle, left: titleLeft, right: titleRight ? [plain(titleRight)] : [] },
  ];
  if (metaLeft || metaRight) {
    head.push({
      type: 'splitLine',
      style: s.entryMeta,
      left: metaLeft ? [plain(metaLeft, { italic: true })] : [],
      right: metaRight ? [plain(metaRight)] : [],
    });
  }
  for (const p of extraParagraphs) head.push({ type: 'paragraph', style: s.body, runs: p });
  const [first, ...rest] = bullets;
  if (first) head.push({ type: 'bulletList', style: s.bullet, items: [first] });
  const blocks: Block[] = [{ type: 'group', keepTogether: true, blocks: head }];
  if (rest.length) blocks.push({ type: 'bulletList', style: s.bullet, items: rest });
  return blocks;
}

const range = (ctx: PartialContext, r: DateRange | undefined) => formatDateRange(r, ctx.dateFormat);

/** Blocks for a section's content (without its heading). Empty for hidden/empty sections. */
export function sectionBody(section: Section, ctx: PartialContext): Block[] {
  if (!section.visible || !sectionHasContent(section)) return [];
  const s = ctx.styles;
  switch (section.kind) {
    case 'summary':
      return [{ type: 'paragraph', style: s.body, runs: richTextToRuns(section.content) }];

    case 'experience':
      return section.items.flatMap((x) =>
        entry(
          ctx,
          [plain(x.role, { bold: true })],
          range(ctx, x.dates),
          x.organization,
          x.location ?? '',
          bulletsToItems(x.bullets),
          x.technologies?.length ? [[plain('Technologies: ', { bold: true }), plain(x.technologies.join(', '))]] : [],
        ),
      );

    case 'education':
      return section.items.flatMap((e) =>
        entry(
          ctx,
          [plain([e.qualification, e.field].filter(Boolean).join(', '), { bold: true })],
          range(ctx, e.dates),
          e.institution,
          [e.location, e.grade].filter(Boolean).join(' · '),
          bulletsToItems(e.bullets),
        ),
      );

    case 'projects':
      return section.items.flatMap((p) => {
        const title: Run[] = [plain(p.name, { bold: true })];
        if (p.url) title.push(plain(' — '), plain(displayUrl(p.url), linkTo(p.url)));
        return entry(
          ctx,
          title,
          range(ctx, p.dates),
          p.role ?? '',
          '',
          bulletsToItems(p.bullets),
          p.technologies?.length ? [[plain('Technologies: ', { bold: true }), plain(p.technologies.join(', '))]] : [],
        );
      });

    case 'volunteer':
      return section.items.flatMap((v) =>
        entry(ctx, [plain(v.role, { bold: true })], range(ctx, v.dates), v.organization, '', bulletsToItems(v.bullets)),
      );

    case 'custom':
      return section.items.flatMap((c) =>
        entry(
          ctx,
          [plain(c.title ?? '', { bold: true })],
          range(ctx, c.dates),
          c.subtitle ?? '',
          '',
          bulletsToItems(c.bullets),
        ),
      );

    case 'technicalSkills':
    case 'softSkills':
      return section.groups
        .filter((g) => g.skills.length > 0)
        .map((g): Block => ({
          type: 'paragraph',
          style: s.body,
          runs: g.name
            ? [plain(`${g.name}: `, { bold: true }), plain(g.skills.join(', '))]
            : [plain(g.skills.join(', '))],
        }));

    case 'certifications':
      return section.items.map((c): Block => {
        const runs: Run[] = [plain(c.name, { bold: true })];
        const tail = [c.issuer, c.date ? formatPartialDate(c.date, ctx.dateFormat) : ''].filter(Boolean).join(', ');
        if (tail) runs.push(plain(` — ${tail}`));
        return { type: 'paragraph', style: s.body, runs };
      });

    case 'achievements':
      return section.items.map((a): Block => {
        const runs: Run[] = [plain(a.title, { bold: true })];
        if (a.date) runs.push(plain(` (${formatPartialDate(a.date, ctx.dateFormat)})`));
        if (a.description?.length) runs.push(plain(': '), ...richTextToRuns(a.description));
        return { type: 'paragraph', style: s.body, runs };
      });

    case 'publications':
      return section.items.map((p): Block => {
        const runs: Run[] = [plain(p.title, { bold: true, ...linkTo(p.url) })];
        const tail = [p.authors, p.publisher, p.date ? formatPartialDate(p.date, ctx.dateFormat) : '']
          .filter(Boolean)
          .join(', ');
        if (tail) runs.push(plain(` — ${tail}`));
        return { type: 'paragraph', style: s.body, runs };
      });

    case 'languages':
      return [
        {
          type: 'paragraph',
          style: s.body,
          runs: [
            plain(
              section.items
                .map((l) => (l.proficiency ? `${l.language} (${capitalize(l.proficiency)})` : l.language))
                .join(', '),
            ),
          ],
        },
      ];
  }
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export { sectionTitle };
