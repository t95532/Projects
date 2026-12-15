/**
 * Layout IR → genuine, editable DOCX (TD-006). Never derived from the PDF.
 *
 * Units: docx uses twips (1 pt = 20) for spacing/indent/size, half-points for font size,
 * eighths of a point for border width.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  LevelFormat,
  LineRuleType,
  Packer,
  Paragraph,
  ShadingType,
  Tab,
  TabStopType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import type { IParagraphOptions, IStylesOptions, ParagraphChild } from 'docx';
import type { Block, LayoutDocument, Run, TextStyle } from '@applymate/layout-engine';
import { BULLET_INDENT_PT } from '@applymate/layout-engine';

const tw = (pt: number) => Math.round(pt * 20);
const halfPt = (pt: number) => Math.round(pt * 2);
const hex = (c: string) => c.replace('#', '').toUpperCase();
const BULLET_REF = 'am-bullet';
const styleId = (id: string) => `AM${id.charAt(0).toUpperCase()}${id.slice(1)}`;

const ALIGN = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
} as const;

function styleOf(layout: LayoutDocument, id: string): TextStyle {
  const s = layout.styles[id];
  if (!s) throw new Error(`Layout style "${id}" is not defined by the template`);
  return s;
}

function runsToChildren(runs: Run[]): ParagraphChild[] {
  // `noBreak` is deliberately not applied: Word can only prevent a break by swapping characters (a non-breaking
  // hyphen), which applicant tracking systems may read as a different character. The text stays as written.
  return runs.map((r) => {
    const tr = new TextRun({
      text: r.text,
      ...(r.bold ? { bold: true } : {}),
      ...(r.italic ? { italics: true } : {}),
      ...(r.color ? { color: hex(r.color) } : {}),
    });
    return r.link ? new ExternalHyperlink({ link: r.link, children: [tr] }) : tr;
  });
}

type Ctx = { layout: LayoutDocument; widthPt: number };

/** keepNext marks "keep with next paragraph" — used to implement IR keepTogether groups. */
function blockToParagraphs(block: Block, ctx: Ctx, keepNext: boolean): Paragraph[] {
  const { layout } = ctx;
  const base = (styleKey: string): Partial<IParagraphOptions> => ({
    style: styleId(styleKey),
    ...(keepNext ? { keepNext: true, keepLines: true } : {}),
  });

  switch (block.type) {
    case 'paragraph':
      return [new Paragraph({ ...base(block.style), children: runsToChildren(block.runs) })];

    case 'heading': {
      const border = block.rule
        ? {
            bottom: {
              style: BorderStyle.SINGLE,
              size: Math.max(2, Math.round(block.rule.thicknessPt * 8)),
              color: hex(block.rule.color),
              space: Math.round(block.rule.gapPt),
            },
          }
        : undefined;
      return [
        new Paragraph({ ...base(block.style), ...(border ? { border } : {}), children: runsToChildren(block.runs) }),
      ];
    }

    case 'splitLine': {
      const children = runsToChildren(block.left);
      if (block.right.length) children.push(new TextRun({ children: [new Tab()] }), ...runsToChildren(block.right));
      return [
        new Paragraph({
          ...base(block.style),
          tabStops: [{ type: TabStopType.RIGHT, position: tw(ctx.widthPt) }],
          children,
        }),
      ];
    }

    case 'bulletList': {
      const s = styleOf(layout, block.style);
      return block.items.map(
        (runs, i) =>
          new Paragraph({
            ...base(block.style),
            // A single bullet never splits across pages (PDF: unbreakable).
            keepLines: true,
            numbering: { reference: BULLET_REF, level: 0 },
            // Lists keep spaceBefore only on the first item (matches render-pdf).
            spacing: {
              before: i === 0 ? tw(s.spaceBeforePt) : 0,
              after: tw(s.spaceAfterPt),
              line: Math.round(s.lineHeight * 240),
              lineRule: LineRuleType.AUTO,
            },
            children: runsToChildren(runs),
          }),
      );
    }

    case 'group':
      return block.blocks.flatMap((child, i) => blockToParagraphs(child, ctx, i < block.blocks.length - 1 || keepNext));
  }
}

function buildStyles(layout: LayoutDocument, headingLevels: Map<string, 1 | 2 | 3>): IStylesOptions {
  return {
    default: {
      document: {
        run: { font: layout.fonts.body.docx, size: 21 },
        paragraph: { spacing: { before: 0, after: 0 } },
      },
    },
    paragraphStyles: Object.entries(layout.styles).map(([id, s]) => {
      const level = headingLevels.get(id);
      return {
        id: styleId(id),
        name: `Resume ${id.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}`,
        ...(level ? { basedOn: `Heading${level}` } : { basedOn: 'Normal' }),
        next: 'Normal',
        quickFormat: true,
        run: {
          font: layout.fonts[s.font].docx,
          size: halfPt(s.sizePt),
          bold: !!s.bold,
          italics: !!s.italic,
          color: s.color ? hex(s.color) : '000000',
        },
        paragraph: {
          spacing: {
            before: tw(s.spaceBeforePt),
            after: tw(s.spaceAfterPt),
            line: Math.round(s.lineHeight * 240),
            lineRule: LineRuleType.AUTO,
          },
          ...(s.align ? { alignment: ALIGN[s.align] } : {}),
          ...(level ? { outlineLevel: level - 1 } : {}),
        },
      };
    }),
  };
}

