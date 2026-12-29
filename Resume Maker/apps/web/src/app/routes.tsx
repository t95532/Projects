import { createBrowserRouter, type RouteObject } from 'react-router';
import { pagesPath } from './pagesPaths.ts';
import { AppShell } from './AppShell.tsx';
import { LandingPage } from '../routes/LandingPage.tsx';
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
      {
        // Lazy: the library pulls in the data model (Zod); keeps the initial bundle small.
        path: 'resumes',
        lazy: async () => {
          const m = await import('../features/library/LibraryPage.tsx');
          return { Component: m.LibraryPage };
        },
      },
      {
        // Lazy: the editor is the largest feature; it loads only when a resume is opened.
        path: 'resumes/:id',
        lazy: async () => {
          const m = await import('../features/editor/EditorPage.tsx');
          return { Component: m.EditorPage };
        },
      },
      {
        path: 'profile',
        lazy: async () => {
          const m = await import('../features/profile/ProfilePage.tsx');
          return { Component: m.ProfilePage };
        },
      },
      { path: 'privacy', element: <PrivacyPage /> },
      { path: 'jobs', lazy: async () => ({ Component: (await import('../features/jobs/JobsPage.tsx')).JobsPage }) },
      // Lazy: carries the text of the user guide.
      { path: 'help', lazy: async () => ({ Component: (await import('../features/help/HelpPage.tsx')).HelpPage }) },
      ...internalRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

// Keep links to the app root inside the service worker's scope, including on GitHub Pages.
export function createAppRouter(base = import.meta.env.BASE_URL) {
  const canonical = pagesPath(new URL(window.location.href), base);
  if (canonical) window.history.replaceState(window.history.state, '', canonical);
  return createBrowserRouter(routes, { basename: base });
}
