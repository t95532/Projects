/**
 * Provides local storage to the app. Storage is opened on demand — the first time a component calls
 * `useStoreState()` — so pages that don't need it (landing, privacy) neither download the storage code
 * (Dexie + Zod) nor open IndexedDB. Tests can inject a different opener (e.g. an in-memory IndexedDB).
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { LocalStore, OpenResult } from '../repositories/local/store.ts';

export type StoreState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; store: LocalStore }
  | { status: 'unavailable'; message: string }
  | { status: 'newer-version'; message: string };

const openLocalStoreLazily = async (): Promise<OpenResult> => {
  const { openLocalStore } = await import('../repositories/local/store.ts');
  return openLocalStore();
};

type ContextValue = { state: StoreState; ensureOpen: () => void };
const StoreContext = createContext<ContextValue>({ state: { status: 'idle' }, ensureOpen: () => {} });

export function StoreProvider({
  children,
  open = openLocalStoreLazily,
}: {
  children: ReactNode;
  open?: () => Promise<OpenResult>;
}) {
  const [state, setState] = useState<StoreState>({ status: 'idle' });
  const requested = useRef(false);
  const opened = useRef<LocalStore | undefined>(undefined);
  /**
   * Bumped on unmount. An open() that resolves for an older generation is stale (e.g. React StrictMode's
   * mount → unmount → mount in development): its connection is closed instead of leaked.
   */
  const generation = useRef(0);

  const ensureOpen = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    const gen = generation.current;
    setState({ status: 'loading' });
    void open().then(
      (r) => {
        const stale = gen !== generation.current;
        if (r.status === 'ok') {
          if (stale) {
            r.store.close();
            return;
          }
          opened.current = r.store;
          setState({ status: 'ready', store: r.store });
        } else if (!stale) {
          setState({ status: r.status, message: r.error.message });
        }
      },
      () => {
        if (gen === generation.current) {
          setState({
            status: 'unavailable',
            message: 'Storage could not be loaded. Check your connection and reload.',
          });
        }
      },
    );
  }, [open]);

  useEffect(
    () => () => {
      generation.current++;
      opened.current?.close();
      opened.current = undefined;
      requested.current = false;
    },
    [],
  );

  return <StoreContext.Provider value={{ state, ensureOpen }}>{children}</StoreContext.Provider>;
}

/** Returns the storage state, opening storage on first use. */
export function useStoreState(): StoreState {
  const { state, ensureOpen } = useContext(StoreContext);
  useEffect(() => ensureOpen(), [ensureOpen]);
  return state;
}

/**
 * Asks the browser to keep ApplyMate's data under storage pressure (DATABASE_SCHEMA.md §6).
 * Called after the first successful save; recorded so it is asked only once.
 */
export async function requestPersistenceOnce(store: LocalStore): Promise<void> {
  if (!('storage' in navigator) || typeof navigator.storage.persist !== 'function') return;
  if ((await store.settings.get('storage.persistRequestedAt')) !== null) return;
  try {
    await navigator.storage.persist();
  } finally {
    await store.settings.set('storage.persistRequestedAt', new Date().toISOString());
  }
}
