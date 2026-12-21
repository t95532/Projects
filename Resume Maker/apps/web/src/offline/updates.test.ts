import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SKIP_WAITING } from './offlineRules.ts';
import { applyUpdate, resetUpdatesForTests, subscribeToUpdates, updateReady, watchForUpdates } from './updates.ts';

/** Small stand-ins for the browser's service worker objects: only what updates.ts uses. */
class FakeWorker extends EventTarget {
  state = 'installing';
  postMessage = vi.fn<(message: unknown) => void>();
  install() {
    this.state = 'installed';
    this.dispatchEvent(new Event('statechange'));
  }
}
class FakeRegistration extends EventTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  update = vi.fn<() => Promise<void>>(() => Promise.resolve());
  found(worker: FakeWorker) {
    this.installing = worker;
    this.dispatchEvent(new Event('updatefound'));
  }
}
class FakeContainer extends EventTarget {
  constructor(public controller: object | null) {
    super();
  }
}

function watch(controlled: boolean) {
  const registration = new FakeRegistration();
  const container = new FakeContainer(controlled ? {} : null);
  return { registration, container, start: () => watchForUpdates(registration, container) };
}

describe('new version after a deployment', () => {
  const reload = vi.fn<() => void>();
  beforeEach(() => {
    resetUpdatesForTests();
    vi.stubGlobal('location', { reload });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    reload.mockReset();
  });

  it('offers a version that installs while the page is open, and switches to it on request', () => {
    const { registration, container, start } = watch(true);
    const seen = vi.fn<() => void>();
    subscribeToUpdates(seen);
    start();
    expect(updateReady()).toBe(false);
    const worker = new FakeWorker();
    registration.found(worker);
    worker.install();
    expect(updateReady()).toBe(true);
    expect(seen).toHaveBeenCalledTimes(1);

    applyUpdate();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: SKIP_WAITING });
    expect(reload).not.toHaveBeenCalled();
    container.dispatchEvent(new Event('controllerchange'));
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('offers a version that was already waiting when the page opened', () => {
    const { registration, start } = watch(true);
    registration.waiting = new FakeWorker();
    start();
    expect(updateReady()).toBe(true);
  });

  it('offers nothing on a first visit, when no version controls the page yet', () => {
    const { registration, start } = watch(false);
    start();
    const worker = new FakeWorker();
    registration.found(worker);
    worker.install();
    expect(updateReady()).toBe(false);
  });

  it('asks before reloading a tab that another tab switched to the new version', () => {
    const { container, start } = watch(true);
    start();
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).not.toHaveBeenCalled();
    expect(updateReady()).toBe(true);
    applyUpdate();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('checks for a new version when the tab becomes visible again', () => {
    const { registration, start } = watch(true);
    start();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(registration.update).toHaveBeenCalled();
  });
});
