/**
 * Outline view: the preview's content as semantic text (headings, paragraphs, lists) in reading order.
 * The PDF pages are drawn on canvases, which screen readers cannot read; pdfmake cannot produce a
 * tagged PDF (R8). Built from the same layout IR as the PDF, so the content matches.
 */
import { buildLayout, type Block, type Run } from '@applymate/layout-engine';
import type { ResumeDocument } from '@applymate/resume-schema';
import type { ReactNode } from 'react';

const text = (runs: Run[]) => runs.map((r) => r.text).join('');

function renderBlocks(blocks: Block[], keyPrefix: string): ReactNode[] {
  return blocks.flatMap((b, i): ReactNode[] => {
    const key = `${keyPrefix}-${i}`;
    switch (b.type) {
      case 'heading':
        if (b.level === 1) {
          return [
            <h3 key={key} className="text-lg font-bold text-ink">
              {text(b.runs)}
            </h3>,
          ];
        }
        return [
          <h4 key={key} className="mt-3 font-semibold text-ink">
            {text(b.runs)}
          </h4>,
        ];
      case 'paragraph':
        return text(b.runs)
          ? [
              <p key={key} className="text-ink">
                {text(b.runs)}
              </p>,
            ]
          : [];
      case 'splitLine': {
        const left = text(b.left);
        const right = text(b.right);
        return [
          <p key={key} className="text-ink">
            {left}
            {left && right ? ' — ' : ''}
            {right}
          </p>,
        ];
      }
      case 'bulletList':
        return [
          <ul key={key} className="list-disc pl-5 text-ink">
            {b.items.map((item, j) => (
              // Bullet text can repeat, so the position is part of the key.
              <li key={j}>{text(item)}</li>
            ))}
          </ul>,
        ];
      case 'group':
        return renderBlocks(b.blocks, key);
    }
  });
}

export function OutlineView({ resume }: { resume: ResumeDocument }) {
  let layout;
  try {
    layout = buildLayout(resume);
  } catch {
    return <p className="text-ink-muted">The outline is not available for this template.</p>;
  }
  return (
    <div className="flex flex-col gap-1 rounded-card border border-line-subtle bg-canvas p-4 text-sm">
      {renderBlocks(layout.body, 'main')}
      {layout.sidebar && layout.sidebar.blocks.length > 0 ? (
        <>
          <p className="mt-4 text-xs font-semibold tracking-wide text-ink-muted uppercase">Side column</p>
          {renderBlocks(layout.sidebar.blocks, 'side')}
        </>
      ) : null}
    </div>
  );
}
