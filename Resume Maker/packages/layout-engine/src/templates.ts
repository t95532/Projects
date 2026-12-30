/**
 * Templates (Phase 4). Every template is a THEME for one of two builders:
 *  - singleColumn: one flow, no tables (all ATS-safe templates use this builder);
 *  - twoColumn: main flow plus a sidebar (designed templates only).
 * Both builders only emit Layout IR features that BOTH renderers implement (ir.ts), and every template is
 * exercised by the document matrix (tests/documents): every fixture, real PDF and DOCX files.
 *
 * Readability rules for themes: body text is near-black; default accents are dark enough for headings
 * on white (≥ 4.5:1); sidebar backgrounds are light tints.
 *
 * Fonts: body text always uses Carlito/Calibri. Caladea (serif) lacks some characters users need — notably
 * the rupee sign ₹ — and pdfmake has no per-character fallback, so Caladea is used for names and headings only.
 */
import type { ResumeDocument, Section, SectionKind } from '@applymate/resume-schema';
import { sectionTitle, serifLacks } from '@applymate/resume-schema';
import type { Block, Color, FontPair, HeadingRule, LayoutDocument, PageSpec, TextStyle } from './ir.ts';
import { isColor, MARGIN_PRESETS_PT, PAGE_SIZES_PT } from './ir.ts';
import type { PartialContext } from './partials.ts';
import { contactItems, joinInline, sectionBody } from './partials.ts';

export type TemplateCategory = 'ats' | 'professional';

export type TemplateDefinition = {
  id: string;
  name: string;
  category: TemplateCategory;
  columns: 1 | 2;
  /** One sentence for the template picker. */
  description: string;
  build(resume: ResumeDocument): LayoutDocument;
};

const CARLITO_CALIBRI: FontPair = { pdf: 'Carlito', docx: 'Calibri' };
const CALADEA_CAMBRIA: FontPair = { pdf: 'Caladea', docx: 'Cambria' };

const INK: Color = '#111827';
const MUTED: Color = '#374151';

/**
 * The template's fonts, with names and headings in the main font when the serif font cannot draw one of their
 * characters (₹, Greek, Cyrillic): it would be printed as a box. All headings change together, so they still match.
 */
function fontsFor(fonts: BaseTheme['fonts'], blocks: Block[]): BaseTheme['fonts'] {
  const headingText = (block: Block): string =>
    block.type === 'group'
      ? block.blocks.map(headingText).join('')
      : block.type === 'heading'
        ? block.runs.map((run) => run.text).join('')
        : '';
  return fonts.heading.pdf === 'Caladea' && serifLacks(blocks.map(headingText).join(''))
    ? { ...fonts, heading: fonts.body }
    : fonts;
}

// ── Shared helpers ──────────────────────────────────────────────────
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

/** A light tint of a colour (mixed with white), for sidebar backgrounds behind dark text. */
export function tint(color: Color, whiteShare: number): Color {
  const mix = (i: number) => {
    const v = Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - whiteShare) + 255 * whiteShare);
    return v.toString(16).padStart(2, '0').toUpperCase();
  };
  const out = `#${mix(1)}${mix(3)}${mix(5)}`;
  return isColor(out) ? out : '#F3F4F6';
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
  opts: { uppercase: boolean; rule?: HeadingRule | undefined },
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

type Tone = 'accent' | Color;
const resolve = (tone: Tone, accent: Color): Color => (tone === 'accent' ? accent : tone);

type RuleSpec = { thicknessPt: number; color: Tone; gapPt: number };

/** What both builders share. */
type BaseTheme = {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  fonts: { body: FontPair; heading: FontPair };
  defaultAccent: Color;
  nameStyle: { sizePt: number; color: Tone; align?: 'center' };
  headline: { sizePt: number; color: Color; spaceAfterPt: number; align?: 'center' };
  heading: {
    sizePt: number;
    color: Tone;
    uppercase: boolean;
    spaceBeforePt: number;
    spaceAfterPt: number;
    rule?: RuleSpec;
  };
  text: { sizePt: number; metaSizePt: number; lineHeight: number; metaColor: Color; entrySpaceBeforePt: number };
  bulletColor: Tone;
};

