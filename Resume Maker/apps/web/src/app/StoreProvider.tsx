/**
 * Provides local storage to the app. Storage is opened on demand — the first time a component calls
 * `useStoreState()` or `acquire()` — so pages that don't need it (landing, privacy) neither download the
 * storage code (Dexie + Zod) nor open IndexedDB. Tests can inject different openers.
 *
 * If the browser does not allow IndexedDB, the app falls back to temporary mode (in-memory, lost when
 * the tab closes; DATABASE_SCHEMA.md §6). If another tab deletes all data, this tab stops using storage.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { LocalStore, OpenResult } from '../repositories/local/store.ts';

export type StoreState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; store: LocalStore }
  | { status: 'unavailable'; message: string }
  | { status: 'newer-version'; message: string }
  /** All data was deleted in another tab; storage stays closed until the user chooses to start again. */
  | { status: 'erased' };

class OpenFailure extends Error {
  constructor(
    readonly kind: 'unavailable' | 'newer-version',
    message: string,
  ) {
    super(message);
    this.name = 'OpenFailure';
  }
}

const openLocalStoreLazily = async (): Promise<OpenResult> => {
  const { openLocalStore } = await import('../repositories/local/store.ts');
  return openLocalStore();
};
const openTemporaryStoreLazily = async (): Promise<OpenResult> => {
  const { openTemporaryStore } = await import('../repositories/local/store.ts');
  return openTemporaryStore();
};

type ContextValue = {
  state: StoreState;
  ensureOpen: () => void;
  /** Opens storage if needed and resolves with it; rejects with a user-facing message otherwise. */
  acquire: () => Promise<LocalStore>;
  /** Closes storage and returns to "not opened" (after "Delete everything", or to start again). */
  reset: () => void;
};
const StoreContext = createContext<ContextValue>({
  state: { status: 'idle' },
  ensureOpen: () => {},
  acquire: () => Promise.reject(new Error('Storage is not available.')),
  reset: () => {},
});

export function StoreProvider({
  children,
  open = openLocalStoreLazily,
  openTemporary = openTemporaryStoreLazily,
}: {
  children: ReactNode;
  open?: () => Promise<OpenResult>;
  openTemporary?: () => Promise<OpenResult>;
}) {
  const [state, setState] = useState<StoreState>({ status: 'idle' });
  const opening = useRef<Promise<LocalStore> | null>(null);
  const opened = useRef<LocalStore | undefined>(undefined);
  /**
   * Bumped on unmount and reset. An open() that resolves for an older generation is stale (e.g. React
   * StrictMode's mount → unmount → mount in development): its connection is closed instead of leaked.
   */
  const generation = useRef(0);
  const unsubscribe = useRef<(() => void) | undefined>(undefined);

  const closeCurrent = useCallback(() => {
    unsubscribe.current?.();
    unsubscribe.current = undefined;
    opened.current?.close();
    opened.current = undefined;
  }, []);

  const acquire = useCallback((): Promise<LocalStore> => {
    if (opening.current) return opening.current;
    const gen = generation.current;
    setState({ status: 'loading' });
    const attempt = (async (): Promise<LocalStore> => {
      let r: OpenResult;
      try {
        r = await open();
        if (r.status === 'unavailable') r = await openTemporary();
      } catch {
        throw new OpenFailure('unavailable', 'Storage could not be loaded. Check your connection and reload.');
      }
      if (r.status !== 'ok') throw new OpenFailure(r.status, r.error.message);
      return r.store;
    })();
    const tracked = attempt.then(
      (store) => {
        if (gen !== generation.current) {
          store.close();
          throw new Error('Storage was closed.');
        }
        opened.current = store;
        unsubscribe.current = store.bus.subscribe((e) => {
          if (e.type !== 'erased') return;
          generation.current++;
          closeCurrent();
          opening.current = null;
          setState({ status: 'erased' });
        });
        setState({ status: 'ready', store });
        return store;
      },
      (e: unknown) => {
        if (gen === generation.current) {
          setState(
            e instanceof OpenFailure
              ? { status: e.kind, message: e.message }
              : { status: 'unavailable', message: 'Storage could not be loaded.' },
          );
        }
        throw e;
      },
    );
    opening.current = tracked;
    return tracked;
  }, [open, openTemporary, closeCurrent]);

  const ensureOpen = useCallback(() => {
    if (opening.current) return;
    acquire().catch(() => {}); // state already reflects the failure
  }, [acquire]);

  const reset = useCallback(() => {
    generation.current++;
    closeCurrent();
    opening.current = null;
    setState({ status: 'idle' });
  }, [closeCurrent]);

  useEffect(
    () => () => {
      generation.current++;
      closeCurrent();
      opening.current = null;
    },
    [closeCurrent],
  );

  return <StoreContext.Provider value={{ state, ensureOpen, acquire, reset }}>{children}</StoreContext.Provider>;
}

/** Returns the storage state, opening storage on first use (unless all data was just erased). */
export function useStoreState(): StoreState {
  const { state, ensureOpen } = useContext(StoreContext);
  const erased = state.status === 'erased';
  useEffect(() => {
    if (!erased) ensureOpen();
  }, [ensureOpen, erased]);
  return state;
}

/** Storage controls without opening storage: for pages that only open it on a user action. */
export function useStoreControl(): ContextValue {
  return useContext(StoreContext);
}

/**
 * Asks the browser to keep ApplyMate's data under storage pressure (DATABASE_SCHEMA.md §6).
 * Called after the first successful save; recorded so it is asked only once.
 *
 * Recorded when asked, not when answered: Firefox shows the user a prompt and the answer may never come (the tab
 * is closed, or the prompt ignored), so recording afterwards asked again on every new resume (2026-12-04).
 * Chromium and WebKit decide at once. A refusal or error is not an app error: the data is still stored normally.
 */
export async function requestPersistenceOnce(store: LocalStore): Promise<void> {
  if (store.temporary) return;
  const storage = (navigator as Partial<Navigator>).storage;
  if (typeof storage?.persist !== 'function') return;
  if ((await store.settings.get('storage.persistRequestedAt')) !== null) return;
  await store.settings.set('storage.persistRequestedAt', new Date().toISOString());
  await storage.persist().catch(() => false);
}
