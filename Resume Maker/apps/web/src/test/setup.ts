/** Shared setup for the web project's component tests (jsdom). */
import { configure } from '@testing-library/react';
import { beforeEach } from 'vitest';
import { INTRO_SEEN_KEY } from '../repositories/local/introStore.ts';

// findBy*/waitFor budget: lazy routes and storage open asynchronously, and the 1 s default is too tight on
// a busy machine. A missing element still fails, after 5 s.
configure({ asyncUtilTimeout: 5000 });

// The home page opens the intro by itself on a first visit (features/intro); component tests start as a returning
// visitor. IntroDialog.test.tsx removes the flag to test the first visit.
beforeEach(() => {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // tests that replace localStorage
  }
});
