/** Shared setup for the web project's component tests (jsdom). */
import { configure } from '@testing-library/react';
configure({ asyncUtilTimeout: 5000 });
