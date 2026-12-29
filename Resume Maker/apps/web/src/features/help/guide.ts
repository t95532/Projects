/**
 * Reads the Markdown that docs/USER_GUIDE.md uses: headings, paragraphs, one level of nested lists,
 * tables, bold and links. Anything else is shown as plain text; guide.test.ts fails if the guide starts using it.
 */
export type Inline = { kind: 'text' | 'bold'; text: string } | { kind: 'link'; text: string; href: string };
export type ListItem = { text: Inline[]; children?: List };
export type List = { kind: 'list'; ordered: boolean; items: ListItem[] };
export type Block =
  | { kind: 'heading'; id: string; text: string }
  | { kind: 'paragraph'; text: Inline[] }
  | { kind: 'table'; head: Inline[][]; rows: Inline[][][] }
  | List;

export function inline(source: string): Inline[] {
  return source
    .split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/)
    .filter(Boolean)
    .map((part) => {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
      if (link) return { kind: 'link', text: link[1] ?? '', href: link[2] ?? '' };
      return part.startsWith('**') && part.endsWith('**')
        ? { kind: 'bold', text: part.slice(2, -2) }
        : { kind: 'text', text: part };
    });
}

/** The id GitHub gives a heading, so the guide's own links work in both places. */
const headingId = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s/g, '-');

const cells = (row: string) =>
  row
    .slice(1, -1)
    .split('|')
    .map((cell) => inline(cell.trim()));

const ITEM = /^( *)(-|\d+\.) (.+)$/;

function list(lines: string[]): List {
  const result: List = { kind: 'list', ordered: false, items: [] };
  lines.forEach((line, i) => {
    const [, indent = '', marker = '', text = ''] = ITEM.exec(line) ?? [];
    const ordered = marker !== '-';
    const item: ListItem = { text: inline(text) };
    const parent = result.items.at(-1);
    if (indent && parent) {
      parent.children ??= { kind: 'list', ordered, items: [] };
      parent.children.items.push(item);
    } else {
      if (i === 0) result.ordered = ordered;
      result.items.push(item);
    }
  });
  return result;
}

/** The page has its own title, so the guide's first-level heading is left out. */
export function parseGuide(markdown: string): Block[] {
  return markdown
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.replace(/^\n+|\s+$/g, ''))
    .filter((block) => block && !block.startsWith('# '))
    .map((block): Block => {
      const lines = block.split('\n');
      if (block.startsWith('## ')) return { kind: 'heading', id: headingId(block.slice(3)), text: block.slice(3) };
      if (lines.every((line) => ITEM.test(line))) return list(lines);
      if (lines.length > 2 && lines.every((line) => /^\|.*\|$/.test(line)))
        return { kind: 'table', head: cells(lines[0] ?? ''), rows: lines.slice(2).map(cells) };
      return { kind: 'paragraph', text: inline(lines.join(' ')) };
    });
}
