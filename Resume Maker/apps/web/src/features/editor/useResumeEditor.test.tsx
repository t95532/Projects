/**
 * Regression tests for a data-loss race found by the browser tests (mobile WebKit, two tabs): a change
 * notification from another tab must never overwrite edits that React has not rendered yet, nor edits made
 * while the other tab's version is being read.
 */
import { createResume, type ResumeDocument } from '@applymate/resume-schema';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChangeEvent } from '../../repositories/types.ts';
import { useResumeEditor, type EditorRepository } from './useResumeEditor.ts';

function fakeRepo(stored: ResumeDocument) {
  let listener: ((e: ChangeEvent) => void) | undefined;
  let release: ((d: ResumeDocument) => void) | undefined;
  const repo: EditorRepository = {
    // get() stays pending until the test releases it, so the test controls the timing.
    get: () =>
      new Promise((resolve) => {
        release = resolve;
      }),
    save: (doc, expected) => Promise.resolve({ ...doc, revision: expected + 1 }),
    subscribe: (l) => {
      listener = l;
      return () => {
        listener = undefined;
      };
    },
  };
  return {
    repo,
    notifyOtherTabSaved: (revision: number) => listener?.({ type: 'saved', table: 'resumes', id: stored.id, revision }),
    releaseGet: (d: ResumeDocument) => release?.(d),
  };
}

const initial = { ...createResume({ title: 'Original' }), revision: 1 };
const theirs = { ...initial, title: 'Theirs', revision: 2 };

describe('changes from another tab never overwrite local edits', () => {
  it('a notification in the same tick as a keystroke (before React renders) leads to the conflict choice', async () => {
    const f = fakeRepo(initial);
    const { result } = renderHook(() => useResumeEditor(f.repo, initial));
    act(() => {
      result.current.change('Edit name', (d) => ({ ...d, title: 'Mine' }));
      f.notifyOtherTabSaved(2); // arrives before the change has been rendered
    });
    expect(result.current.status.kind).toBe('conflict');
    expect(result.current.doc.title).toBe('Mine');
  });

  it('typing while the other version is being read is kept, and the conflict choice is shown', async () => {
    const f = fakeRepo(initial);
    const { result } = renderHook(() => useResumeEditor(f.repo, initial));
    act(() => f.notifyOtherTabSaved(2)); // clean: starts reading the other version
    act(() => result.current.change('Edit name', (d) => ({ ...d, title: 'Mine' })));
    await act(async () => f.releaseGet(theirs));
    expect(result.current.status.kind).toBe('conflict');
    expect(result.current.doc.title).toBe('Mine');
  });

  it('with no local edits, the other version is loaded', async () => {
    const f = fakeRepo(initial);
    const { result } = renderHook(() => useResumeEditor(f.repo, initial));
    act(() => f.notifyOtherTabSaved(2));
    await act(async () => f.releaseGet(theirs));
    expect(result.current.doc.title).toBe('Theirs');
    expect(result.current.status.kind).toBe('saved');
    expect(result.current.externalUpdates).toBe(1);
  });
});
