import { allFixtures } from '@applymate/resume-schema/fixtures';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DocumentRenderer } from '../preview/renderClient.ts';
import { PlatformNotes } from './PlatformNotes.tsx';

afterEach(cleanup);

/** PDF of 3 MB (over Greenhouse's 2.5 MB parse limit), DOCX of 40 KB. */
const renderer: DocumentRenderer = {
  render: vi.fn<DocumentRenderer['render']>(
    async (_d, format) => new Uint8Array(format === 'pdf' ? 3 * 1024 * 1024 : 40 * 1024),
  ),
  dispose: vi.fn<() => void>(),
};

async function choose(name: RegExp) {
  await userEvent.click(screen.getByRole('button', { name: /Application system/ }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

describe('platform notes', () => {
  it('shows only sourced facts for a verified system and checks the real files against its limits', async () => {
    const { container } = render(<PlatformNotes doc={structuredClone(allFixtures.shortFresher)} renderer={renderer} />);
    const live = container.querySelector('[aria-live="polite"].sr-only');
    expect(live?.textContent).toBe('');
    await choose(/^Greenhouse$/);
    expect(screen.getByText('Resumes larger than 2.5 MB cannot be parsed.')).toBeTruthy();
    const link = screen.getByRole('link', { name: /Greenhouse Support: Supported formats/ });
    expect(link.getAttribute('href')).toBe('https://support.greenhouse.io/hc/en-us/articles/360052218132');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(screen.getByText(/checked \d+ November 2026|checked November \d+, 2026/)).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Check my files for Greenhouse' }));
    const results = await screen.findByRole('list', { name: 'File check for Greenhouse' });
    expect(within(results).getByText(/PDF \(3 MB\)\. Your PDF is 3 MB; Greenhouse’s limit is 2.5 MB/)).toBeTruthy();
    expect(within(results).getByText(/DOCX \(40 KB\)\. DOCX is accepted/)).toBeTruthy();

    // The same element that was there before the check, so screen readers announce it.
    expect(live?.isConnected).toBe(true);
    expect(live?.textContent).toBe('File check for Greenhouse finished. PDF: Risk. Word: OK.');

    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it('an unverified system says so and offers no facts or checks', async () => {
    render(<PlatformNotes doc={structuredClone(allFixtures.shortFresher)} renderer={renderer} />);
    await choose(/Workday \(not verified\)/);
    expect(screen.getByText(/could not find Workday’s own documentation/)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button', { name: /Check my files/ })).toBeNull();
  });
});
