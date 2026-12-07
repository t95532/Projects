import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { routes } from './app/routes.tsx';
import { installTrustedTypesPolicy } from './app/trustedTypes.ts';
import './styles/index.css';

/** The path the app is served under (Vite `base`): '/' normally, '/Projects' on the GitHub Pages test site. */
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

// First: approves the app's own worker files under the Trusted Types rule of the security policy.
installTrustedTypesPolicy();

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing from index.html');

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={createBrowserRouter(routes, { basename: BASENAME })} />
  </StrictMode>,
);
