import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { pagesPath } from './app/pagesPaths.ts';
import { routes } from './app/routes.tsx';
import { installTrustedTypesPolicy } from './app/trustedTypes.ts';
import { installPolyfills } from './lib/polyfills.ts';
import { registerOffline } from './offline/registerOffline.ts';
import './styles/index.css';

/** The path the app is served under (Vite `base`): '/' normally, '/Projects' on the GitHub Pages test site. */
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

// First: built-ins the oldest supported browsers lack (N9), before pdf.js or anything else that calls them loads.
// (Importing the module installs them too; the call makes the order plain.)
installPolyfills();
// Then: approves the app's own worker files under the Trusted Types rule of the security policy.
installTrustedTypesPolicy();

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing from index.html');

const canonical = pagesPath(new URL(window.location.href), import.meta.env.BASE_URL);
if (canonical) window.history.replaceState(window.history.state, '', canonical);

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={createBrowserRouter(routes, { basename: BASENAME })} />
  </StrictMode>,
);

// Last: offline use after this first visit (N11), once the page has loaded.
registerOffline();
