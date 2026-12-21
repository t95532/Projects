import { createResume } from '@applymate/resume-schema';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PreviewPanel } from './PreviewPanel.tsx';
import { RenderTimeoutError, type DocumentRenderer } from './renderClient.ts';

import { downloadBlob } from '../../lib/download.ts';

vi.mock('../../lib/download.ts', () => ({ downloadBlob: vi.fn<typeof downloadBlob>() }));
// Keep the drawing surface separate from the render and download requests.
vi.mock('./PdfPages.tsx', () => ({ PdfPages: () => null }));
afterEach(cleanup);

it('uses only a matching preview PDF and always renders edits and Word from the current draft', async () => {
  const user = userEvent.setup();
  const original = createResume({ title: 'First draft' });
  const edited = { ...original, basics: { ...original.basics, fullName: 'Latest Name' } };
  const renderFn = vi.fn<DocumentRenderer['render']>((doc, format, options) => {
    if (doc === edited && options?.key === 'preview') return new Promise(() => {});
    return Promise.resolve(new Uint8Array([format === 'docx' ? 3 : doc === original ? 1 : 2]));
  });
  const renderer: DocumentRenderer = { render: renderFn, dispose: () => {} };
  const panel = (doc: typeof original) => <PreviewPanel doc={doc} renderer={renderer} blockingProblems={0} />;
  const view = render(panel(original));
  const pdf = screen.getByRole('button', { name: 'Download PDF' });
  await waitFor(() => expect(renderFn).toHaveBeenCalledWith(original, 'pdf', { key: 'preview' }));
  await user.click(pdf);
  expect(renderFn).toHaveBeenCalledTimes(1);
  expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'First draft – Resume.pdf');
  view.rerender(panel(edited));
  await user.click(pdf);
  expect(renderFn).toHaveBeenCalledWith(edited, 'pdf');
  expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'Latest Name – Resume.pdf');
  await user.click(screen.getByRole('button', { name: 'Download Word' }));
  expect(renderFn).toHaveBeenCalledWith(edited, 'docx');
  expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'Latest Name – Resume.docx');
});

describe('preview errors (Phase 9 M4)', () => {
  it('shows why a preview was stopped and creates it again on "Try again"', async () => {
    const renderFn = vi
      .fn<DocumentRenderer['render']>()
      .mockRejectedValueOnce(new RenderTimeoutError('pdf', 20))
      .mockReturnValueOnce(new Promise(() => {})); // the second attempt is still running
    const renderer: DocumentRenderer = { render: renderFn, dispose: () => {} };
    render(<PreviewPanel doc={createResume({ title: 'Stuck preview' })} renderer={renderer} blockingProblems={0} />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/took longer than 20 seconds, so it was stopped/);
    expect(screen.getByTestId('preview-status').textContent).toBe('Preview unavailable');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByTestId('preview-status').textContent).toBe('Updating…');
    await vi.waitFor(() => expect(renderFn).toHaveBeenCalledTimes(2));
  });
});
