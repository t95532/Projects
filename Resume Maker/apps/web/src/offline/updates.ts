/**
 * New versions after a deployment (N11). The service worker installs a new version in the background but, on its
 * own, only switches to it once every tab of the app is closed, so an open tab kept showing the old version until a
 * hard reload. This module notices a new version that is installed and waiting, lets the app offer "Reload", and on
 * request tells the waiting worker to take over, then reloads this tab.
 *
 * - First visit (no worker controls the page yet): nothing to offer.
 * - Another tab pressed Reload: this tab is now served by the new worker while still running the old code, so it
 *   offers a reload too (it is never reloaded without asking: it may hold a half-typed field).
 * - Coming back to the tab checks for a new version, so a long-open tab learns about a deployment.
 */
import { SKIP_WAITING } from './offlineRules.ts';

/** The parts of the browser's service worker objects used here (real ones fit; tests pass small stand-ins). */
export interface WorkerLike extends EventTarget {
  readonly state: string;
  postMessage(message: unknown): void;
}
export interface RegistrationLike extends EventTarget {
  readonly waiting: WorkerLike | null;
  readonly installing: WorkerLike | null;
  update(): Promise<unknown>;
}
export interface ContainerLike extends EventTarget {
  readonly controller: unknown;
}

type Listener = () => void;
const listeners = new Set<Listener>();
let ready = false;
let waiting: WorkerLike | null = null;
let requested = false;

function setReady(worker: WorkerLike | null): void {
  waiting = worker;
  if (ready) return;
  ready = true;
  for (const listener of listeners) listener();
}

/** Whether a new version is ready to use in this tab. */
export function updateReady(): boolean {
  return ready;
}

export function subscribeToUpdates(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Switch this tab to the new version: the waiting worker takes over, then the page reloads (controllerchange). */
export function applyUpdate(): void {
  requested = true;
  // A service worker's postMessage has no target origin: it only reaches this app's own worker.
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- ServiceWorker.postMessage takes no origin
  if (waiting) waiting.postMessage({ type: SKIP_WAITING });
  else location.reload();
}

export function watchForUpdates(registration: RegistrationLike, container: ContainerLike): void {
  // A page with no controlling worker is a first visit: whatever installs now is not an update.
  const offer = (worker: WorkerLike | null) => {
    if (worker && container.controller) setReady(worker);
  };
  offer(registration.waiting);
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed') offer(worker);
    });
  });
  let reloading = false;
  container.addEventListener('controllerchange', () => {
    if (requested) {
      if (!reloading) {
        reloading = true;
        location.reload();
      }
    } else setReady(null);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration.update().catch(() => undefined);
  });
}

/** For tests only. */
export function resetUpdatesForTests(): void {
  listeners.clear();
  ready = false;
  waiting = null;
  requested = false;
}
