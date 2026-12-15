import { SERVICE_WORKER_FILE } from './offlineRules.ts';

/**
 * Turns on offline use (N11) in the production build: registers the service worker once the page has loaded, so
 * it never competes with the first screen. Not in development (hot reload) and not where unsupported. A failure is
 * ignored: the app keeps working online exactly as before.
 *
 * The worker's address passes the Trusted Types policy: it is one of the app's own .js files (trustedTypes.ts).
 * `updateViaCache: 'none'` makes the browser check for a new version without its HTTP cache in between.
 */
export function registerOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const base = import.meta.env.BASE_URL;
  const register = () => {
    navigator.serviceWorker
      .register(`${base}${SERVICE_WORKER_FILE}`, { scope: base, updateViaCache: 'none' })
      .catch(() => undefined);
  };
  if (document.readyState === 'complete') register();
  else addEventListener('load', register, { once: true });
}
