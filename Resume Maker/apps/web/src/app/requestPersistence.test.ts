/**
 * The request to keep this site's data (DATABASE_SCHEMA.md §6): asked once, whatever the browser does with it.
 * Firefox shows the user a prompt and its promise stays pending until they answer, which may be never (seen on
 * GitHub and locally, 2026-12-04); Chromium and WebKit answer at once.
 */
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openLocalStore, type LocalStore } from '../repositories/local/store.ts';
import { requestPersistenceOnce } from './StoreProvider.tsx';

let store: LocalStore;
let seq = 0;

beforeEach(async () => {
  const r = await openLocalStore({
    name: `persist-${++seq}`,
    channelName: `persist-chan-${seq}`,
    deps: { indexedDB: new IDBFactory(), IDBKeyRange },
  });
  if (r.status !== 'ok') throw new Error(r.status);
  store = r.store;
});
afterEach(() => {
  store.close();
  vi.unstubAllGlobals();
});

function stubPersist(persist: () => Promise<boolean>) {
  const spy = vi.fn<() => Promise<boolean>>(persist);
  vi.stubGlobal('navigator', { storage: { persist: spy, persisted: () => Promise.resolve(false) } });
  return spy;
}

describe('requestPersistenceOnce', () => {
  it('records the request even while the browser is still waiting for the user to answer (Firefox)', async () => {
    const persist = stubPersist(() => new Promise<boolean>(() => {})); // never answered
    void requestPersistenceOnce(store);
    await vi.waitFor(async () => {
      expect(await store.settings.get('storage.persistRequestedAt')).toEqual(expect.any(String));
    });
    expect(persist).toHaveBeenCalledTimes(1);
    // Creating another resume does not ask again.
    await requestPersistenceOnce(store);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('asks once when the browser answers at once (Chromium, WebKit)', async () => {
    const persist = stubPersist(() => Promise.resolve(false));
    await requestPersistenceOnce(store);
    await requestPersistenceOnce(store);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(await store.settings.get('storage.persistRequestedAt')).toEqual(expect.any(String));
  });

  it('a browser error is not passed on, and the request still counts as made', async () => {
    const persist = stubPersist(() => Promise.reject(new Error('not allowed')));
    await expect(requestPersistenceOnce(store)).resolves.toBeUndefined();
    await requestPersistenceOnce(store);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('does nothing in browsers without the API', async () => {
    vi.stubGlobal('navigator', { storage: undefined });
    await requestPersistenceOnce(store);
    expect(await store.settings.get('storage.persistRequestedAt')).toBeNull();
  });
});
