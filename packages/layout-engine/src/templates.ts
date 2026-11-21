import type { ResumeDocument, Section } from '@applymate/resume-schema';
import { sectionTitle } from '@applymate/resume-schema';
import type { Block, Color, FontPair, HeadingRule, LayoutDocument, PageSpec, TextStyle } from './ir.ts';
import { isColor, MARGIN_PRESETS_PT, PAGE_SIZES_PT } from './ir.ts';
import type { PartialContext } from './partials.ts';
import { contactItems, joinInline, sectionBody } from './partials.ts';

export type TemplateDefinition = {
  id: string;
  name: string;
  category: 'ats' | 'professional';
  columns: 1 | 2;
  build(resume: ResumeDocument): LayoutDocument;
};

const CARLITO_CALIBRI: FontPair = { pdf: 'Carlito', docx: 'Calibri' };
const CALADEA_CAMBRIA: FontPair = { pdf: 'Caladea', docx: 'Cambria' };

function pageSpec(resume: ResumeDocument): PageSpec {
  const size = resume.settings.pageSize;
  const m = MARGIN_PRESETS_PT[resume.settings.margins];
  return { size, ...PAGE_SIZES_PT[size], margins: { top: m, right: m, bottom: m, left: m } };
}

/** Scales font sizes and spacing by the user's font scale (clamped to the supported range). */
function scaleStyles(styles: Record<string, TextStyle>, scale: number): Record<string, TextStyle> {
  const k = Math.min(1.1, Math.max(0.9, scale));
  const r = (n: number) => Math.round(n * k * 10) / 10;
  return Object.fromEntries(
    Object.entries(styles).map(([id, s]) => [
      id,
      { ...s, sizePt: r(s.sizePt), spaceBeforePt: r(s.spaceBeforePt), spaceAfterPt: r(s.spaceAfterPt) },
    ]),
  );
}

/** User accent colour if it is a valid #RRGGBB value, otherwise the template default. */
function accentOr(resume: ResumeDocument, fallback: Color): Color {
  const c = resume.settings.accentColor;
  return c !== undefined && isColor(c) ? c : fallback;
}

function meta(resume: ResumeDocument): LayoutDocument['meta'] {
  return {
    title: `${resume.basics.fullName} – Resume`,
    author: resume.basics.fullName,
    subject: resume.basics.headline ?? resume.title,
    language: 'en',
  };
}

/** Heading + section body; heading is kept with the first block so it never ends a page alone. */
function section(
  s: Section,
  ctx: PartialContext,
  headingStyle: string,
  opts: { uppercase: boolean; rule?: HeadingRule },
): Block[] {
  const body = sectionBody(s, ctx);
  if (body.length === 0) return [];
  const title = sectionTitle(s);
  const heading: Block = {
    type: 'heading',
    level: 2,
    style: headingStyle,
    runs: [{ text: opts.uppercase ? title.toUpperCase() : title }],
    ...(opts.rule ? { rule: opts.rule } : {}),
  };
  const [first, ...rest] = body;
  return [{ type: 'group', keepTogether: true, blocks: [heading, first!] }, ...rest];
}

