import type { ReactNode } from 'react';
import guide from '../../../../../docs/USER_GUIDE.md?raw';
import { Page } from '../../components/Page.tsx';
import { parseGuide, type Block, type Inline, type List } from './guide.ts';

/** The user guide, built into the app from docs/USER_GUIDE.md so it also opens offline. */
const blocks = parseGuide(guide);

const Text = ({ parts }: { parts: Inline[] }) =>
  parts.map((part, i): ReactNode => {
    if (part.kind === 'bold')
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.text}
        </strong>
      );
    if (part.kind === 'link')
      return (
        <a key={i} href={part.href} className="font-semibold text-primary underline underline-offset-4">
          {part.text}
        </a>
      );
    return part.text;
  });

function ListView({ list }: { list: List }) {
  const Tag = list.ordered ? 'ol' : 'ul';
  return (
    <Tag className={`mt-3 space-y-2 pl-6 ${list.ordered ? 'list-decimal' : 'list-disc'}`}>
      {list.items.map((item, i) => (
        <li key={i}>
          <Text parts={item.text} />
          {item.children && <ListView list={item.children} />}
        </li>
      ))}
    </Tag>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case 'heading':
      return (
        <h2 id={block.id} tabIndex={-1} className="mt-10 scroll-mt-4 text-xl font-semibold text-ink">
          {block.text}
        </h2>
      );
    case 'paragraph':
      return (
        <p className="mt-3">
          <Text parts={block.text} />
        </p>
      );
    case 'list':
      return <ListView list={block} />;
    case 'table':
      return (
        <table className="mt-4 w-full border-collapse text-left align-top wrap-anywhere">
          <thead>
            <tr className="border-b border-line-strong">
              {block.head.map((cell, i) => (
                <th key={i} scope="col" className="w-1/3 py-2 pr-4 font-semibold text-ink last:w-auto last:pr-0">
                  <Text parts={cell} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, i) => (
              <tr key={i} className="border-b border-line-subtle align-top">
                {row.map((cell, j) => (
                  <td key={j} className="py-3 pr-4 last:pr-0">
                    <Text parts={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
  }
}

export function HelpPage() {
  return (
    <Page title="Help">
      <div className="max-w-prose leading-relaxed text-ink-muted">
        {blocks.map((block, i) => (
          <BlockView key={i} block={block} />
        ))}
      </div>
    </Page>
  );
}
