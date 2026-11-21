import type { RouteObject } from 'react-router';
import { AppShell } from './AppShell.tsx';
import { LandingPage } from '../routes/LandingPage.tsx';
import { LibraryPage } from '../routes/LibraryPage.tsx';
import { PrivacyPage } from '../routes/PrivacyPage.tsx';
import { NotFoundPage } from '../routes/NotFoundPage.tsx';

/** Route table, shared by the browser router (main.tsx) and memory routers in tests. */
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'resumes', element: <LibraryPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