function collectHeadingLevels(blocks: Block[], into: Map<string, 1 | 2 | 3>): void {
  for (const b of blocks) {
    if (b.type === 'heading') into.set(b.style, b.level);
    else if (b.type === 'group') collectHeadingLevels(b.blocks, into);
  }
}

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } as const;
const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER,
};

export function toDocxDocument(layout: LayoutDocument): Document {
  const { page } = layout;
  const m = page.margins;
  const contentWidth = page.widthPt - m.left - m.right;
  const levels = new Map<string, 1 | 2 | 3>();
  collectHeadingLevels(layout.body, levels);
  if (layout.sidebar) collectHeadingLevels(layout.sidebar.blocks, levels);

  const paras = (widthPt: number, blocks: Block[]) =>
    blocks.flatMap((b) => blockToParagraphs(b, { layout, widthPt }, false));

  let children: (Paragraph | Table)[];
  if (layout.sidebar) {
    // Two-column → borderless 1-row table. The sidebar text aligns with the page margin:
    // the table is shifted left by the sidebar padding.
    const sb = layout.sidebar;
    const pad = sb.paddingPt;
    const sideCellW = sb.widthPt + 2 * pad;
    const mainCellW = contentWidth - sb.widthPt - pad;
    const mainTextW = contentWidth - sb.widthPt - sb.gapPt;
    const sideCell = new TableCell({
      width: { size: tw(sideCellW), type: WidthType.DXA },
      margins: { left: tw(pad), right: tw(pad), top: tw(pad), bottom: tw(pad) },
      verticalAlign: VerticalAlign.TOP,
      ...(sb.background ? { shading: { type: ShadingType.CLEAR, color: 'auto', fill: hex(sb.background) } } : {}),
      children: paras(sb.widthPt, sb.blocks),
    });
    const mainCell = new TableCell({
      width: { size: tw(mainCellW), type: WidthType.DXA },
      margins: { left: tw(sb.gapPt - pad), right: 0, top: 0, bottom: 0 },
      verticalAlign: VerticalAlign.TOP,
      children: paras(mainTextW, layout.body),
    });
    const cells = sb.side === 'left' ? [sideCell, mainCell] : [mainCell, sideCell];
    children = [
      new Table({
        layout: TableLayoutType.FIXED,
        width: { size: tw(sideCellW + mainCellW), type: WidthType.DXA },
        columnWidths: sb.side === 'left' ? [tw(sideCellW), tw(mainCellW)] : [tw(mainCellW), tw(sideCellW)],
        indent: { size: tw(-pad), type: WidthType.DXA },
        borders: NO_BORDERS,
        rows: [new TableRow({ children: cells })],
      }),
      // Word requires a paragraph after a final table; make it 1pt so it cannot create a blank page.
      new Paragraph({
        spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT },
        children: [new TextRun({ text: '', size: 2 })],
      }),
    ];
  } else {
    children = paras(contentWidth, layout.body);
  }

  const bulletStyle = layout.styles['bullet'];
  return new Document({
    title: layout.meta.title,
    subject: layout.meta.subject,
    creator: layout.meta.author,
    description: `Created with ${APP_NAME}`,
    styles: buildStyles(layout, levels),
    numbering: {
      config: [
        {
          reference: BULLET_REF,
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: '•',
              alignment: AlignmentType.LEFT,
              style: {
                paragraph: {
                  indent: {
                    left: tw(BULLET_INDENT_PT.textLeft),
                    hanging: tw(BULLET_INDENT_PT.textLeft - BULLET_INDENT_PT.markerLeft),
                  },
                },
                run: {
                  font: layout.fonts.body.docx,
                  ...(layout.bulletColor ? { color: hex(layout.bulletColor) } : {}),
                  ...(bulletStyle ? { size: halfPt(bulletStyle.sizePt) } : {}),
                },
              },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: tw(page.widthPt), height: tw(page.heightPt) },
            margin: {
              top: tw(m.top),
              right: tw(m.right),
              bottom: tw(m.bottom),
              left: tw(m.left),
              header: 0,
              footer: 0,
              gutter: 0,
            },
          },
        },
        children,
      },
    ],
  });
}

export async function renderDocx(layout: LayoutDocument): Promise<Uint8Array> {
  return new Uint8Array(await Packer.toArrayBuffer(toDocxDocument(layout)));
}
