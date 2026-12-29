import { expect, it } from 'vitest';
import guide from '../../../../../docs/USER_GUIDE.md?raw';
import { inline, parseGuide } from './guide.ts';

const blocks = parseGuide(guide);

it('reads nested lists, tables, bold and links', () => {
  expect(parseGuide('# T\n\n## Fix it\n\n1. One\n   - **A** b\n2. Two\n\n| H | I |\n| --- | --- |\n| c | d |')).toEqual(
    [
      { kind: 'heading', id: 'fix-it', text: 'Fix it' },
      {
        kind: 'list',
        ordered: true,
        items: [
          {
            text: inline('One'),
            children: {
              kind: 'list',
              ordered: false,
              items: [
                {
                  text: [
                    { kind: 'bold', text: 'A' },
                    { kind: 'text', text: ' b' },
                  ],
                },
              ],
            },
          },
          { text: inline('Two') },
        ],
      },
      { kind: 'table', head: [inline('H'), inline('I')], rows: [[inline('c'), inline('d')]] },
    ],
  );
  expect(inline('See [this](#fix-it).')[1]).toEqual({ kind: 'link', text: 'this', href: '#fix-it' });
});

it('shows the whole user guide without leftover Markdown', () => {
  const texts: string[] = [];
  JSON.stringify(blocks, (key, value: unknown) => {
    if (key === 'text' && typeof value === 'string') texts.push(value);
    return value;
  });
  expect(texts.length).toBeGreaterThan(100);
  expect(texts.filter((text) => /\*\*|\]\(|^#|^\s*(-|\d+\.) |^\||[`<>]|!\[/.test(text))).toEqual([]);
});

it('links only to sections of the guide', () => {
  const ids = blocks.flatMap((block) => (block.kind === 'heading' ? [block.id] : []));
  const links = [...guide.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]);
  expect(links.length).toBeGreaterThan(10);
  expect(links.filter((href) => !ids.some((id) => href === `#${id}`))).toEqual([]);
  expect(new Set(ids).size).toBe(ids.length);
});