function baseStyles(t: BaseTheme, accent: Color): Record<string, TextStyle> {
  const lh = t.text.lineHeight;
  return {
    name: {
      font: 'heading',
      sizePt: t.nameStyle.sizePt,
      bold: true,
      color: resolve(t.nameStyle.color, accent),
      lineHeight: 1.0,
      spaceBeforePt: 0,
      spaceAfterPt: 2,
      ...(t.nameStyle.align ? { align: t.nameStyle.align } : {}),
    },
    headline: {
      font: 'body',
      sizePt: t.headline.sizePt,
      color: t.headline.color,
      lineHeight: 1.1,
      spaceBeforePt: 0,
      spaceAfterPt: t.headline.spaceAfterPt,
      ...(t.headline.align ? { align: t.headline.align } : {}),
    },
    sectionHeading: {
      font: 'heading',
      sizePt: t.heading.sizePt,
      bold: true,
      color: resolve(t.heading.color, accent),
      lineHeight: 1.1,
      spaceBeforePt: t.heading.spaceBeforePt,
      spaceAfterPt: t.heading.spaceAfterPt,
    },
    entryTitle: {
      font: 'body',
      sizePt: t.text.sizePt,
      color: INK,
      lineHeight: lh,
      spaceBeforePt: t.text.entrySpaceBeforePt,
      spaceAfterPt: 0,
    },
    entryMeta: {
      font: 'body',
      sizePt: t.text.metaSizePt,
      color: t.text.metaColor,
      lineHeight: lh,
      spaceBeforePt: 0,
      spaceAfterPt: 2,
    },
    body: { font: 'body', sizePt: t.text.sizePt, color: INK, lineHeight: lh, spaceBeforePt: 0, spaceAfterPt: 2 },
    bullet: { font: 'body', sizePt: t.text.sizePt, color: INK, lineHeight: lh, spaceBeforePt: 0, spaceAfterPt: 1.5 },
  };
}

const mainContext = (resume: ResumeDocument): PartialContext => ({
  dateFormat: resume.settings.dateFormat,
  styles: { entryTitle: 'entryTitle', entryMeta: 'entryMeta', body: 'body', bullet: 'bullet' },
});

function ruleOf(spec: RuleSpec | undefined, accent: Color): HeadingRule | undefined {
  return spec ? { thicknessPt: spec.thicknessPt, color: resolve(spec.color, accent), gapPt: spec.gapPt } : undefined;
}

// ── Single column (ATS-safe and designed) ───────────────────────────
type SingleColumnTheme = BaseTheme & {
  contact: { sizePt: number; color: Color; separator: string; align?: 'center' };
};

function singleColumn(t: SingleColumnTheme): TemplateDefinition {
  return {
    id: t.id,
    name: t.name,
    category: t.category,
    columns: 1,
    description: t.description,
    build(resume) {
      const accent = accentOr(resume, t.defaultAccent);
      const styles = scaleStyles(
        {
          ...baseStyles(t, accent),
          contact: {
            font: 'body',
            sizePt: t.contact.sizePt,
            color: t.contact.color,
            lineHeight: 1.15,
            spaceBeforePt: 0,
            spaceAfterPt: 4,
            ...(t.contact.align ? { align: t.contact.align } : {}),
          },
        },
        resume.settings.fontScale,
      );
      const ctx = mainContext(resume);
      const b = resume.basics;
      const body: Block[] = [{ type: 'heading', level: 1, style: 'name', runs: [{ text: b.fullName }] }];
      if (b.headline) body.push({ type: 'paragraph', style: 'headline', runs: [{ text: b.headline }] });
      const contact = contactItems(b);
      if (contact.length)
        body.push({ type: 'paragraph', style: 'contact', runs: joinInline(contact, t.contact.separator) });
      const rule = ruleOf(t.heading.rule, accent);
      for (const s of resume.sections) {
        body.push(...section(s, ctx, 'sectionHeading', { uppercase: t.heading.uppercase, rule }));
      }
      return {
        page: pageSpec(resume),
        fonts: fontsFor(t.fonts, body),
        styles,
        bulletColor: resolve(t.bulletColor, accent),
        body,
        meta: meta(resume),
      };
    },
  };
}

