import { createResume } from '@applymate/resume-schema';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PreviewPanel } from './PreviewPanel.tsx';
import { RenderTimeoutError, type DocumentRenderer } from './renderClient.ts';

afterEach(cleanup);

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
