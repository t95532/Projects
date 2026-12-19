import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { INTRO_SEEN_KEY } from '../../repositories/local/introStore.ts';
import { IntroDialog, INTRO_STEPS } from './IntroDialog.tsx';

afterEach(cleanup);

function renderIntro() {
  const router = createMemoryRouter([{ path: '*', element: <IntroDialog /> }]);
  return render(<RouterProvider router={router} />);
}

describe('IntroDialog', () => {
  describe('first visit', () => {
    beforeEach(() => localStorage.removeItem(INTRO_SEEN_KEY));

    it('waits for an explicit request and shows the video and steps without writing storage', async () => {
      renderIntro();
      expect(screen.queryByRole('dialog')).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'How it works · 1:30' }));
      const dialog = await screen.findByRole('dialog', { name: 'How ProgressMiles works' });
      const video = dialog.querySelector('video');
      expect(video?.muted).toBe(true);
      expect(video?.querySelector('source[type="video/webm"]')?.getAttribute('src')).toBe('/intro/intro.webm');
      expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([...INTRO_STEPS]);
      expect(localStorage.getItem(INTRO_SEEN_KEY)).toBeNull();
    });

    it('closes with Skip intro', async () => {
      renderIntro();
      expect(screen.queryByRole('dialog')).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'How it works · 1:30' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Skip intro' }));
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('shows a note instead of the video when the file cannot be played', async () => {
      renderIntro();
      expect(screen.queryByRole('dialog')).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'How it works · 1:30' }));
      const dialog = await screen.findByRole('dialog');
      dialog.querySelector('source[type="video/webm"]')?.dispatchEvent(new Event('error'));
      expect(await screen.findByText(/The video can’t be played here/)).toBeTruthy();
      expect(dialog.querySelector('video')).toBeNull();
    });
  });

  it('stays closed for a returning visitor and opens from the button', async () => {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
    renderIntro();
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'How it works · 1:30' }));
    expect(await screen.findByRole('dialog', { name: 'How ProgressMiles works' })).toBeTruthy();
  });

  it('stays closed when storage cannot be read and opens on request', async () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get: () => {
        throw new Error('blocked');
      },
    });
    try {
      renderIntro();
      expect(screen.queryByRole('dialog')).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'How it works · 1:30' }));
      expect(await screen.findByRole('dialog')).toBeTruthy();
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original);
    }
  });
});
