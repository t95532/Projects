/**
 * Layout IR → pdfmake document definition. Pure function: no I/O, no pdfmake import,
 * so it runs identically in Node (tests), Web Workers (app) and anywhere else.
 */
import type { Block, LayoutDocument, Run, TextStyle } from '@applymate/layout-engine';
import { BULLET_INDENT_PT } from '@applymate/layout-engine';
import { APP_NAME } from '@applymate/resume-schema/brand';

// Minimal structural types for the subset of pdfmake we use (pdfmake 0.3 ships no typings).
type PdfInline = {
  text: string;
  bold?: boolean;
  italics?: boolean;
  color?: string;
  link?: string;
  noWrap?: boolean;
  wordBreak?: 'break-all';
};
export type PdfNode = Record<string, unknown>;
export type PdfDocDefinition = Record<string, unknown> & { content: PdfNode[] };

type Ctx = { layout: LayoutDocument; widthPt: number };

function styleOf(layout: LayoutDocument, id: string): TextStyle {
  const s = layout.styles[id];
  if (!s) throw new Error(`Layout style "${id}" is not defined by the template`);
  return s;
}

function textProps(layout: LayoutDocument, s: TextStyle): PdfNode {
  return {
    font: layout.fonts[s.font].pdf,
    fontSize: s.sizePt,
    lineHeight: s.lineHeight,
    ...(s.bold ? { bold: true } : {}),
    ...(s.italic ? { italics: true } : {}),
    ...(s.color ? { color: s.color } : {}),
    ...(s.align ? { alignment: s.align } : {}),
  };
}

/**
 * Tokens without break opportunities (long URLs, IDs, pasted hashes) would overflow the
 * margin: pdfmake only breaks at Unicode line-break opportunities. Such tokens get their own
 * inline with `wordBreak: 'break-all'`, matching Word, which wraps overlong words at the margin.
 * Text content is unchanged (no zero-width characters), so extraction/ATS output is identical.
 */
