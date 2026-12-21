/**
 * The service worker (N11, Phase 9 milestone 5). Built separately into `sw.js` at the root of the app's address
 * by offlinePlugin.ts, which fills in the list of built files and the version.
 *
 * - Install: stores every built file of this version, fetched fresh (not from the browser's HTTP cache); the app
 *   page under the app's own address (offlineRules.ts, APP_PAGE).
 * - Activate: waits for tabs using the previous worker to close before removing old caches, unless a tab asks this
 *   version to take over now (the app's Reload button, updates.ts).
 * - Fetch: answers the app's own files from the store, and app addresses with the app page; everything else
 *   (another website, a non-GET request) goes to the network untouched. Nothing a person types is ever stored.
 *
 * A new deployment changes this file, so the browser installs the new version on the next visit and activates it
 * once no tabs use the previous version. If the worker fails or is unsupported, the app works online as before.
 *
 * Written against the DOM types the rest of the app uses; the few worker-only APIs are reached through small
 * checks instead of the WebWorker type library, which cannot be combined with DOM in one project.
 */
import { CACHE_PREFIX, SKIP_WAITING, outdatedCaches, storedFileFor } from './offlineRules.ts';

declare const BUILD_OFFLINE_FILES: readonly string[];
declare const BUILD_OFFLINE_VERSION: string;

const CACHE = `${CACHE_PREFIX}${BUILD_OFFLINE_VERSION}`;
const STORED = new Set(BUILD_OFFLINE_FILES);
/** The worker sits at the root of the app's address, so its folder is the app's address. */
const SCOPE = new URL('./', location.href).href;

type ExtendableEventLike = Event & { waitUntil(work: Promise<unknown>): void };
type FetchEventLike = ExtendableEventLike & { request: Request; respondWith(response: Promise<Response>): void };

const hasMethod = (value: object, name: string) => typeof Reflect.get(value, name) === 'function';
const isExtendable = (event: Event): event is ExtendableEventLike => hasMethod(event, 'waitUntil');
const isFetch = (event: Event): event is FetchEventLike =>
  isExtendable(event) && hasMethod(event, 'respondWith') && Reflect.get(event, 'request') instanceof Request;

/** Calls a worker-only method such as `clients.claim()`, if the browser provides it. */
async function callIfPresent(owner: unknown, name: string): Promise<void> {
  if (typeof owner !== 'object' || owner === null) return;
  const method: unknown = Reflect.get(owner, name);
  if (typeof method === 'function') await Reflect.apply(method, owner, []);
}

/**
 * Fetches one file fresh (not from the HTTP cache) and stores it. A response that arrived through a redirect is stored
 * as a clean copy: browsers refuse a redirected response for a page visit.
 */
async function storeFile(cache: Cache, file: string): Promise<void> {
  const url = new URL(file, SCOPE);
  const response = await fetch(new Request(url, { cache: 'reload' }));
  if (!response.ok) throw new Error(`Offline copy failed: ${url.href} answered ${response.status}`);
  const { status, statusText, headers } = response;
  await cache.put(
    url,
    response.redirected ? new Response(await response.blob(), { status, statusText, headers }) : response,
  );
}

async function storeThisVersion(): Promise<void> {
  const cache = await caches.open(CACHE);
  await Promise.all([...STORED].map(async (file) => storeFile(cache, file)));
  // Keep the old worker and its lazy chunks available to open editors until their last tab closes.
}

async function replaceEarlierVersions(): Promise<void> {
  await Promise.all(outdatedCaches(await caches.keys(), CACHE).map(async (name) => caches.delete(name)));
  await callIfPresent(Reflect.get(globalThis, 'clients'), 'claim');
}

async function answer(request: Request, file: string): Promise<Response> {
  const cache = await caches.open(CACHE);
  return (await cache.match(new URL(file, SCOPE).href)) ?? fetch(request);
}

addEventListener('install', (event) => {
  if (isExtendable(event)) event.waitUntil(storeThisVersion());
});

addEventListener('activate', (event) => {
  if (isExtendable(event)) event.waitUntil(replaceEarlierVersions());
});

// A tab pressed Reload on "A new version is ready": take over now instead of waiting for every tab to close.
addEventListener('message', (event) => {
  const data: unknown = Reflect.get(event, 'data');
  if (typeof data === 'object' && data !== null && Reflect.get(data, 'type') === SKIP_WAITING)
    void callIfPresent(globalThis, 'skipWaiting');
});

addEventListener('fetch', (event) => {
  if (!isFetch(event)) return;
  const file = storedFileFor(event.request, SCOPE, STORED);
  if (file !== undefined) event.respondWith(answer(event.request, file));
});
