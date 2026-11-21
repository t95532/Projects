import type { RouteObject } from 'react-router';
import { AppShell } from './AppShell.tsx';
import { LandingPage } from '../routes/LandingPage.tsx';
import { LibraryPage } from '../routes/LibraryPage.tsx';
import { PrivacyPage } from '../routes/PrivacyPage.tsx';
import { NotFoundPage } from '../routes/NotFoundPage.tsx';

/**
 * The component showcase is available in development, tests and E2E builds (`vite build --mode e2e`)
 * but is compiled out of production builds.
 */
export const DESIGN_GALLERY_ENABLED = import.meta.env.DEV || import.meta.env.MODE === 'e2e';

const internalRoutes: RouteObject[] = DESIGN_GALLERY_ENABLED
  ? [
      {
        path: 'design-system',
        lazy: async () => {
          const m = await import('../routes/DesignSystemPage.tsx');
          return { Component: m.DesignSystemPage };
        },
      },
    ]
  : [];

/** Route table, shared by the browser router (main.tsx) and memory routers in tests. */
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'resumes', element: <LibraryPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      ...internalRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