const LONG_TOKEN = /(\S{31,})/;
const MAX_PIECE = 30;
/** Break opportunities inside long tokens: after URL / e-mail punctuation. */
const SOFT_BREAK_AFTER = /(?<=[/?&=._\-@#:])/;

/**
 * Long tokens are split into separate inlines at URL punctuation (pdfmake may wrap between
 * inlines), so "portfolio.example.com/case-studies/…" wraps after "/" rather than mid-word.
 * Pieces that are still too long fall back to `break-all`.
 */
function splitLongToken(token: string): { text: string; breakAll: boolean }[] {
  return token
    .split(SOFT_BREAK_AFTER)
    .filter((p) => p.length > 0)
    .map((p) => ({ text: p, breakAll: p.length > MAX_PIECE }));
}

function inlines(runs: Run[]): PdfInline[] {
  return runs.flatMap((r) => {
    const props = {
      ...(r.bold ? { bold: true } : {}),
      ...(r.italic ? { italics: true } : {}),
      ...(r.color ? { color: r.color } : {}),
      ...(r.link ? { link: r.link } : {}),
      // Short contact items stay on one line (joinInline only marks items short enough to fit).
      ...(r.noBreak ? { noWrap: true } : {}),
    };
    return r.text
      .split(LONG_TOKEN)
      .filter((part) => part.length > 0)
      .flatMap((part): PdfInline[] =>
        LONG_TOKEN.test(part)
          ? splitLongToken(part).map((p) => ({
              text: p.text,
              ...props,
              ...(p.breakAll ? { wordBreak: 'break-all' as const } : {}),
            }))
          : [{ text: part, ...props }],
      );
  });
}

function blockToNode(block: Block, ctx: Ctx): PdfNode {
  const { layout } = ctx;
  switch (block.type) {
    case 'paragraph': {
      const s = styleOf(layout, block.style);
      return { text: inlines(block.runs), ...textProps(layout, s), margin: [0, s.spaceBeforePt, 0, s.spaceAfterPt] };
    }
    case 'heading': {
      const s = styleOf(layout, block.style);
      const text = { text: inlines(block.runs), ...textProps(layout, s) };
      if (!block.rule) return { ...text, margin: [0, s.spaceBeforePt, 0, s.spaceAfterPt] };
      const { thicknessPt, color, gapPt } = block.rule;
      const y = gapPt + thicknessPt / 2;
      return {
        stack: [
          text,
          {
            canvas: [{ type: 'line', x1: 0, y1: y, x2: ctx.widthPt, y2: y, lineWidth: thicknessPt, lineColor: color }],
          },
        ],
        margin: [0, s.spaceBeforePt, 0, s.spaceAfterPt],
      };
    }
    case 'splitLine': {
      const s = styleOf(layout, block.style);
      const base = { ...textProps(layout, s), margin: [0, s.spaceBeforePt, 0, s.spaceAfterPt] };
      if (block.right.length === 0) return { text: inlines(block.left), ...base };
      return {
        columns: [
          { width: '*', text: inlines(block.left) },
          { width: 'auto', text: inlines(block.right), alignment: 'right' },
        ],
        columnGap: 8,
        ...base,
      };
    }
    case 'bulletList': {
      const s = styleOf(layout, block.style);
      const markerWidth = BULLET_INDENT_PT.textLeft - BULLET_INDENT_PT.markerLeft;
      return {
        stack: block.items.map((runs, i) => ({
          columns: [
            { width: markerWidth, text: '•', ...(layout.bulletColor ? { color: layout.bulletColor } : {}) },
            { width: '*', text: inlines(runs) },
          ],
          columnGap: 0,
          // A single bullet never splits across pages (DOCX: keepLines).
          unbreakable: true,
          margin: [BULLET_INDENT_PT.markerLeft, i === 0 ? s.spaceBeforePt : 0, 0, s.spaceAfterPt],
        })),
        ...textProps(layout, s),
      };
    }
    case 'group':
      return { stack: block.blocks.map((b) => blockToNode(b, ctx)), unbreakable: true };
  }
}

export function toDocDefinition(layout: LayoutDocument): PdfDocDefinition {
  const { page } = layout;
  const m = page.margins;
  const contentWidth = page.widthPt - m.left - m.right;
  const body = (widthPt: number, blocks: Block[]) => blocks.map((b) => blockToNode(b, { layout, widthPt }));

  let content: PdfNode[];
  let background: ((currentPage: number, pageSize: { width: number; height: number }) => PdfNode) | undefined;

  if (layout.sidebar) {
    const sb = layout.sidebar;
    const mainWidth = contentWidth - sb.widthPt - sb.gapPt;
    const sideCol = { width: sb.widthPt, stack: body(sb.widthPt, sb.blocks) };
    const mainCol = { width: mainWidth, stack: body(mainWidth, layout.body) };
    content = [{ columns: sb.side === 'left' ? [sideCol, mainCol] : [mainCol, sideCol], columnGap: sb.gapPt }];
    if (sb.background) {
      const x = sb.side === 'left' ? m.left - sb.paddingPt : page.widthPt - m.right - sb.widthPt - sb.paddingPt;
      const fill = sb.background;
      background = () => ({
        canvas: [
          {
            type: 'rect',
            x,
            y: m.top - sb.paddingPt,
            w: sb.widthPt + 2 * sb.paddingPt,
            h: page.heightPt - m.top - m.bottom + 2 * sb.paddingPt,
            color: fill,
          },
        ],
      });
    }
  } else {
    content = body(contentWidth, layout.body);
  }

  return {
    pageSize: { width: page.widthPt, height: page.heightPt },
    pageMargins: [m.left, m.top, m.right, m.bottom],
    content,
    ...(background ? { background } : {}),
    defaultStyle: { font: layout.fonts.body.pdf, fontSize: 10.5 },
    info: {
      title: layout.meta.title,
      author: layout.meta.author,
      subject: layout.meta.subject,
      creator: APP_NAME,
      producer: `${APP_NAME} (pdfmake)`,
    },
    language: layout.meta.language,
    displayTitle: true,
    version: '1.7',
    compress: true,
  };
}