// ── Two columns (designed templates only) ───────────────────────────
type TwoColumnTheme = BaseTheme & {
  sidebar: {
    side: 'left' | 'right';
    widthPt: number;
    gapPt: number;
    /** A fixed light colour, or a light tint of the accent. */
    background: Color | { accentTint: number };
    paddingPt: number;
    headingSizePt: number;
    bodySizePt: number;
    bodyColor: Color;
    kinds: readonly SectionKind[];
  };
};

function twoColumn(t: TwoColumnTheme): TemplateDefinition {
  const sidebarKinds = new Set<SectionKind>(t.sidebar.kinds);
  return {
    id: t.id,
    name: t.name,
    category: t.category,
    columns: 2,
    description: t.description,
    build(resume) {
      const accent = accentOr(resume, t.defaultAccent);
      const styles = scaleStyles(
        {
          ...baseStyles(t, accent),
          sidebarHeading: {
            font: 'heading',
            sizePt: t.sidebar.headingSizePt,
            bold: true,
            color: accent,
            lineHeight: 1.1,
            spaceBeforePt: 10,
            spaceAfterPt: 3,
          },
          sidebarBody: {
            font: 'body',
            sizePt: t.sidebar.bodySizePt,
            color: t.sidebar.bodyColor,
            lineHeight: 1.15,
            spaceBeforePt: 0,
            spaceAfterPt: 3,
          },
        },
        resume.settings.fontScale,
      );
      const mainCtx = mainContext(resume);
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

      const mainRule = ruleOf(t.heading.rule, accent);
      for (const s of resume.sections) {
        if (sidebarKinds.has(s.kind)) {
          sidebarBlocks.push(...section(s, sideCtx, 'sidebarHeading', { uppercase: false }));
        } else {
          body.push(...section(s, mainCtx, 'sectionHeading', { uppercase: t.heading.uppercase, rule: mainRule }));
        }
      }
      const bg = t.sidebar.background;
      return {
        page: pageSpec(resume),
        fonts: fontsFor(t.fonts, [...body, ...sidebarBlocks]),
        styles,
        bulletColor: resolve(t.bulletColor, accent),
        body,
        sidebar: {
          side: t.sidebar.side,
          widthPt: t.sidebar.widthPt,
          gapPt: t.sidebar.gapPt,
          background: typeof bg === 'string' ? bg : tint(accent, bg.accentTint),
          paddingPt: t.sidebar.paddingPt,
          blocks: sidebarBlocks,
        },
        meta: meta(resume),
      };
    },
  };
}

const STANDARD_TEXT = { sizePt: 10.5, metaSizePt: 10, lineHeight: 1.15, metaColor: MUTED, entrySpaceBeforePt: 4 };
const SIDEBAR_SKILLS: readonly SectionKind[] = ['technicalSkills', 'softSkills', 'languages', 'certifications'];

// ── ATS-safe templates: one column, standard headings, no tables ────
export const atsStandard = singleColumn({
  id: 'ats-standard',
  name: 'ATS Standard',
  category: 'ats',
  description: 'Clean single column with standard headings. The safest choice for online application systems.',
  fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
  defaultAccent: '#1F3A5F',
  nameStyle: { sizePt: 20, color: INK },
  headline: { sizePt: 11.5, color: MUTED, spaceAfterPt: 2 },
  contact: { sizePt: 9.5, color: MUTED, separator: '  |  ' },
  heading: {
    sizePt: 11.5,
    color: 'accent',
    uppercase: true,
    spaceBeforePt: 10,
    spaceAfterPt: 4,
    rule: { thicknessPt: 0.75, color: '#9CA3AF', gapPt: 2 },
  },
  text: STANDARD_TEXT,
  bulletColor: MUTED,
});

export const atsClassic = singleColumn({
  id: 'ats-classic',
  name: 'ATS Classic',
  category: 'ats',
  description: 'Traditional single column with a centred serif header. Reads well in every application system.',
  fonts: { body: CARLITO_CALIBRI, heading: CALADEA_CAMBRIA },
  defaultAccent: '#111827',
  nameStyle: { sizePt: 20, color: INK, align: 'center' },
  headline: { sizePt: 11.5, color: MUTED, spaceAfterPt: 2, align: 'center' },
  contact: { sizePt: 9.5, color: MUTED, separator: '  •  ', align: 'center' },
  heading: {
    sizePt: 11.5,
    color: 'accent',
    uppercase: true,
    spaceBeforePt: 10,
    spaceAfterPt: 4,
    rule: { thicknessPt: 0.75, color: '#6B7280', gapPt: 2 },
  },
  text: STANDARD_TEXT,
  bulletColor: INK,
});

