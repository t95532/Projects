/**
 * Offline use (N11, Phase 9 milestone 5): the rules of the service worker, kept free of browser APIs so they can be
 * unit-tested. The worker (serviceWorker.ts) stores the app's own built files and nothing else: no resume, profile
 * or search ever enters its cache, and it never answers for another website.
 */

/**
 * Cache names start with this. Internal identifier: it keeps the old name like the database and storage keys
 * (docs/BRAND_DECISION.md).
 */
export const CACHE_PREFIX = 'applymate-offline-';

/** The service worker's own file name, at the root of the app's address. */
export const SERVICE_WORKER_FILE = 'sw.js';

/**
 * The app page is stored and answered under the app's own address ("/" or "/Projects/"), never as index.html: hosts
 * such as Cloudflare redirect /index.html to /, and browsers refuse a redirected response for a page visit.
 */
export const APP_PAGE = '';

/** Instructions for the hosting service (Cloudflare Pages), never served as pages, so never stored. */
const HOSTING_FILES = new Set(['_headers', '_redirects', '_routes.json']);

/**
 * Large media that would slow down every first visit (the intro video, features/intro): left to the network.
 * Offline, the intro shows its written steps instead.
 */
const ONLINE_ONLY_FOLDERS = ['intro/'];

/**
 * The built files to store, relative to the app's address (the app page as APP_PAGE). Source maps are for developers and are left out, as are
 * the service worker itself (the browser keeps that), the hosting service's instruction files and online-only media.
 */
export function filesToStore(builtFiles: readonly string[]): string[] {
  return builtFiles
    .map((file) => file.replaceAll('\\', '/'))
    .filter(
      (file) =>
        !file.endsWith('.map') &&
        file !== SERVICE_WORKER_FILE &&
        !HOSTING_FILES.has(file) &&
        !ONLINE_ONLY_FOLDERS.some((folder) => file.startsWith(folder)),
    )
    .map((file) => (file === 'index.html' ? APP_PAGE : file))
    .toSorted();
}

/**
 * Which stored file answers a request, or undefined to leave it to the network. Only GET requests for the app's
 * own address are answered. A page navigation that is not a stored file (an app address such as /resumes) gets
 * the app page, which then shows the right screen.
 */
export function storedFileFor(
  request: { url: string; method: string; mode: string },
  scope: string,
  stored: ReadonlySet<string>,
): string | undefined {
  if (request.method !== 'GET') return undefined;
  const url = new URL(request.url);
  const base = new URL(scope);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return undefined;
  const path = decodeURIComponent(url.pathname.slice(base.pathname.length));
  const file = path === 'index.html' ? APP_PAGE : path;
  if (stored.has(file)) return file;
  return request.mode === 'navigate' && stored.has(APP_PAGE) ? APP_PAGE : undefined;
}

/** Caches from earlier versions of the app, to delete once the new version is in place. */
export function outdatedCaches(cacheNames: readonly string[], current: string): string[] {
  return cacheNames.filter((name) => name.startsWith(CACHE_PREFIX) && name !== current);
}

/** Message a tab sends to a waiting service worker to take over now (updates.ts, serviceWorker.ts). */
export const SKIP_WAITING = 'skip-waiting';
