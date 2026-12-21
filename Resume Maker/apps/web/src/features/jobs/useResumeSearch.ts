import { useEffect, useState } from 'react';
import { useStoreControl } from '../../app/StoreProvider.tsx';
import { resumeCriteria, type ResumeCriteria } from './resumeSearch.ts';

type ReadResult = { id: string; criteria: ResumeCriteria | null };
export type ResumeSelection = { id: string; criteria: ResumeCriteria | null | undefined };

// Read the selected document (the library list contains only metadata).
// An older read must never replace a newer selection or a cross-tab edit.
export function useResumeSearch(id: string): ResumeSelection {
  const { state } = useStoreControl();
  const repo = state.status === 'ready' ? state.store.resumes : undefined;
  const [loaded, setLoaded] = useState<ReadResult>();
  useEffect(() => {
    if (!repo || !id) {
      return;
    }
    let version = 0;
    async function load() {
      if (!repo) return;
      const request = ++version;
      try {
        const doc = await repo.get(id);
        if (request === version) setLoaded({ id, criteria: doc ? resumeCriteria(doc) : null });
      } catch {
        if (request === version) setLoaded({ id, criteria: null });
      }
    }
    const unsubscribe = repo.subscribe((event) => {
      if ('table' in event && (event.table !== 'resumes' || event.id !== id)) return;
      void load();
    });
    void load();
    return () => {
      version++;
      unsubscribe();
    };
  }, [repo, id]);
  return { id, criteria: repo && loaded?.id === id ? loaded.criteria : undefined };
}