export const atsCompact = singleColumn({
  id: 'ats-compact',
  name: 'ATS Compact',
  category: 'ats',
  description: 'Tighter spacing to fit more on one page, still a plain single column for application systems.',
  fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
  defaultAccent: '#1E3A8A',
  nameStyle: { sizePt: 18, color: INK },
  headline: { sizePt: 10.5, color: MUTED, spaceAfterPt: 1 },
  contact: { sizePt: 9, color: MUTED, separator: ' · ' },
  heading: { sizePt: 10.5, color: 'accent', uppercase: true, spaceBeforePt: 7, spaceAfterPt: 2.5 },
  text: { sizePt: 10, metaSizePt: 9.5, lineHeight: 1.1, metaColor: MUTED, entrySpaceBeforePt: 3 },
  bulletColor: MUTED,
});

// ── Designed templates ──────────────────────────────────────────────
export const professionalTwoColumn = twoColumn({
  id: 'professional-two-column',
  name: 'Professional Two-Column',
  category: 'professional',
  description: 'Shaded left column for contact details and skills, experience on the right.',
  fonts: { body: CARLITO_CALIBRI, heading: CALADEA_CAMBRIA },
  defaultAccent: '#1D4E5F',
  nameStyle: { sizePt: 22, color: 'accent' },
  headline: { sizePt: 12, color: MUTED, spaceAfterPt: 6 },
  heading: {
    sizePt: 12.5,
    color: 'accent',
    uppercase: false,
    spaceBeforePt: 10,
    spaceAfterPt: 4,
    rule: { thicknessPt: 0.75, color: '#CBD5E1', gapPt: 2 },
  },
  text: { ...STANDARD_TEXT, metaColor: '#4B5563' },
  bulletColor: 'accent',
  sidebar: {
    side: 'left',
    widthPt: 160,
    gapPt: 22,
    background: '#EEF2F7',
    paddingPt: 10,
    headingSizePt: 11,
    bodySizePt: 9.5,
    bodyColor: '#1F2937',
    kinds: SIDEBAR_SKILLS,
  },
});

export const modern = singleColumn({
  id: 'modern',
  name: 'Modern',
  category: 'professional',
  description: 'Large name and bold coloured section rules for a confident, contemporary look.',
  fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
  defaultAccent: '#0F5257',
  nameStyle: { sizePt: 24, color: 'accent' },
  headline: { sizePt: 12, color: MUTED, spaceAfterPt: 3 },
  contact: { sizePt: 9.5, color: MUTED, separator: '   ' },
  heading: {
    sizePt: 12,
    color: 'accent',
    uppercase: false,
    spaceBeforePt: 11,
    spaceAfterPt: 4,
    rule: { thicknessPt: 1.5, color: 'accent', gapPt: 2 },
  },
  text: STANDARD_TEXT,
  bulletColor: 'accent',
});

export const executive = singleColumn({
  id: 'executive',
  name: 'Executive',
  category: 'professional',
  description: 'Centred serif header and understated headings for senior and leadership roles.',
  fonts: { body: CARLITO_CALIBRI, heading: CALADEA_CAMBRIA },
  defaultAccent: '#1F2937',
  nameStyle: { sizePt: 24, color: INK, align: 'center' },
  headline: { sizePt: 12, color: MUTED, spaceAfterPt: 3, align: 'center' },
  contact: { sizePt: 9.5, color: MUTED, separator: '  |  ', align: 'center' },
  heading: {
    sizePt: 12,
    color: 'accent',
    uppercase: true,
    spaceBeforePt: 12,
    spaceAfterPt: 4,
    rule: { thicknessPt: 0.5, color: '#9CA3AF', gapPt: 3 },
  },
  text: { ...STANDARD_TEXT, entrySpaceBeforePt: 5 },
  bulletColor: MUTED,
});