// ─────────────────────────────────────────────────────────────────────────────
// ATS Standard — single column, no tables, standard headings, Calibri/Carlito.
// ─────────────────────────────────────────────────────────────────────────────
export const atsStandard: TemplateDefinition = {
  id: 'ats-standard',
  name: 'ATS Standard',
  category: 'ats',
  columns: 1,
  build(resume) {
    const accent = accentOr(resume, '#1F3A5F');
    const styles = scaleStyles(
      {
        name: {
          font: 'heading',
          sizePt: 20,
          bold: true,
          color: '#111827',
          lineHeight: 1.0,
          spaceBeforePt: 0,
          spaceAfterPt: 2,
        },
        headline: { font: 'body', sizePt: 11.5, color: '#374151', lineHeight: 1.1, spaceBeforePt: 0, spaceAfterPt: 2 },
        contact: { font: 'body', sizePt: 9.5, color: '#374151', lineHeight: 1.15, spaceBeforePt: 0, spaceAfterPt: 4 },
        sectionHeading: {
          font: 'heading',
          sizePt: 11.5,
          bold: true,
          color: accent,
          lineHeight: 1.1,
          spaceBeforePt: 10,
          spaceAfterPt: 4,
        },
        entryTitle: {
          font: 'body',
          sizePt: 10.5,
          color: '#111827',
          lineHeight: 1.15,
          spaceBeforePt: 4,
          spaceAfterPt: 0,
        },
        entryMeta: { font: 'body', sizePt: 10, color: '#374151', lineHeight: 1.15, spaceBeforePt: 0, spaceAfterPt: 2 },
        body: { font: 'body', sizePt: 10.5, color: '#111827', lineHeight: 1.15, spaceBeforePt: 0, spaceAfterPt: 2 },
        bullet: { font: 'body', sizePt: 10.5, color: '#111827', lineHeight: 1.15, spaceBeforePt: 0, spaceAfterPt: 1.5 },
      },
      resume.settings.fontScale,
    );
    const ctx: PartialContext = {
      dateFormat: resume.settings.dateFormat,
      styles: { entryTitle: 'entryTitle', entryMeta: 'entryMeta', body: 'body', bullet: 'bullet' },
    };
    const b = resume.basics;
    const body: Block[] = [{ type: 'heading', level: 1, style: 'name', runs: [{ text: b.fullName }] }];
    if (b.headline) body.push({ type: 'paragraph', style: 'headline', runs: [{ text: b.headline }] });
    const contact = contactItems(b);
    if (contact.length) body.push({ type: 'paragraph', style: 'contact', runs: joinInline(contact, '  |  ') });
    const rule: HeadingRule = { thicknessPt: 0.75, color: '#9CA3AF', gapPt: 2 };
    for (const s of resume.sections) body.push(...section(s, ctx, 'sectionHeading', { uppercase: true, rule }));

    return {
      page: pageSpec(resume),
      fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
      styles,
      bulletColor: '#374151',
      body,
      meta: meta(resume),
    };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Professional Two-Column — shaded left sidebar for contact/skills/languages/certs.
// ─────────────────────────────────────────────────────────────────────────────
const SIDEBAR_KINDS = new Set<Section['kind']>(['technicalSkills', 'softSkills', 'languages', 'certifications']);

export const professionalTwoColumn: TemplateDefinition = {
  id: 'professional-two-column',
  name: 'Professional Two-Column',
  category: 'professional',
  columns: 2,
  build(resume) {
    const accent = accentOr(resume, '#1D4E5F');
    const styles = scaleStyles(
      {
        name: {
          font: 'heading',
          sizePt: 22,
          bold: true,
          color: accent,
          lineHeight: 1.0,
          spaceBeforePt: 0,
          spaceAfterPt: 2,
        },
        headline: { font: 'body', sizePt: 12, color: '#374151', lineHeight: 1.1, spaceBeforePt: 0, spaceAfterPt: 6 },
        sectionHeading: {
          font: 'heading',
          sizePt: 12.5,
          bold: true,
          color: accent,
          lineHeight: 1.1,
          spaceBeforePt: 10,
          spaceAfterPt: 4,
        },
        entryTitle: {
          font: 'body',
          sizePt: 10.5,
          color: '#111827',
          lineHeight: 1.15,
          spaceBeforePt: 4,
          spaceAfterPt: 0,
        },
        entryMeta: { font: 'body', sizePt: 10, color: '#4B5563', lineHeight: 1.15, spaceBeforePt: 0, spaceAfterPt: 2 },
        body: { font: 'body', sizePt: 10.5, color: '#111827', lineHeight: 1.15, spaceBeforePt: 0, spaceAfterPt: 2 },
        bullet: { font: 'body', sizePt: 10.5, color: '#111827', lineHeight: 1.15, spaceBeforePt: 0, spaceAfterPt: 1.5 },
        sidebarHeading: {
          font: 'heading',
          sizePt: 11,
          bold: true,
          color: accent,
          lineHeight: 1.1,
          spaceBeforePt: 10,
          spaceAfterPt: 3,
        },
        sidebarBody: {
          font: 'body',
          sizePt: 9.5,
          color: '#1F2937',
          lineHeight: 1.15,
          spaceBeforePt: 0,
          spaceAfterPt: 3,
        },
      },
      resume.settings.fontScale,
    );
    const mainCtx: PartialContext = {
      dateFormat: resume.settings.dateFormat,
      styles: { entryTitle: 'entryTitle', entryMeta: 'entryMeta', body: 'body', bullet: 'bullet' },
    };
    const sideCtx: PartialContext = {
      dateFormat: resume.settings.dateFormat,
      styles: { entryTitle: 'sidebarBody', entryMeta: 'sidebarBody', body: 'sidebarBody', bullet: 'sidebarBody' },
    };
    const b = resume.basics;

    const sidebarBlocks: Block[] = [];
    const contact = contactItems(b);
    if (contact.length) {
      const [first, ...rest] = contact;
      sidebarBlocks.push({
        type: 'group',
        keepTogether: true,
        blocks: [
          { type: 'heading', level: 2, style: 'sidebarHeading', runs: [{ text: 'Contact' }] },
          { type: 'paragraph', style: 'sidebarBody', runs: first! },
        ],
      });
      for (const c of rest) sidebarBlocks.push({ type: 'paragraph', style: 'sidebarBody', runs: c });
    }
    const body: Block[] = [{ type: 'heading', level: 1, style: 'name', runs: [{ text: b.fullName }] }];
    if (b.headline) body.push({ type: 'paragraph', style: 'headline', runs: [{ text: b.headline }] });

    const mainRule: HeadingRule = { thicknessPt: 0.75, color: '#CBD5E1', gapPt: 2 };
    for (const s of resume.sections) {
      if (SIDEBAR_KINDS.has(s.kind)) sidebarBlocks.push(...section(s, sideCtx, 'sidebarHeading', { uppercase: false }));
      else body.push(...section(s, mainCtx, 'sectionHeading', { uppercase: false, rule: mainRule }));
    }

    return {
      page: pageSpec(resume),
      fonts: { body: CARLITO_CALIBRI, heading: CALADEA_CAMBRIA },
      styles,
      bulletColor: accent,
      body,
      sidebar: { side: 'left', widthPt: 160, gapPt: 22, background: '#EEF2F7', paddingPt: 10, blocks: sidebarBlocks },
      meta: meta(resume),
    };
  },
};

export const TEMPLATES: Record<string, TemplateDefinition> = {
  [atsStandard.id]: atsStandard,
  [professionalTwoColumn.id]: professionalTwoColumn,
};

export function buildLayout(resume: ResumeDocument, templateId = resume.templateId): LayoutDocument {
  const t = TEMPLATES[templateId];
  if (!t) throw new Error(`Unknown template "${templateId}"`);
  return t.build(resume);
}
