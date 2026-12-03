import { useCallback, useEffect, useState } from 'react';
import type { LocalStore } from '../../repositories/local/store.ts';
import type { QuarantineEntry } from '../../repositories/local/quarantineRepository.ts';
import type { SettingValue } from '../../repositories/local/settingsRepository.ts';
import type { ResumeSummary } from '../../repositories/types.ts';

export type LibrarySort = SettingValue<'library.sort'>;

export type LibraryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      items: ResumeSummary[];
      quarantined: QuarantineEntry[];
      newerVersion: number;
      sort: LibrarySort;
    };

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

export function sortSummaries(items: ResumeSummary[], sort: LibrarySort): ResumeSummary[] {
  if (sort === 'title') return items.toSorted((a, b) => collator.compare(a.title, b.title));
  if (sort === 'created') return items.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
  return items.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

async function fetchLibrary(store: LocalStore): Promise<LibraryState> {
  try {
    // Order matters: list() moves damaged records into quarantine, so read quarantine afterwards.
    const list = await store.resumes.list();
    const [quarantined, sort] = await Promise.all([
      store.quarantine.list('resumes'),
      store.settings.get('library.sort'),
    ]);
    return {
      status: 'ready',
      items: sortSummaries(list.items, sort),
      quarantined,
      newerVersion: list.newerVersion,
      sort,
    };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'Your resumes could not be loaded.' };
  }
}

/** Loads the library and reloads on any change in this tab or another tab. */
export function useResumeList(store: LocalStore) {
  const [state, setState] = useState<LibraryState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      void fetchLibrary(store).then((next) => {
        if (!cancelled) setState(next);
      });
    };
    refresh();
    const unsubscribe = store.resumes.subscribe(refresh);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [store]);

  const setSort = useCallback(
    async (sort: LibrarySort) => {
      await store.settings.set('library.sort', sort);
      setState((s) => (s.status === 'ready' ? { ...s, sort, items: sortSummaries(s.items, sort) } : s));
    },
    [store],
  );

  return { state, setSort };
}
