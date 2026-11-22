import { describe, expect, it } from 'vitest';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import type { Block, Run } from './ir.ts';
import { buildLayout, TEMPLATES } from './templates.ts';

function allRuns(blocks: Block[]): Run[] {
  return blocks.flatMap((b): Run[] => {
    switch (b.type) {
      case 'heading':
      case 'paragraph':
        return b.runs;
      case 'bulletList':
        return b.items.flat();
      case 'splitLine':
        return [...b.left, ...b.right];
      case 'group':
        return allRuns(b.blocks);
    }
  });
}

describe('renderers never emit unsafe links (SECURITY.md)', () => {
  const doc = structuredClone(allFixtures.shortFresher);
  doc.basics.links = [
    { id: 'l1', label: 'bad', url: 'javascript:alert(1)' },
    { id: 'l2', label: 'ok', url: 'https://example.com/ok' },
  ];
  const proj = doc.sections.find((s) => s.kind === 'projects');
  if (proj?.kind !== 'projects' || !proj.items[0]) throw new Error('fixture changed');
  proj.items[0].url = 'data:text/html,<script>x</script>';
  proj.items[0].bullets.push({
    id: 'b-x',
    origin: 'user',
    content: [{ type: 'link', text: 'click', href: 'vbscript:x' }],
  });

  it.each(Object.keys(TEMPLATES))('template %s', (templateId) => {
    const layout = buildLayout(doc, templateId);
    const runs = allRuns([...layout.body, ...(layout.sidebar?.blocks ?? [])]);
    const links = runs.flatMap((r) => (r.link ? [r.link] : []));
    expect(links).toContain('https://example.com/ok');
    expect(links.filter((l) => !/^(https?|mailto):/i.test(l))).toEqual([]);
    // the unsafe text is still shown as plain text, so nothing silently disappears
    expect(runs.some((r) => r.text === 'click' && !r.link)).toBe(true);
  });
});
