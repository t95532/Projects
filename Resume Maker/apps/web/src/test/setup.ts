/** Shared setup for the web project's component tests (jsdom). */
import { configure } from '@testing-library/react';

// findBy*/waitFor budget: lazy routes and storage open asynchronously, and the 1 s default is too tight on
// a busy machine. A missing element still fails, after 5 s.
configure({ asyncUtilTimeout: 5000 });