export const minimal = singleColumn({
  id: 'minimal',
  name: 'Minimal',
  category: 'professional',
  description: 'No lines or colour blocks: generous spacing and simple bold headings.',
  fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
  defaultAccent: '#111827',
  nameStyle: { sizePt: 22, color: INK },
  headline: { sizePt: 11.5, color: MUTED, spaceAfterPt: 3 },
  contact: { sizePt: 9.5, color: MUTED, separator: '    ' },
  heading: { sizePt: 11.5, color: 'accent', uppercase: false, spaceBeforePt: 14, spaceAfterPt: 4 },
  text: { ...STANDARD_TEXT, lineHeight: 1.2, entrySpaceBeforePt: 5 },
  bulletColor: MUTED,
});

export const elegant = singleColumn({
  id: 'elegant',
  name: 'Elegant',
  category: 'professional',
  description: 'Serif name and headings with fine coloured rules; refined and easy to read.',
  fonts: { body: CARLITO_CALIBRI, heading: CALADEA_CAMBRIA },
  defaultAccent: '#6B2A4A',
  nameStyle: { sizePt: 24, color: 'accent', align: 'center' },
  headline: { sizePt: 12, color: MUTED, spaceAfterPt: 3, align: 'center' },
  contact: { sizePt: 9.5, color: MUTED, separator: '  ·  ', align: 'center' },
  heading: {
    sizePt: 11.5,
    color: 'accent',
    uppercase: true,
    spaceBeforePt: 11,
    spaceAfterPt: 4,
    rule: { thicknessPt: 0.5, color: 'accent', gapPt: 2 },
  },
  text: STANDARD_TEXT,
  bulletColor: 'accent',
});

export const corporate = singleColumn({
  id: 'corporate',
  name: 'Corporate',
  category: 'professional',
  description: 'Strong uppercase headings with heavy rules; structured and businesslike.',
  fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
  defaultAccent: '#1E3A5F',
  nameStyle: { sizePt: 22, color: 'accent' },
  headline: { sizePt: 11.5, color: MUTED, spaceAfterPt: 2 },
  contact: { sizePt: 9.5, color: MUTED, separator: '  |  ' },
  heading: {
    sizePt: 11.5,
    color: 'accent',
    uppercase: true,
    spaceBeforePt: 11,
    spaceAfterPt: 4,
    rule: { thicknessPt: 2, color: 'accent', gapPt: 2 },
  },
  text: STANDARD_TEXT,
  bulletColor: 'accent',
});

export const academic = singleColumn({
  id: 'academic',
  name: 'Academic',
  category: 'professional',
  description: 'Serif headings in black and white, suited to research, teaching and publication-heavy CVs.',
  fonts: { body: CARLITO_CALIBRI, heading: CALADEA_CAMBRIA },
  defaultAccent: '#111827',
  nameStyle: { sizePt: 20, color: INK },
  headline: { sizePt: 11.5, color: MUTED, spaceAfterPt: 2 },
  contact: { sizePt: 9.5, color: MUTED, separator: '; ' },
  heading: {
    sizePt: 12,
    color: 'accent',
    uppercase: false,
    spaceBeforePt: 12,
    spaceAfterPt: 4,
    rule: { thicknessPt: 0.5, color: '#111827', gapPt: 2 },
  },
  text: { ...STANDARD_TEXT, lineHeight: 1.2 },
  bulletColor: INK,
});

export const sidebarRight = twoColumn({
  id: 'sidebar-right',
  name: 'Right Sidebar',
  category: 'professional',
  description: 'Experience first on the left; contact details and skills in a light column on the right.',
  fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
  defaultAccent: '#24415E',
  nameStyle: { sizePt: 22, color: 'accent' },
  headline: { sizePt: 12, color: MUTED, spaceAfterPt: 6 },
  heading: {
    sizePt: 12,
    color: 'accent',
    uppercase: true,
    spaceBeforePt: 10,
    spaceAfterPt: 4,
    rule: { thicknessPt: 0.75, color: '#D1D5DB', gapPt: 2 },
  },
  text: STANDARD_TEXT,
  bulletColor: 'accent',
  sidebar: {
    side: 'right',
    widthPt: 155,
    gapPt: 20,
    background: '#F3F4F6',
    paddingPt: 10,
    headingSizePt: 10.5,
    bodySizePt: 9.5,
    bodyColor: '#1F2937',
    kinds: SIDEBAR_SKILLS,
  },
});

