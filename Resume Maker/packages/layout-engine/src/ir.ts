/**
 * Layout IR — the renderer-independent contract between templates and renderers (TD-004).
 *
 * Rules:
 *  - All lengths are in points (1/72 inch).
 *  - Every feature here MUST be implemented by BOTH render-pdf and render-docx.
 *    If a template needs something new, add it here and to both renderers together.
 */

export type Color = `#${string}`;

/** A logical font family, resolved per output format (TD-007: metric-compatible pairs). */
export type FontPair = {
  /** Font embedded in the PDF (open licence). Must be registered in render-pdf's font registry. */
  pdf: 'Carlito' | 'Caladea';
  /** Font named in the DOCX (installed with Microsoft Office / Windows). */
  docx: 'Calibri' | 'Cambria';
};

export type TextStyle = {
  font: 'body' | 'heading';
  sizePt: number;
  bold?: boolean;
  italic?: boolean;
  color?: Color;
  /** Line height as a multiple of font size. */
  lineHeight: number;
  spaceBeforePt: number;
  spaceAfterPt: number;
  align?: 'left' | 'center' | 'right' | 'justify';
};

export type Run = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  color?: Color;
  /**
   * Keep this run on one line when it fits (a short contact item such as an address or URL). PDF: no line break
   * inside the run. DOCX: not applied, because Word can only do this by replacing characters (non-breaking
   * hyphen), which applicant tracking systems may read differently; the text stays exactly as written.
   */
  noBreak?: boolean;
  /** http(s): or mailto: only — validated by the data model. */
  link?: string;
};

/** A horizontal rule under a heading (DOCX: paragraph bottom border; PDF: drawn line). */
export type HeadingRule = { thicknessPt: number; color: Color; gapPt: number };

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; style: string; runs: Run[]; rule?: HeadingRule }
  | { type: 'paragraph'; style: string; runs: Run[] }
  /** Each item is one bullet. Bullet marker is "•" at a fixed hanging indent (see BULLET_INDENT_PT). */
  | { type: 'bulletList'; style: string; items: Run[][] }
  /** One line: left content, right-aligned content (e.g. "Role ........ Jan 2021 – Present"). */
  | { type: 'splitLine'; style: string; left: Run[]; right: Run[] }
  /** Children are kept on the same page (entry header + first bullet). Keep groups small. */
  | { type: 'group'; keepTogether: true; blocks: Block[] };

/** Shared bullet geometry so PDF and DOCX place markers and text identically. */
export const BULLET_INDENT_PT = { markerLeft: 4, textLeft: 14 } as const;

export type PageSpec = {
  size: 'A4' | 'Letter';
  widthPt: number;
  heightPt: number;
  margins: { top: number; right: number; bottom: number; left: number };
};

export type Sidebar = {
  side: 'left' | 'right';
  widthPt: number;
  /** Gap between sidebar and main column. */
  gapPt: number;
  background?: Color;
  /** Inner padding of the sidebar column. */
  paddingPt: number;
  blocks: Block[];
};

export type LayoutDocument = {
  page: PageSpec;
  fonts: { body: FontPair; heading: FontPair };
  styles: Record<string, TextStyle>;
  bulletColor?: Color;
  /** Main flow. */
  body: Block[];
  /** Optional second column (two-column templates). Never used by ATS templates. */
  sidebar?: Sidebar;
  meta: { title: string; author: string; subject: string; language: string };
};

export const PAGE_SIZES_PT = {
  A4: { widthPt: 595.28, heightPt: 841.89 },
  Letter: { widthPt: 612, heightPt: 792 },
} as const;

export const MARGIN_PRESETS_PT = { narrow: 36, normal: 50, wide: 72 } as const;

const runsText = (r: Run[]) => r.map((x) => x.text).join('');

/** Narrowing guard for colour values coming from user settings. */
export function isColor(value: string): value is Color {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

/** Plain text of a block tree, in reading order (used by tests and the ATS engine). */
export function blocksToPlainText(blocks: Block[]): string[] {
  const out: string[] = [];
  for (const bl of blocks) {
    switch (bl.type) {
      case 'heading':
      case 'paragraph':
        out.push(runsText(bl.runs));
        break;
      case 'bulletList':
        for (const item of bl.items) out.push(runsText(item));
        break;
      case 'splitLine':
        out.push([runsText(bl.left), runsText(bl.right)].filter(Boolean).join(' '));
        break;
      case 'group':
        out.push(...blocksToPlainText(bl.blocks));
        break;
    }
  }
  return out;
}
