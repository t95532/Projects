import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Page } from './Page.tsx';
import { markRouteFocus, shouldRestoreRouteFocus } from './routeFocus.ts';

afterEach(() => {
  cleanup();
  markRouteFocus(0); // expire any pending window
});

describe('route heading focus after a loading state', () => {
  it('a heading that replaces a focused loading heading takes focus soon after navigation', () => {
    const { rerender } = render(<Page title="Loading">x</Page>);
    screen.getByRole('heading', { level: 1 }).focus();
    markRouteFocus();
    // Different key = the loading page unmounts and the real page mounts (focus falls to <body>).
    rerender(
      <Page key="ready" title="Ready">
        y
      </Page>,
    );
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Ready' }));
  });

  it('does nothing without a recent navigation, or when focus is elsewhere', () => {
    render(<Page title="Initial load">x</Page>);
    expect(document.activeElement).toBe(document.body);

    markRouteFocus(Date.now() - 10_000);
    expect(shouldRestoreRouteFocus()).toBe(false);

    markRouteFocus();
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();
    expect(shouldRestoreRouteFocus()).toBe(false);
    input.remove();
  });
});