export const creative = twoColumn({
  id: 'creative',
  name: 'Creative',
  category: 'professional',
  description: 'A colour-tinted side column and a bold coloured name for design-minded roles.',
  fonts: { body: CARLITO_CALIBRI, heading: CALADEA_CAMBRIA },
  defaultAccent: '#7A2E10',
  nameStyle: { sizePt: 26, color: 'accent' },
  headline: { sizePt: 12.5, color: MUTED, spaceAfterPt: 6 },
  heading: { sizePt: 13, color: 'accent', uppercase: false, spaceBeforePt: 11, spaceAfterPt: 4 },
  text: STANDARD_TEXT,
  bulletColor: 'accent',
  sidebar: {
    side: 'left',
    widthPt: 165,
    gapPt: 22,
    background: { accentTint: 0.9 },
    paddingPt: 12,
    headingSizePt: 11.5,
    bodySizePt: 9.5,
    bodyColor: '#111827',
    kinds: SIDEBAR_SKILLS,
  },
});

export const technical = twoColumn({
  id: 'technical',
  name: 'Technical',
  category: 'professional',
  description: 'Narrow side column for skills, languages, certificates and achievements; room for projects.',
  fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
  defaultAccent: '#14532D',
  nameStyle: { sizePt: 22, color: INK },
  headline: { sizePt: 11.5, color: MUTED, spaceAfterPt: 6 },
  heading: {
    sizePt: 11.5,
    color: 'accent',
    uppercase: true,
    spaceBeforePt: 10,
    spaceAfterPt: 3,
    rule: { thicknessPt: 1, color: 'accent', gapPt: 2 },
  },
  text: { ...STANDARD_TEXT, sizePt: 10, metaSizePt: 9.5 },
  bulletColor: 'accent',
  sidebar: {
    side: 'left',
    widthPt: 150,
    gapPt: 18,
    background: '#F1F5F4',
    paddingPt: 9,
    headingSizePt: 10.5,
    bodySizePt: 9,
    bodyColor: '#1F2937',
    kinds: [...SIDEBAR_SKILLS, 'achievements'],
  },
});

export const compactTwoColumn = twoColumn({
  id: 'compact-two-column',
  name: 'Compact Two-Column',
  category: 'professional',
  description: 'Dense two-column layout that keeps long experience on fewer pages.',
  fonts: { body: CARLITO_CALIBRI, heading: CARLITO_CALIBRI },
  defaultAccent: '#3730A3',
  nameStyle: { sizePt: 20, color: 'accent' },
  headline: { sizePt: 11, color: MUTED, spaceAfterPt: 4 },
  heading: { sizePt: 11, color: 'accent', uppercase: true, spaceBeforePt: 8, spaceAfterPt: 3 },
  text: { sizePt: 10, metaSizePt: 9.5, lineHeight: 1.1, metaColor: MUTED, entrySpaceBeforePt: 3 },
  bulletColor: 'accent',
  sidebar: {
    side: 'left',
    widthPt: 150,
    gapPt: 16,
    background: { accentTint: 0.93 },
    paddingPt: 8,
    headingSizePt: 10.5,
    bodySizePt: 9,
    bodyColor: '#111827',
    kinds: [...SIDEBAR_SKILLS, 'achievements', 'volunteer'],
  },
});

/** All templates, ATS-safe first. */
export const TEMPLATES: Record<string, TemplateDefinition> = Object.fromEntries(
  [
    atsStandard,
    atsClassic,
    atsCompact,
    professionalTwoColumn,
    modern,
    executive,
    minimal,
    elegant,
    corporate,
    academic,
    sidebarRight,
    creative,
    technical,
    compactTwoColumn,
  ].map((t) => [t.id, t]),
);

export function buildLayout(resume: ResumeDocument, templateId = resume.templateId): LayoutDocument {
  const t = TEMPLATES[templateId];
  if (!t) throw new Error(`Unknown template "${templateId}"`);
  return t.build(resume);
}
