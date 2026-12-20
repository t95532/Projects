import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { createAppRouter } from './app/routes.tsx';
import { installTrustedTypesPolicy } from './app/trustedTypes.ts';
import { installPolyfills } from './lib/polyfills.ts';
import { registerOffline } from './offline/registerOffline.ts';
import './styles/index.css';

// First: built-ins the oldest supported browsers lack (N9), before pdf.js or anything else that calls them loads.
// (Importing the module installs them too; the call makes the order plain.)
installPolyfills();
// Then: approves the app's own worker files under the Trusted Types rule of the security policy.
installTrustedTypesPolicy();

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing from index.html');

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={createAppRouter()} />
  </StrictMode>,
);

// Last: offline use after this first visit (N11), once the page has loaded.
registerOffline();
