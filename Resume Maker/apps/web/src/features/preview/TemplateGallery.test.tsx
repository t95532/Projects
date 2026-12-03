import type { TemplateDefinition } from '@applymate/layout-engine';
import { createResume, type ResumeDocument } from '@applymate/resume-schema';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DocumentRenderer } from './renderClient.ts';
import { hasOwnContent, TemplateGallery } from './TemplateGallery.tsx';

afterEach(cleanup);

/** Records what each thumbnail was drawn from; never resolves, so no PDF is drawn in jsdom. */
function fakeRenderer() {
  const seen: ResumeDocument[] = [];
  const renderer: DocumentRenderer = {
    render: vi.fn<DocumentRenderer['render']>((d) => {
      seen.push(d);
      return new Promise<Uint8Array>(() => {});
    }),
    dispose: vi.fn<() => void>(),
  };
  return { renderer, seen };
}

type OnChoose = (t: TemplateDefinition) => void;

async function open(doc: ResumeDocument, renderer: DocumentRenderer, onChoose = vi.fn<OnChoose>()) {
  render(<TemplateGallery doc={doc} renderer={renderer} onChoose={onChoose} />);
  await userEvent.click(screen.getByRole('button', { name: 'Choose a template…' }));
  return screen.findByRole('dialog', { name: 'Choose a template' });
}

describe('template gallery previews', () => {
  it('a new, empty resume is previewed with sample content, and choosing applies only the template', async () => {
    const empty = createResume({ title: 'New' });
    expect(hasOwnContent(empty)).toBe(false);
    const { renderer, seen } = fakeRenderer();
    const onChoose = vi.fn<OnChoose>();
    const gallery = await open(empty, renderer, onChoose);

    expect(within(gallery).getByRole('checkbox', { name: 'Show previews with sample content' })).toHaveProperty(
      'checked',
      true,
    );
    expect(within(gallery).getByText(/invented example person/)).toBeTruthy();
    await waitFor(() => expect(seen.length).toBeGreaterThan(0));
    expect(seen[0]?.basics.fullName).toBe(allFixtures.shortFresher.basics.fullName);
    expect(seen[0]?.settings).toEqual(empty.settings); // the user's own page settings

    await userEvent.click(within(gallery).getByRole('radio', { name: /Professional Two-Column/ }));
    expect(onChoose).toHaveBeenCalledWith(expect.objectContaining({ id: 'professional-two-column' }));
    expect(empty.basics.fullName).toBe(''); // the sample never reaches the user's resume
  });

  it('a resume with content is previewed with the user’s own details, and the sample can be switched on', async () => {
    const own = structuredClone(allFixtures.longSenior);
    expect(hasOwnContent(own)).toBe(true);
    const { renderer, seen } = fakeRenderer();
    const gallery = await open(own, renderer);
    const toggle = within(gallery).getByRole('checkbox', { name: 'Show previews with sample content' });
    expect(toggle).toHaveProperty('checked', false);
    await waitFor(() => expect(seen[0]?.basics.fullName).toBe('Priya Raghavan'));

    await userEvent.click(toggle);
    await waitFor(() => expect(seen.at(-1)?.basics.fullName).toBe(allFixtures.shortFresher.basics.fullName));
  });
});
